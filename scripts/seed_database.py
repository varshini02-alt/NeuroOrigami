"""
Inserts DEMO/SEED origami content (Tulip, Boat, Butterfly, Frog) with step metadata,
so the frontend has something to display during development.

IMPORTANT: this is clearly demo/seed data for development purposes, per the project
requirement not to fabricate real student performance data. It seeds ORIGAMI CONTENT
(names, descriptions, step titles) -- not fake student sessions or fake AI results.
video_path/image_path/audio_en are left as documented placeholders; you must add real
media files under media/ and update these paths via the admin panel or directly here.

Usage:
    python scripts/seed_database.py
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

ORIGAMI_SEED = [
    {
        "name": "Tulip",
        "difficulty": "easy",
        "description": "A simple tulip fold -- a gentle introduction to origami with only a few clean folds.",
        "number_of_steps": 6,
        "estimated_minutes": 8,
        "status": "published",
        "image_path": None,
        "steps": [
            "Fold the paper in half diagonally to make a triangle.",
            "Fold the two bottom corners up to the top point.",
            "Fold the top left and right corners towards the centre.",
            "Tuck the small flap into the pocket to lock the fold.",
            "Gently curl the petals outward to shape the flower.",
            "Add the stem by rolling a second sheet of green paper.",
        ],
    },
    {
        "name": "Boat",
        "difficulty": "medium",
        "description": "A classic paper boat -- practises squash folds and symmetry.",
        "number_of_steps": 8,
        "estimated_minutes": 12,
        "status": "published",
        "image_path": None,
        "steps": [
            "Fold the paper in half lengthwise.",
            "Fold in half again to find the centre crease.",
            "Fold the top corners down to the centre line.",
            "Fold the bottom edges up on both sides.",
            "Tuck the corners into the pockets formed.",
            "Open the shape gently from the bottom.",
            "Flatten into a square, then pull the sides apart.",
            "Shape the boat by pulling the two ends outward.",
        ],
    },
    {
        "name": "Butterfly",
        "difficulty": "hard",
        "description": "A symmetric butterfly with an inside-reverse fold -- the most advanced of the four.",
        "number_of_steps": 10,
        "estimated_minutes": 18,
        "status": "published",
        "image_path": None,
        "steps": [
            "Fold the paper in half diagonally, then unfold.",
            "Fold in half the other diagonal, then unfold.",
            "Collapse the paper along the creases into a triangle.",
            "Fold the top layer's corners to the centre.",
            "Repeat on the reverse side.",
            "Perform an inside-reverse fold on the top point.",
            "Fold the wings down on both sides.",
            "Pinch the body crease to shape the butterfly.",
            "Adjust the wing angle for symmetry.",
            "Flatten the final shape gently.",
        ],
    },
    {
        "name": "Frog",
        "difficulty": "medium",
        "description": "A jumping frog -- fun, mechanical, and configurable difficulty from the admin panel.",
        "number_of_steps": 10,
        "estimated_minutes": 15,
        "status": "published",
        "image_path": None,
        "steps": [f"Frog step {i+1} instruction placeholder -- edit via admin panel." for i in range(10)],
    },
]


async def seed():
    client = AsyncIOMotorClient(MONGODB_URI)
    db = client[MONGODB_DB_NAME]

    for origami in ORIGAMI_SEED:
        steps_text = origami.pop("steps")
        existing = await db.origamis.find_one({"name": origami["name"]})
        if existing:
            print(f"Skipping '{origami['name']}' -- already seeded.")
            continue

        result = await db.origamis.insert_one(origami)
        origami_id = str(result.inserted_id)

        for i, step_desc in enumerate(steps_text, start=1):
            await db.steps.insert_one({
                "origami_id": origami_id,
                "step_number": i,
                "title": f"Step {i}",
                "description": step_desc,
                "video_path": None,   # add a real video file path via admin panel
                "image_path": None,
                "audio_en": None,     # add a generated/recorded audio file path
            })

        print(f"Seeded '{origami['name']}' with {len(steps_text)} steps.")

    print("Seeding complete. This is DEMO CONTENT -- add real media via the admin panel.")
    client.close()


if __name__ == "__main__":
    asyncio.run(seed())
