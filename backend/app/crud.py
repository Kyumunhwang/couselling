from sqlalchemy.orm import Session
from sqlalchemy import or_, desc
from typing import Optional, List
from . import models, schemas

# 1. 학생 목록 조회 및 검색 (페이징 포함)
def get_students(
    db: Session,
    query: Optional[str] = None,
    grade: Optional[int] = None,
    class_room: Optional[int] = None,
    status: Optional[str] = None,
    subject_name: Optional[str] = None,
    page: int = 1,
    limit: int = 10
):
    offset = (page - 1) * limit
    db_query = db.query(models.Student)

    if query:
        # 이름, 학번, 또는 지원 번호로 검색
        db_query = db_query.filter(
            or_(
                models.Student.name.like(f"%{query}%"),
                models.Student.student_no.like(f"%{query}%"),
                models.Student.applicant_no.like(f"%{query}%")
            )
        )
    if grade is not None:
        db_query = db_query.filter(models.Student.grade == grade)
    if class_room is not None:
        db_query = db_query.filter(models.Student.class_room == class_room)
    if status:
        db_query = db_query.filter(models.Student.status == status)
    if subject_name:
        db_query = db_query.filter(models.Student.subjects.any(models.StudentSubject.subject_name == subject_name))

    total = db_query.count()
    items = db_query.order_by(models.Student.student_id).offset(offset).limit(limit).all()
    return items, total

# 2. 신규 학생(입학 지원자) 등록 및 파이프라인 최초 연계
def create_student(db: Session, student_in: schemas.StudentCreate) -> models.Student:
    db_student = models.Student(
        name=student_in.name,
        birth_date=student_in.birth_date,
        applicant_no=student_in.applicant_no,
        status="APPLIED"  # 초기 상태는 입학상담
    )
    db.add(db_student)
    db.commit()
    db.refresh(db_student)

    # 입학 파이프라인(Funnel)도 자동으로 LEAD 단계로 생성하여 연계
    db_funnel = models.AdmissionFunnel(
        student_id=db_student.student_id,
        current_stage="LEAD"
    )
    db.add(db_funnel)
    db.commit()
    
    return db_student

# 3. 학적 상태 변경 및 입학 파이프라인 연동 업데이트
def update_student_status(
    db: Session,
    student_id: int,
    status_in: schemas.StudentUpdateStatus
) -> Optional[models.Student]:
    db_student = db.query(models.Student).filter(models.Student.student_id == student_id).first()
    if not db_student:
        return None

    db_student.status = status_in.status
    if status_in.student_no is not None:
        db_student.student_no = status_in.student_no
    if status_in.grade is not None:
        db_student.grade = status_in.grade
    if status_in.class_room is not None:
        db_student.class_room = status_in.class_room
    
    db.commit()
    db.refresh(db_student)

    # 학적 상태가 ENROLLED(재학)로 변경되는 경우, 파이프라인 단계도 REGISTERED(등록완료)로 자동 승급
    db_funnel = db.query(models.AdmissionFunnel).filter(models.AdmissionFunnel.student_id == student_id).first()
    if db_funnel:
        if status_in.status == "ENROLLED":
            db_funnel.current_stage = "REGISTERED"
        elif status_in.status == "PASSED":
            db_funnel.current_stage = "ACCEPTED"
        db.commit()

    return db_student

def update_student(
    db: Session,
    student_id: int,
    student_in: schemas.StudentUpdate
) -> Optional[models.Student]:
    db_student = db.query(models.Student).filter(models.Student.student_id == student_id).first()
    if not db_student:
        return None

    if student_in.name is not None:
        db_student.name = student_in.name
    if student_in.birth_date is not None:
        db_student.birth_date = student_in.birth_date
    if student_in.applicant_no is not None:
        db_student.applicant_no = student_in.applicant_no
    if student_in.student_no is not None:
        db_student.student_no = student_in.student_no
    if student_in.status is not None:
        db_student.status = student_in.status
    if student_in.grade is not None:
        db_student.grade = student_in.grade
    if student_in.class_room is not None:
        db_student.class_room = student_in.class_room

    # 교과 매핑 갱신
    if student_in.subjects is not None:
        db.query(models.StudentSubject).filter(models.StudentSubject.student_id == student_id).delete()
        for subj_name in set(student_in.subjects):
            subj_name_clean = subj_name.strip()
            if subj_name_clean:
                new_subject = models.StudentSubject(student_id=student_id, subject_name=subj_name_clean)
                db.add(new_subject)

    db.commit()
    db.refresh(db_student)
    return db_student

def delete_student(db: Session, student_id: int) -> bool:
    db_student = db.query(models.Student).filter(models.Student.student_id == student_id).first()
    if not db_student:
        return False
    
    db.delete(db_student)
    db.commit()
    return True

# 4. 학생 타임라인 조회 (상담 이력 조회)
def get_student_timeline_logs(db: Session, student_id: int) -> List[models.ConsultationLog]:
    return db.query(models.ConsultationLog)\
        .filter(models.ConsultationLog.student_id == student_id)\
        .order_by(desc(models.ConsultationLog.consulted_at))\
        .all()

# 5. 상담 작성
def create_consultation_log(
    db: Session,
    teacher_id: int,
    log_in: schemas.ConsultationCreate
) -> models.ConsultationLog:
    db_log = models.ConsultationLog(
        student_id=log_in.student_id,
        teacher_id=teacher_id,
        category=log_in.category,
        summary=log_in.summary,
        content=log_in.content,
        security_level=log_in.security_level,
        tags=log_in.tags,
        consulted_at=log_in.consulted_at
    )
    db.add(db_log)
    db.commit()
    db.refresh(db_log)
    return db_log

# 6. 시스템 감사 로그(System Access Log) 기록
def log_system_access(db: Session, teacher_id: int, student_id: int, action_type: str):
    db_log = models.SystemAccessLog(
        teacher_id=teacher_id,
        student_id=student_id,
        action_type=action_type
    )
    db.add(db_log)
    db.commit()
    return db_log
