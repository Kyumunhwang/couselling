from sqlalchemy.orm import Session
from .database import SessionLocal
from .models import Teacher, Student, ConsultationLog, AdmissionFunnel, SystemAccessLog

def verify_seeded_data():
    print("----- DB 데이터 검증 시작 -----")
    db: Session = SessionLocal()
    try:
        teachers_count = db.query(Teacher).count()
        students_count = db.query(Student).count()
        logs_count = db.query(ConsultationLog).count()
        funnels_count = db.query(AdmissionFunnel).count()
        access_count = db.query(SystemAccessLog).count()

        print(f"교사 수: {teachers_count}명 (기대값: 5명)")
        print(f"학생 수: {students_count}명 (기대값: 3명)")
        print(f"상담 이력 수: {logs_count}건 (기대값: 4건)")
        print(f"입학 파이프라인 수: {funnels_count}건 (기대값: 3건)")
        print(f"시스템 접근 로그 수: {access_count}건 (기대값: 2건)")

        assert teachers_count == 5, "교사 수가 일치하지 않습니다."
        assert students_count == 3, "학생 수가 일치하지 않습니다."
        assert logs_count == 4, "상담 이력 수가 일치하지 않습니다."
        assert funnels_count == 3, "입학 파이프라인 수가 일치하지 않습니다."
        assert access_count == 2, "시스템 접근 로그 수가 일치하지 않습니다."

        print("\n[관계형 데이터 검증]")
        # 김철수 학생 정보와 상담 이력 맵핑 검증
        student = db.query(Student).filter(Student.name == "김철수").first()
        assert student is not None, "김철수 학생 데이터가 없습니다."
        print(f"학생 이름: {student.name}, 학번: {student.student_no}")
        print(f"등록된 상담 건수: {len(student.consultation_logs)}건 (기대값: 4건)")
        assert len(student.consultation_logs) == 4, "김철수 학생의 상담 건수가 일치하지 않습니다."

        # 입학 파이프라인 관계 검증
        assert student.admission_funnel is not None, "김철수 학생의 입학 파이프라인이 없습니다."
        print(f"현재 전형 단계: {student.admission_funnel.current_stage} (기대값: REGISTERED)")
        assert student.admission_funnel.current_stage == "REGISTERED", "전형 단계가 일치하지 않습니다."

        # 민감 정보 확인
        sensitive_log = next(log for log in student.consultation_logs if log.security_level == 1)
        print(f"1등급 민감 상담 요약: {sensitive_log.summary}")
        print(f"1등급 민감 상담 내용: {sensitive_log.content[:30]}...")

        print("\n[SUCCESS] All database tables structure and Mock data seeding verified successfully!")
    except AssertionError as ae:
        print(f"[FAIL] {ae}")
    except Exception as e:
        print(f"[ERROR] {e}")
    finally:
        db.close()
        print("----- DB 데이터 검증 종료 -----")

if __name__ == "__main__":
    verify_seeded_data()
