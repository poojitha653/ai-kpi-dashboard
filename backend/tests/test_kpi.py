from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_kpi_summary():
    response = client.get("/kpi/summary")
    assert response.status_code == 200

    data = response.json()
    assert "total_users" in data
    assert "active_users" in data
    assert "conversion_rate" in data
    assert "monthly_revenue" in data
