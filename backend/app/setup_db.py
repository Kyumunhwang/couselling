import datetime
import bcrypt
from sqlalchemy.orm import Session
from .database import engine, SessionLocal, Base
from .models import Student, Teacher, ConsultationLog, AdmissionFunnel, SystemAccessLog

def get_password_hash(password: str) -> str:
    pwd_bytes = password.encode('utf-8')
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(pwd_bytes, salt)
    return hashed.decode('utf-8')

def setup_database():
    print("Creating database tables...")
    # 테이블 생성
    Base.metadata.create_all(bind=engine)
    
    db: Session = SessionLocal()
    try:
        # 데이터가 이미 존재한다면 추가 적재하지 않음
        if db.query(Teacher).first():
            print("Database already contains data. Skipping initial setup.")
            return

        print("Seeding initial mock data...")

        # 1. 교사(Teachers) 데이터 등록
        teachers = [
            Teacher(
                login_id="admin1",
                password_hash=get_password_hash("password123"),
                name="김교장",
                role="ADMIN",
                is_active=True
            ),
            Teacher(
                login_id="admission1",
                password_hash=get_password_hash("password123"),
                name="이입학",
                role="ADMISSION",
                is_active=True
            ),
            Teacher(
                login_id="homeroom1",
                password_hash=get_password_hash("password123"),
                name="박담임",
                role="HOMEROOM",
                assigned_grade=2,
                assigned_class=3,
                is_active=True
            ),
            Teacher(
                login_id="subject1",
                password_hash=get_password_hash("password123"),
                name="최정보",
                role="SUBJECT",
                subject_name="정보(컴퓨터)",
                is_active=True
            ),
            Teacher(
                login_id="staff1",
                password_hash=get_password_hash("password123"),
                name="정행정",
                role="STAFF",
                is_active=True
            )
        ]
        db.add_all(teachers)
        db.commit()

        # 2. 학생(Students) 데이터 등록
        students = [
            Student(
                applicant_no="A2026-001",
                student_no="20260001",
                name="김철수",
                birth_date=datetime.date(2010, 5, 12),
                status="ENROLLED",
                grade=2,
                class_room=3
            ),
            Student(
                applicant_no="A2026-002",
                student_no=None,
                name="이영희",
                birth_date=datetime.date(2011, 8, 24),
                status="APPLIED",
                grade=None,
                class_room=None
            ),
            Student(
                applicant_no="A2026-003",
                student_no=None,
                name="박민수",
                birth_date=datetime.date(2010, 11, 3),
                status="PASSED",
                grade=None,
                class_room=None
            )
        ]
        db.add_all(students)
        db.commit()

        # 2-5. 수강 과목(StudentSubject) 데이터 등록
        s_chulsoo = db.query(Student).filter(Student.name == "김철수").first()
        s_younghee = db.query(Student).filter(Student.name == "이영희").first()
        s_minsu = db.query(Student).filter(Student.name == "박민수").first()

        from .models import StudentSubject
        student_subjects = [
            StudentSubject(student_id=s_chulsoo.student_id, subject_name="정보(컴퓨터)"),
            StudentSubject(student_id=s_chulsoo.student_id, subject_name="수학"),
            StudentSubject(student_id=s_younghee.student_id, subject_name="영어"),
            StudentSubject(student_id=s_minsu.student_id, subject_name="수학")
        ]
        db.add_all(student_subjects)
        db.commit()

        # 3. 입학 파이프라인(AdmissionFunnel) 등록
        # student_id를 조회하여 매핑
        s_chulsoo = db.query(Student).filter(Student.name == "김철수").first()
        s_younghee = db.query(Student).filter(Student.name == "이영희").first()
        s_minsu = db.query(Student).filter(Student.name == "박민수").first()

        funnels = [
            AdmissionFunnel(
                student_id=s_chulsoo.student_id,
                current_stage="REGISTERED",
                score=95
            ),
            AdmissionFunnel(
                student_id=s_younghee.student_id,
                current_stage="LEAD",
                score=None
            ),
            AdmissionFunnel(
                student_id=s_minsu.student_id,
                current_stage="ACCEPTED",
                score=88
            )
        ]
        db.add_all(funnels)
        db.commit()

        # 4. 상담 이력(ConsultationLogs) 등록
        t_admission = db.query(Teacher).filter(Teacher.login_id == "admission1").first()
        t_homeroom = db.query(Teacher).filter(Teacher.login_id == "homeroom1").first()
        t_subject = db.query(Teacher).filter(Teacher.login_id == "subject1").first()

        logs = [
            ConsultationLog(
                student_id=s_chulsoo.student_id,
                teacher_id=t_admission.teacher_id,
                category="ADMISSION",
                summary="[입학] IT 계열 진학 문의 및 사전 상담",
                content="컴퓨터 관련 분야로의 진로 희망이 매우 뚜렷함. 특성화 고등학교의 커리큘럼 및 학업 수준에 대해 질문하였고, 관련 자격증 준비 상태에 대해 파악함. 학구열이 높음.",
                record_ready_text=None,
                security_level=3,
                tags="#입학,#진로,#문의",
                consulted_at=datetime.datetime(2026, 3, 10, 14, 30, 0)
            ),
            ConsultationLog(
                student_id=s_chulsoo.student_id,
                teacher_id=t_homeroom.teacher_id,
                category="HOMEROOM",
                summary="[담임] 학업 목표 설정 및 학급 적응 면담",
                content="새로운 학급 환경에 대한 적응도가 매우 높으며 반 친구들과도 활발히 어울림. 전공 교과에 대한 기대감이 크고 컴퓨터 동아리 가입을 원하여 안내함. 지속적인 모니터링 예정.",
                record_ready_text=None,
                security_level=3,
                tags="#학업,#학급적응,#진로",
                consulted_at=datetime.datetime(2026, 4, 5, 16, 0, 0)
            ),
            ConsultationLog(
                student_id=s_chulsoo.student_id,
                teacher_id=t_homeroom.teacher_id,
                category="HOMEROOM",
                summary="[담임/비공개] 교우 관계 갈등 및 심리 불안 상담",
                content="최근 학급 내 특정 모둠 과제 수행 중 조원들과의 마찰로 인해 스트레스를 많이 호소함. 평소보다 말수가 적고 우울해 보여 개별 특별 상담을 진행함. 정서적 지지가 필요하며 지속적인 주의 깊은 관찰이 필요함.",
                record_ready_text=None,
                security_level=1,  # 최고민감 정보
                tags="#교우관계,#정서불안,#특별관리",
                consulted_at=datetime.datetime(2026, 6, 20, 11, 0, 0)
            ),
            ConsultationLog(
                student_id=s_chulsoo.student_id,
                teacher_id=t_subject.teacher_id,
                category="SUBJECT",
                summary="[교과] 정보 교과 프로젝트 수행 평가 상담",
                content="프로그래밍 기초 수업 시 뛰어난 논리적 분석력을 보임. 수행평가 파이썬 알고리즘 구현 과제에서 모범 코드를 작성하였음. 친구들에게 코드를 설명해 주는 도우미 역할을 자처함.",
                record_ready_text=None,
                security_level=3,
                tags="#정보교과,#프로그래밍,#우수",
                consulted_at=datetime.datetime(2026, 6, 28, 14, 0, 0)
            )
        ]
        db.add_all(logs)
        db.commit()

        # 5. 시스템 접근 로그(SystemAccessLogs) 시드 데이터 등록
        t_admin = db.query(Teacher).filter(Teacher.login_id == "admin1").first()
        access_logs = [
            SystemAccessLog(
                teacher_id=t_homeroom.teacher_id,
                student_id=s_chulsoo.student_id,
                action_type="WRITE"
            ),
            SystemAccessLog(
                teacher_id=t_admin.teacher_id,
                student_id=s_chulsoo.student_id,
                action_type="READ"
            )
        ]
        db.add_all(access_logs)
        db.commit()

        print("Database setup and seeding completed successfully!")
    except Exception as e:
        db.rollback()
        print(f"Error during database setup: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    setup_database()
