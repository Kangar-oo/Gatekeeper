from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from core.database import get_db
from api.schemas import LoginRequest, LoginResponse, ScanFrameRequest, ScanFrameResponse, SetLocationRequest
from services.face_recognition_service import get_face_embeddings_from_base64, find_matches, get_face_embeddings_from_bytes
from services.gps_service import is_within_radius
from core.security import get_password_hash, verify_password, create_access_token
from datetime import datetime
import tempfile
import zipfile
import os
import shutil
import pandas as pd


router = APIRouter()

# MOCK_CLASSROOMS retired. Using MongoDB `classrooms` collection natively.

@router.post("/auth/login", response_model=LoginResponse)
async def login(req: LoginRequest, db=Depends(get_db)):
    collection = db["users"]
    user = await collection.find_one({"username": req.username})
    
    # Auto-seed core roles if they don't exist
    if not user and req.username in ["admin", "prof"]:
        user = {
            "username": req.username,
            "password": get_password_hash("password"),  # default pass for demo
            "role": req.username
        }
        await collection.insert_one(user)

    # Student Bypass for Dashboard Viewing
    if req.username not in ["admin", "prof"]:
        # Generating a secure token without password for student viewers since student ID is public
        token = create_access_token({"sub": req.username, "role": "student"})
        return {"token": token, "role": "student"}

    if not user or not verify_password(req.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials. Incorrect password.")

    token = create_access_token({"sub": str(user["username"]), "role": user["role"]})
    return {"token": token, "role": user["role"]}

@router.post("/admin/classroom/set_location")
async def set_classroom_location(req: SetLocationRequest, db=Depends(get_db)):
    # Upsert the live classroom coordinates into MongoDB
    await db["classrooms"].update_one(
        {"course_id": req.course_id},
        {"$set": {
            "course_id": req.course_id,
            "lat": req.lat,
            "lon": req.lon,
            "updated_at": datetime.utcnow()
        }},
        upsert=True
    )
    return {"status": "success", "message": f"Successfully locked {req.course_id} GPS location to ({req.lat:.4f}, {req.lon:.4f})"}

@router.post("/admin/enroll_bulk")
async def enroll_bulk(file: UploadFile = File(...), db=Depends(get_db)):
    if not file.filename.endswith('.zip'):
        raise HTTPException(status_code=400, detail="Must upload a valid .zip archive.")

    with tempfile.TemporaryDirectory() as tmpdir:
        zip_path = os.path.join(tmpdir, "upload.zip")
        with open(zip_path, "wb") as f:
            content = await file.read()
            f.write(content)
        
        try:
            with zipfile.ZipFile(zip_path, 'r') as zip_ref:
                zip_ref.extractall(tmpdir)
        except zipfile.BadZipFile:
            raise HTTPException(status_code=400, detail="The uploaded file is not a valid zip archive.")

        # Find Excel mapping
        excel_path = None
        image_paths = {}
        for root, dirs, files in os.walk(tmpdir):
            for filename in files:
                ext = filename.lower()
                full_path = os.path.join(root, filename)
                if ext.endswith('.xlsx') or ext.endswith('.csv'):
                    excel_path = full_path
                elif ext.endswith(('.jpg', '.jpeg', '.png')):
                    base_id = os.path.splitext(filename)[0]
                    image_paths[base_id] = full_path

        if not excel_path:
            raise HTTPException(status_code=400, detail="Could not find an .xlsx or .csv mapping file in the zip.")

        df = pd.read_excel(excel_path) if excel_path.endswith('.xlsx') else pd.read_csv(excel_path)
        required_cols = {'student_id', 'name', 'enrolled_courses'}
        if not required_cols.issubset(set(df.columns)):
            raise HTTPException(status_code=400, detail=f"Excel file must contain columns: {required_cols}")

        success_count = 0
        error_logs = []
        collection = db["students"]

        for _, row in df.iterrows():
            sid = str(row['student_id']).strip()
            name = str(row['name']).strip()
            courses_str = str(row['enrolled_courses'])
            courses_list = [c.strip() for c in courses_str.split(',')] if courses_str and courses_str != 'nan' else []

            if sid not in image_paths:
                error_logs.append(f"Missing photo for student: {sid}")
                continue
            
            with open(image_paths[sid], "rb") as img_file:
                img_bytes = img_file.read()

            face_data = get_face_embeddings_from_bytes(img_bytes)
            if not face_data:
                error_logs.append(f"AI could not detect face in photo for {sid}")
                continue

            doc = {
                "student_id": sid,
                "name": name,
                "enrolled_courses": courses_list,
                "embeddings": [face_data[0]["embedding"]]
            }

            await collection.update_one({"student_id": sid}, {"$set": doc}, upsert=True)
            success_count += 1

    msg = f"Successfully bulk enrolled {success_count} students."
    if error_logs:
        msg += f" Encountered {len(error_logs)} errors (e.g. missing faces)."
    
    return {"status": "success", "message": msg, "errors": error_logs}

@router.post("/admin/enroll_single")
async def enroll_single(
    student_id: str = Form(...),
    name: str = Form(...), 
    enrolled_courses: str = Form(...),
    file: UploadFile = File(...),
    db=Depends(get_db)
):
    contents = await file.read()
    print(f"DEBUG: Received file of size {len(contents)} bytes")
    
    # 1. Extract Face Math
    face_data = get_face_embeddings_from_bytes(contents)
    if not face_data:
        raise HTTPException(status_code=400, detail="AI could not detect any face in this photo, or the image format was corrupt. Try another selfie.")

    embedding_array = face_data[0]["embedding"]
    
    courses_list = [c.strip() for c in enrolled_courses.split(',')] if enrolled_courses else []

    # 2. Save directly to your MongoDB Atlas
    doc = {
        "student_id": student_id,
        "name": name,
        "enrolled_courses": courses_list,
        "embeddings": [embedding_array]
    }
    
    try:
        await db["students"].update_one(
            {"student_id": student_id},
            {"$set": doc},
            upsert=True
        )
    except Exception as e:
        print("MongoDB Error:", e)
        raise HTTPException(status_code=500, detail="Database save failed.")

    return {"message": f"Successfully enrolled AI Face for {name}!"}

@router.post("/prof/attendance/scan", response_model=ScanFrameResponse)
async def scan_attendance(req: ScanFrameRequest, db=Depends(get_db)):
    course = await db["classrooms"].find_one({"course_id": req.course_id})
    if not course:
        raise HTTPException(status_code=404, detail=f"The GPS location for {req.course_id} has not been set by the Admin yet!")

    # 1. Verify GPS (Strict enforcement enabled!)
    within_limit, actual_distance = is_within_radius(
        req.lat, req.lon, course["lat"], course["lon"], max_radius_meters=50
    )
    if not within_limit:
        return {
            "status": "failed", 
            "message": f"Professor is too far from classroom ({actual_distance:.1f}m > 50m).",
            "matched_students": []
        }

    # 2. Extract faces from image
    unknown_faces = get_face_embeddings_from_base64(req.image_b64)
    if not unknown_faces:
        return {"status": "success", "message": "No faces found in frame.", "matched_students": []}

    # 3. Fetch enrolled students for this course from DB
    collection = db["students"]
    students_cursor = collection.find({"enrolled_courses": req.course_id})
    students = await students_cursor.to_list(length=100)

    # 4. Match faces
    matched_ids = find_matches(unknown_faces, students)

    # 5. Record Attendance Document in MongoDB
    attn_collection = db["attendance"]
    records = []
    for sid in matched_ids:
        records.append({
            "student_id": sid,
            "course_id": req.course_id,
            "timestamp": datetime.utcnow(),
            "status": "present",
            "verified_location": True
        })
    if records:
        await attn_collection.insert_many(records)

    return {
        "status": "success", 
        "message": f"GPS Verified. Marked {len(matched_ids)} students present.",
        "matched_students": matched_ids
    }

@router.get("/student/{student_id}/history")
async def get_student_history(student_id: str, db=Depends(get_db)):
    collection = db["attendance"]
    cursor = collection.find({"student_id": student_id}).sort("timestamp", -1)
    history = await cursor.to_list(length=20)
    
    # Fix ObjectId serialization issue for json response
    for record in history:
        record["_id"] = str(record["_id"])
    return {"history": history}

@router.get("/prof/attendance/{course_id}/recent")
async def get_prof_history(course_id: str, db=Depends(get_db)):
    collection = db["attendance"]
    # Fetch latest 50 records for a specific class for the professor to review
    cursor = collection.find({"course_id": course_id}).sort("timestamp", -1)
    history = await cursor.to_list(length=50)
    
    for record in history:
        record["_id"] = str(record["_id"])
    return {"history": history}
