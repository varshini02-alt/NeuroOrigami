"""
Smoke tests for API endpoints that don't require a live MongoDB connection.
Full end-to-end tests (register -> login -> create origami -> session) require a
running MongoDB instance -- see MANUAL_TESTING_CHECKLIST.md for that flow.
"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health_check():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_register_missing_fields_returns_422():
    response = client.post("/api/auth/register", json={"email": "a@b.com"})
    assert response.status_code == 422


def test_login_wrong_shape_returns_422():
    response = client.post("/api/auth/login", json={"email": "not-an-email"})
    assert response.status_code == 422
