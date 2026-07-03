import datetime
from fastapi.testclient import TestClient
from .main import app
from .database import SessionLocal
from .models import SystemAccessLog, AdmissionFunnel, Student

client = TestClient(app)

def get_token(login_id: str) -> str:
    response = client.post(
        "/api/auth/login",
        json={"login_id": login_id, "password": "password123"}
    )
    return response.json()["access_token"]

def run_core_api_tests():
    print("----- START PHASE 3 CORE API VERIFICATION -----")
    
    # 토큰 준비
    admin_token = get_token("admin1")
    admission_token = get_token("admission1")
    homeroom_token = get_token("homeroom1")
    subject_token = get_token("subject1")
    staff_token = get_token("staff1")

    headers_admin = {"Authorization": f"Bearer {admin_token}"}
    headers_admission = {"Authorization": f"Bearer {admission_token}"}
    headers_homeroom = {"Authorization": f"Bearer {homeroom_token}"}
    headers_subject = {"Authorization": f"Bearer {subject_token}"}
    headers_staff = {"Authorization": f"Bearer {staff_token}"}

    # 1. 학생 리스트 및 검색 API 테스트
    print("\n[Test 1] Get student list...")
    response = client.get("/api/students", headers=headers_homeroom)
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert data["total"] >= 3
    print("-> SUCCESS: Student list retrieved.")

    # 2. 신규 지원자 등록 API 테스트
    print("\n[Test 2] Create a new applicant...")
    new_applicant = {
        "name": "성춘향",
        "birth_date": "2011-04-15",
        "applicant_no": "A2026-004"
    }
    response = client.post("/api/students", json=new_applicant, headers=headers_admission)
    assert response.status_code == 200
    created_student = response.json()
    student_id = created_student["student_id"]
    assert created_student["name"] == "성춘향"
    assert created_student["status"] == "APPLIED"
    
    # DB 직접 검증: 입학 파이프라인에 LEAD 단계로 생성되었는지 확인
    db = SessionLocal()
    funnel = db.query(AdmissionFunnel).filter(AdmissionFunnel.student_id == student_id).first()
    assert funnel is not None
    assert funnel.current_stage == "LEAD"
    db.close()
    print("-> SUCCESS: Applicant created and funnel registered as LEAD.")

    # 3. 학적 상태 변경 API 테스트 (합격 후 재학 등록)
    print("\n[Test 3] Update student status to ENROLLED...")
    update_data = {
        "status": "ENROLLED",
        "student_no": "20260004",
        "grade": 2,
        "class_room": 3
    }
    response = client.patch(f"/api/students/{student_id}/status", json=update_data, headers=headers_staff)
    assert response.status_code == 200
    updated_student = response.json()
    assert updated_student["status"] == "ENROLLED"
    assert updated_student["student_no"] == "20260004"
    
    # DB 직접 검증: 파이프라인 단계가 REGISTERED로 승급되었는지 확인
    db = SessionLocal()
    funnel = db.query(AdmissionFunnel).filter(AdmissionFunnel.student_id == student_id).first()
    assert funnel.current_stage == "REGISTERED"
    db.close()
    print("-> SUCCESS: Status updated to ENROLLED, funnel stage promoted to REGISTERED.")

    # 4. 상담 기록 작성 API 테스트 (감사 로그 WRITE 확인)
    print("\n[Test 4] Create consultation log...")
    db = SessionLocal()
    access_logs_before = db.query(SystemAccessLog).count()
    db.close()

    new_log = {
        "student_id": student_id,
        "category": "HOMEROOM",
        "summary": "신규 배정 학생 초기 면담",
        "content": "이전 학교에서의 학업 상태를 점검하고 반 분위기 적응을 유도함.",
        "security_level": 3,
        "tags": "#상담,#신입",
        "consulted_at": "2026-07-03T10:00:00"
    }
    response = client.post("/api/consultations", json=new_log, headers=headers_homeroom)
    assert response.status_code == 200
    log_data = response.json()
    assert log_data["teacher_name"] == "박담임"

    # 비동기 백그라운드 태스크 수행 시간을 고려하여 DB 감사 로그 생성 검증
    # 이 테스트 클라이언트는 동기 모드로 돌기 때문에 요청 즉시 DB를 조회하면 로그가 생성되어 있음
    db = SessionLocal()
    access_logs_after = db.query(SystemAccessLog).count()
    assert access_logs_after == access_logs_before + 1
    last_log = db.query(SystemAccessLog).order_by(SystemAccessLog.access_id.desc()).first()
    assert last_log.action_type == "WRITE"
    assert last_log.student_id == student_id
    db.close()
    print("-> SUCCESS: Consultation log created and Audit Log (WRITE) captured.")

    # 5. 보안 마스킹 검증 (학생 김철수 - student_id = 1)
    # 김철수 학생은 2학년 3반 재학생이며,
    # 1등급 민감 상담(log_id=3)이 담임교사(homeroom1)에 의해 기입되어 있음.
    print("\n[Test 5] Security masking check for security_level=1 log...")
    chulsoo_id = 1

    # 5.1 담임교사(homeroom1, 2학년 3반 담임)가 조회하는 경우: 마스킹 없음 (원문 노출)
    response = client.get(f"/api/students/{chulsoo_id}/timeline", headers=headers_homeroom)
    assert response.status_code == 200
    timeline = response.json()
    sensitive_log = next(log for log in timeline["timeline_logs"] if log["security_level"] == 1)
    assert "마찰" in sensitive_log["content"]  # 원문에 포함된 단어가 존재해야 함
    print("-> SUCCESS: Homeroom teacher can see plain content of security_level 1 log.")

    # 5.2 교과교사(subject1)가 조회하는 경우: 마스킹 처리되어야 함
    response = client.get(f"/api/students/{chulsoo_id}/timeline", headers=headers_subject)
    assert response.status_code == 200
    timeline = response.json()
    sensitive_log = next(log for log in timeline["timeline_logs"] if log["security_level"] == 1)
    assert "보안 처리된 민감 정보입니다" in sensitive_log["content"]
    # 추가로 교과교사는 본인이 쓴 글이 아니면 3등급 일반 정보도 masking 처리되어야 함 (기획 사양)
    non_author_log = next(log for log in timeline["timeline_logs"] if log["security_level"] == 3 and log["category"] == "HOMEROOM")
    assert "보안 처리된 민감 정보입니다" in non_author_log["content"]
    print("-> SUCCESS: Subject teacher content is properly masked for other's logs.")

    # 5.3 입학상담원(admission1)이 조회하는 경우: 입학전 학생이 아니므로 차단(403 Forbidden)되어야 함
    response = client.get(f"/api/students/{chulsoo_id}/timeline", headers=headers_admission)
    assert response.status_code == 403
    print("-> SUCCESS: Admission counsellor correctly blocked from viewing Enrolled student timeline.")

    # 5.4 ADMIN(admin1)이 조회하는 경우: 마스킹 없음 (원문 노출)
    response = client.get(f"/api/students/{chulsoo_id}/timeline", headers=headers_admin)
    assert response.status_code == 200
    timeline = response.json()
    sensitive_log = next(log for log in timeline["timeline_logs"] if log["security_level"] == 1)
    assert "마찰" in sensitive_log["content"]
    print("-> SUCCESS: Admin can see plain content of security_level 1 log.")

    # 6. 시스템 감사 로그 (READ) 자동 생성 검증
    # 5.4에서 ADMIN이 조회했으므로 감사 로그 테이블에 READ 로그가 남았는지 확인
    print("\n[Test 6] Verification of Audit Log (READ) capture...")
    db = SessionLocal()
    last_log = db.query(SystemAccessLog).order_by(SystemAccessLog.access_id.desc()).first()
    assert last_log.action_type == "READ"
    assert last_log.student_id == chulsoo_id
    db.close()
    print("-> SUCCESS: Access log recorded as READ.")

    print("\n[SUCCESS] Phase 3 Core API & Security Logic Verification Completed Successfully!")
    print("----- END PHASE 3 CORE API VERIFICATION -----")

if __name__ == "__main__":
    run_core_api_tests()
