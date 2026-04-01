from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from core.database import get_db
from api.schemas import LoginRequest, LoginResponse, ScanFrameRequest, ScanFrameResponse, SetLocationRequest
from services.face_recognition_service import get_face_embeddings_from_base64, find_matches, get_face_embeddings_from_bytes
from services.gps_service import is_within_radius
from datetime import datetime

router = APIRouter()

# MOCK_CLASSROOMS retired. Using MongoDB `classrooms` collection natively.

@router.post("/auth/login", response_model=LoginResponse)
async def login(req: LoginRequest):
    # Mock Role assignment
    role = "student"
    if req.username == "admin":
        role = "admin"
    elif req.username == "prof":
        role = "prof"
        
    # Mock token
    token = f"mock-jwt-token-{role}-{req.username}"
    return {"token": token, "role": role}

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
    # In a real app we'd process excel and a zip of photos.
    return {"message": f"Successfully mock-processed file {file.filename}."}

@router.post("/admin/enroll_single")
async def enroll_single(
    student_id: str = Form(...),
    name: str = Form(...), 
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
    
    # 2. Save directly to your MongoDB Atlas
    doc = {
        "student_id": student_id,
        "name": name,
        "enrolled_courses": ["CS101", "PHY204", "ENG101"], # Mocked courses for demo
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
