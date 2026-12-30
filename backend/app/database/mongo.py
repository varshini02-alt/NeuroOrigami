"""
MongoDB connection using Motor (async driver for FastAPI).
"""
from motor.motor_asyncio import AsyncIOMotorClient
from app.utils.config import settings

client: AsyncIOMotorClient | None = None
db = None


async def connect_to_mongo():
    global client, db
    client = AsyncIOMotorClient(settings.MONGODB_URI)
    db = client[settings.MONGODB_DB_NAME]
    # Fail fast if MongoDB is unreachable, with a clear error instead of a silent hang.
    await client.admin.command("ping")
    print(f"[database] Connected to MongoDB at {settings.MONGODB_URI}, db={settings.MONGODB_DB_NAME}")


async def close_mongo_connection():
    global client
    if client:
        client.close()
        print("[database] MongoDB connection closed")


def get_db():
    if db is None:
        raise RuntimeError(
            "Database not initialized. Did the app startup event run? "
            "Check that MongoDB is reachable at the configured MONGODB_URI."
        )
    return db
