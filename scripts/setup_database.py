"""
Creates MongoDB indexes for the NeuroOrigami database. Run once after MongoDB is
reachable and before first use (safe to re-run -- create_index is idempotent).

Usage (from project root, with backend venv activated):
    python scripts/setup_database.py
"""
import asyncio
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))

from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env"))

MONGODB_URI = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
MONGODB_DB_NAME = os.getenv("MONGODB_DB_NAME", "neuroorigami")


async def setup():
    client = AsyncIOMotorClient(MONGODB_URI)
    db = client[MONGODB_DB_NAME]

    await db.users.create_index("email", unique=True)
    await db.admins.create_index("admin_id", unique=True)
    await db.origamis.create_index("difficulty")
    await db.steps.create_index([("origami_id", 1), ("step_number", 1)], unique=True)
    await db.learning_sessions.create_index("user_id")
    await db.step_results.create_index("session_id")
    await db.engagement_records.create_index("session_id")

    print(f"Indexes created on database '{MONGODB_DB_NAME}'.")
    client.close()


if __name__ == "__main__":
    asyncio.run(setup())
