# backend/tests/test_ai_errors.py
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_ai_missing_question_field_returns_422():
    # missing 'question' -> pydantic validation fails -> 422 Unprocessable Entity
    resp = client.post("/ai/query", json={})
    assert resp.status_code == 422

def test_ai_empty_question_returns_400():
    # present but empty -> our endpoint raises 400
    resp = client.post("/ai/query", json={"question": "   "})
    assert resp.status_code == 400
    assert "non-empty" in resp.json().get("detail", "") or "must be" in resp.json().get("detail", "")
