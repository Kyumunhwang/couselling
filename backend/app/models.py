from sqlalchemy import Column, Integer, String, Date, DateTime, Boolean, ForeignKey, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from .database import Base

class Student(Base):
    __tablename__ = "students"

    student_id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    applicant_no = Column(String(20), unique=True, nullable=True, index=True)
    student_no = Column(String(20), unique=True, nullable=True, index=True)
    name = Column(String(50), nullable=False, index=True)
    birth_date = Column(Date, nullable=False)
    status = Column(String(20), nullable=False, default="APPLIED")  # APPLIED, PASSED, ENROLLED, DROPPED
    grade = Column(Integer, nullable=True)
    class_room = Column(Integer, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # 관계 정의
    consultation_logs = relationship("ConsultationLog", back_populates="student", cascade="all, delete-orphan")
    admission_funnel = relationship("AdmissionFunnel", back_populates="student", uselist=False, cascade="all, delete-orphan")
    access_logs = relationship("SystemAccessLog", back_populates="student", cascade="all, delete-orphan")
    subjects = relationship("StudentSubject", back_populates="student", cascade="all, delete-orphan")

class StudentSubject(Base):
    __tablename__ = "student_subjects"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    student_id = Column(Integer, ForeignKey("students.student_id", ondelete="CASCADE"), nullable=False)
    subject_name = Column(String(50), nullable=False, index=True)

    # 관계 정의
    student = relationship("Student", back_populates="subjects")


class Teacher(Base):
    __tablename__ = "teachers"

    teacher_id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    login_id = Column(String(30), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    name = Column(String(50), nullable=False)
    role = Column(String(20), nullable=False)  # ADMIN, ADMISSION, HOMEROOM, SUBJECT, STAFF
    assigned_grade = Column(Integer, nullable=True)
    assigned_class = Column(Integer, nullable=True)
    subject_name = Column(String(50), nullable=True)
    is_active = Column(Boolean, default=True)

    # 관계 정의
    consultation_logs = relationship("ConsultationLog", back_populates="teacher")
    access_logs = relationship("SystemAccessLog", back_populates="teacher")


class ConsultationLog(Base):
    __tablename__ = "consultation_logs"

    log_id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    student_id = Column(Integer, ForeignKey("students.student_id", ondelete="CASCADE"), nullable=False)
    teacher_id = Column(Integer, ForeignKey("teachers.teacher_id", ondelete="RESTRICT"), nullable=False)
    category = Column(String(20), nullable=False)  # ADMISSION, HOMEROOM, SUBJECT, STAFF
    summary = Column(String(255), nullable=False)
    content = Column(Text, nullable=False)  # 평문 텍스트 저장 (암호화 제외)
    record_ready_text = Column(Text, nullable=True)  # 생기부용 교사 수동 정제 요약
    security_level = Column(Integer, default=3)  # 1: 최고민감, 2: 내부공유, 3: 일반노출
    tags = Column(String(255), nullable=True)  # 콤마로 구분된 해시태그
    consulted_at = Column(DateTime, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # 관계 정의
    student = relationship("Student", back_populates="consultation_logs")
    teacher = relationship("Teacher", back_populates="consultation_logs")


class AdmissionFunnel(Base):
    __tablename__ = "admission_funnel"

    funnel_id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    student_id = Column(Integer, ForeignKey("students.student_id", ondelete="CASCADE"), nullable=False, unique=True)
    current_stage = Column(String(30), nullable=False, default="LEAD")  # LEAD, CONSULTED, INTERVIEW, ACCEPTED, REGISTERED, CANCELED
    drop_reason = Column(String(255), nullable=True)
    score = Column(Integer, nullable=True)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # 관계 정의
    student = relationship("Student", back_populates="admission_funnel")


class SystemAccessLog(Base):
    __tablename__ = "system_access_logs"

    access_id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    teacher_id = Column(Integer, ForeignKey("teachers.teacher_id", ondelete="RESTRICT"), nullable=False)
    student_id = Column(Integer, ForeignKey("students.student_id", ondelete="CASCADE"), nullable=False)
    action_type = Column(String(20), nullable=False)  # READ, WRITE, EXPORT
    accessed_at = Column(DateTime(timezone=True), server_default=func.now())

    # 관계 정의
    student = relationship("Student", back_populates="access_logs")
    teacher = relationship("Teacher", back_populates="access_logs")
