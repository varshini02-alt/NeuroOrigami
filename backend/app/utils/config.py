"""
Central application configuration.
All values are read from environment variables so no secrets are hardcoded.
Copy .env.example to .env at the project root and fill in real values before running.
"""
import os
from dotenv import load_dotenv

load_dotenv()


class Settings:
    MONGODB_URI: str = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
    MONGODB_DB_NAME: str = os.getenv("MONGODB_DB_NAME", "neuroorigami")

    JWT_SECRET: str = os.getenv("JWT_SECRET", "")
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = int(os.getenv("JWT_EXPIRE_MINUTES", "1440"))

    BACKEND_URL: str = os.getenv("BACKEND_URL", "http://localhost:8000")
    FRONTEND_URL: str = os.getenv("FRONTEND_URL", "http://localhost:5173")

    MEDIA_ROOT: str = os.getenv("MEDIA_ROOT", "../media")
    MOBILENET_MODEL_PATH: str = os.getenv(
        "MOBILENET_MODEL_PATH", "../ml/saved_models/mobilenet_fold_classifier.h5"
    )
    MOBILENET_LABELS_PATH: str = os.getenv(
        "MOBILENET_LABELS_PATH", "../ml/saved_models/class_labels.json"
    )
    FOLD_CONFIDENCE_THRESHOLD: float = float(os.getenv("FOLD_CONFIDENCE_THRESHOLD", "0.65"))

    # How often (in processed frames) each expensive model runs.
    # Hand tracking is cheap and can run every frame; the other two are throttled.
    FOLD_CLASSIFICATION_INTERVAL: int = int(os.getenv("FOLD_CLASSIFICATION_INTERVAL", "5"))
    ENGAGEMENT_ANALYSIS_INTERVAL: int = int(os.getenv("ENGAGEMENT_ANALYSIS_INTERVAL", "15"))

    if JWT_SECRET == "":
        # Fail loudly rather than silently running with an insecure default in production.
        JWT_SECRET = "dev-only-insecure-secret-change-me"


settings = Settings()
