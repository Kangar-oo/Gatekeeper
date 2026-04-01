import os
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel
from dotenv import load_dotenv

# Load all secrets from the `.env` file in the backend directory
load_dotenv()

MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017") # Default fallback to local if missing
DB_NAME = "smart_attendance"

class Database:
    client: AsyncIOMotorClient = None
    db = None

db = Database()

async def connect_to_mongo():
    db.client = AsyncIOMotorClient(MONGO_URI)
    db.db = db.client[DB_NAME]
    print(f"Connected to MongoDB at {MONGO_URI}, DB: {DB_NAME}")

async def close_mongo_connection():
    if db.client:
        db.client.close()
        print("MongoDB connection closed.")

def get_db():
    return db.db
