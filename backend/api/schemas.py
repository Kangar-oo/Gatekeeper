from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

class LoginRequest(BaseModel):
    username: str
    password: str

class LoginResponse(BaseModel):
    token: str
    role: str

class ScanFrameRequest(BaseModel):
    course_id: str
    lat: float
    lon: float
    image_b64: str

class ScanFrameResponse(BaseModel):
    status: str
    message: str
    matched_students: List[str]

class AttendanceRecord(BaseModel):
    student_id: str
    course_id: str
    timestamp: datetime
    status: str
    verified_location: bool

class SetLocationRequest(BaseModel):
    course_id: str
    lat: float
    lon: float
