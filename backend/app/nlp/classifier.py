import re

def classify_query(query: str):
    query = query.lower()

    # Basic keyword mapping for now
    if "sales" in query:
        return {"action": "GET_KPI", "kpi": "sales"}

    if "active users" in query or "user count" in query:
        return {"action": "GET_KPI", "kpi": "active_users"}

    if "conversion" in query:
        return {"action": "GET_KPI", "kpi": "conversion_rate"}

    if "growth" in query:
        return {"action": "GET_KPI", "kpi": "monthly_growth"}

    if "overview" in query:
        return {"action": "GET_OVERVIEW"}

    # fallback
    return {"action": "UNKNOWN"}
