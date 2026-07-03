from fastapi.testclient import TestClient
from .main import app

client = TestClient(app)

def run_auth_tests():
    print("----- START AUTH & RBAC VERIFICATION -----")
    
    # 1. 올바른 계정으로 로그인 테스트 (ADMIN)
    print("\n[Test 1] Login with valid ADMIN credentials...")
    response = client.post(
        "/api/auth/login",
        json={"login_id": "admin1", "password": "password123"}
    )
    assert response.status_code == 200, f"Login failed: {response.text}"
    admin_data = response.json()
    assert "access_token" in admin_data
    assert admin_data["role"] == "ADMIN"
    assert admin_data["token_type"] == "bearer"
    admin_token = admin_data["access_token"]
    print("-> SUCCESS: JWT Token generated successfully for ADMIN.")

    # 2. 틀린 비밀번호 로그인 테스트
    print("\n[Test 2] Login with invalid credentials...")
    response = client.post(
        "/api/auth/login",
        json={"login_id": "admin1", "password": "wrong_password"}
    )
    assert response.status_code == 401
    print("-> SUCCESS: Correctly rejected invalid password (401 Unauthorized).")

    # 3. 올바른 계정으로 로그인 테스트 (HOMEROOM)
    print("\n[Test 3] Login with valid HOMEROOM credentials...")
    response = client.post(
        "/api/auth/login",
        json={"login_id": "homeroom1", "password": "password123"}
    )
    assert response.status_code == 200
    homeroom_data = response.json()
    homeroom_token = homeroom_data["access_token"]
    print("-> SUCCESS: JWT Token generated successfully for HOMEROOM teacher.")

    # 4. ADMIN 전용 API 테스트
    print("\n[Test 4] Request Admin-only API...")
    # ADMIN 토큰으로 요청
    headers_admin = {"Authorization": f"Bearer {admin_token}"}
    response = client.get("/api/test/admin-only", headers=headers_admin)
    assert response.status_code == 200, f"Failed: {response.text}"
    print("-> SUCCESS: ADMIN access allowed (200 OK).")

    # HOMEROOM 토큰으로 ADMIN 전용 API 요청 (차단되어야 함)
    headers_homeroom = {"Authorization": f"Bearer {homeroom_token}"}
    response = client.get("/api/test/admin-only", headers=headers_homeroom)
    assert response.status_code == 403, f"Unexpected access granted: {response.text}"
    print("-> SUCCESS: Correctly blocked HOMEROOM teacher from ADMIN API (403 Forbidden).")

    # 5. ADMIN or HOMEROOM API 테스트
    print("\n[Test 5] Request Admin-or-Homeroom API...")
    # HOMEROOM 토큰으로 요청 (허용되어야 함)
    response = client.get("/api/test/homeroom-or-admin", headers=headers_homeroom)
    assert response.status_code == 200, f"Failed: {response.text}"
    print("-> SUCCESS: HOMEROOM access allowed (200 OK).")

    # 6. 토큰 미인증 요청 테스트
    print("\n[Test 6] Request secured API without token...")
    response = client.get("/api/test/any-teacher")
    assert response.status_code == 401
    print("-> SUCCESS: Correctly blocked request without JWT token (401 Unauthorized).")

    print("\n[SUCCESS] Authentication & RBAC Middleware Verification Completed Successfully!")
    print("----- END AUTH & RBAC VERIFICATION -----")

if __name__ == "__main__":
    run_auth_tests()
