# backend/tests/test_kpi_errors.py
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_trends_filter_bad_date_format():
    resp = client.get("/kpi/trends/filter?start=2025/01/01&end=2025-01-10")
    assert resp.status_code == 400
    assert "YYYY-MM-DD" in resp.json().get("detail", "") or "format" in resp.json().get("detail", "")

def test_trends_filter_start_after_end():
    resp = client.get("/kpi/trends/filter?start=2025-02-10&end=2025-01-10")
    assert resp.status_code == 400
    assert "start" in resp.json().get("detail", "") or "before" in resp.json().get("detail", "")
