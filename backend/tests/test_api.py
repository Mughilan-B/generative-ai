import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture
def unauthenticated_client():
    return TestClient(app)


def test_health(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["service"] == "Mughi AI"


def test_register_and_login(client):
    email = "test@mughi.ai"
    password = "testpass123"

    reg = client.post("/api/auth/register", json={
        "email": email,
        "password": password,
        "full_name": "Test User",
    })
    assert reg.status_code == 200
    assert "access_token" in reg.json()

    login = client.post("/api/auth/login", json={"email": email, "password": password})
    assert login.status_code == 200
    token = login.json()["access_token"]

    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == email


def test_create_conversation(client):
    email = "conv@mughi.ai"
    reg = client.post("/api/auth/register", json={
        "email": email,
        "password": "testpass123",
        "full_name": "Conv User",
    })
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    conv = client.post("/api/conversations", json={"title": "Test Chat"}, headers=headers)
    assert conv.status_code == 200
    assert conv.json()["title"] == "Test Chat"

    convs = client.get("/api/conversations", headers=headers)
    assert convs.status_code == 200
    assert len(convs.json()) >= 1
