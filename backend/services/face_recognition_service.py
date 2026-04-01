import cv2
import numpy as np
import base64
from deepface import DeepFace

# Using Facenet which returns 128-d embeddings
MODEL_NAME = "Facenet"

def get_face_embeddings_from_image(image_path: str):
    try:
        res = DeepFace.represent(img_path=image_path, model_name=MODEL_NAME, enforce_detection=True)
        return res
    except Exception as e:
        print(f"Error extracting face from {image_path}: {e}")
        return []

def get_face_embeddings_from_base64(b64_string: str):
    """
    Takes a base64 encoded image (from mobile camera frame)
    Returns list of representation dicts (one for each faces detected)
    """
    try:
        header_removed = b64_string.split(",")[1] if "," in b64_string else b64_string
        decoded_data = base64.b64decode(header_removed)
        np_data = np.frombuffer(decoded_data, np.uint8)
        img = cv2.imdecode(np_data, cv2.IMREAD_COLOR)
        
        # enforce_detection=False so it doesn't crash if no face is in the frame
        res = DeepFace.represent(img_path=img, model_name=MODEL_NAME, enforce_detection=False)
        return res
    except Exception as e:
        print(f"Error extracting face from b64: {e}")
        return []

def get_face_embeddings_from_bytes(file_bytes: bytes):
    try:
        np_data = np.frombuffer(file_bytes, np.uint8)
        img = cv2.imdecode(np_data, cv2.IMREAD_COLOR)
        res = DeepFace.represent(img_path=img, model_name=MODEL_NAME, enforce_detection=True)
        return res
    except Exception as e:
        print(f"Error extracting face from bytes: {e}")
        return []

def find_matches(unknown_encodings, known_students, threshold=0.40):
    """
    unknown_encodings: List of embeddings (e.g. from a group photo frame)
    known_students: List of dicts [{'student_id': 123, 'embeddings': [...]}]
    Returns list of matched student_ids.
    """
    matched_ids = set()
    for face_dict in unknown_encodings:
        unknown_emb = np.array(face_dict["embedding"])
        best_match = None
        min_dist = float('inf')
        
        for student in known_students:
            student_id = student.get('student_id')
            # Check against all known embeddings for this student (if multiple)
            for known_emb_list in student.get('embeddings', []):
                known_emb = np.array(known_emb_list)
                
                # Cosine distance
                a = np.matmul(np.transpose(unknown_emb), known_emb)
                b = np.sum(np.multiply(unknown_emb, unknown_emb))
                c = np.sum(np.multiply(known_emb, known_emb))
                dist = 1 - (a / (np.sqrt(b) * np.sqrt(c)))
                
                if dist < min_dist:
                    min_dist = dist
                    best_match = student_id
                    
        if min_dist < threshold and best_match:
            matched_ids.add(best_match)
            
    return list(matched_ids)
