from pydantic import BaseModel
from typing import Optional, List, Any
import datetime

# JWT 토큰 응답 스키마
class Token(BaseModel):
    access_token: str
    token_type: str
    role: str
    name: str

# 토큰 페이로드 데이터 스키마
class TokenData(BaseModel):
    login_id: Optional[str] = None
    role: Optional[str] = None
    teacher_id: Optional[int] = None

# 로그인 요청 스키마
class LoginRequest(BaseModel):
    login_id: str
    password: str

# 교사 정보 응답 스키마
class TeacherResponse(BaseModel):
    teacher_id: int
    login_id: str
    name: str
    role: str
    assigned_grade: Optional[int] = None
    assigned_class: Optional[int] = None
    subject_name: Optional[str] = None
    is_active: bool

    class Config:
        from_attributes = True

# 교사 등록 요청
class TeacherCreate(BaseModel):
    login_id: str
    password: str
    name: str
    role: str  # ADMIN, ADMISSION, HOMEROOM, SUBJECT, STAFF
    assigned_grade: Optional[int] = None
    assigned_class: Optional[int] = None
    subject_name: Optional[str] = None

# 교사 정보 수정 요청
class TeacherUpdate(BaseModel):
    name: Optional[str] = None
    role: Optional[str] = None
    assigned_grade: Optional[int] = None
    assigned_class: Optional[int] = None
    subject_name: Optional[str] = None
    is_active: Optional[bool] = None

# 비밀번호 변경 요청
class PasswordChange(BaseModel):
    new_password: str

# ----------------- Phase 3 추가 스키마 -----------------

# 학생 등록 요청
class StudentCreate(BaseModel):
    name: str
    birth_date: datetime.date
    applicant_no: Optional[str] = None

# 학생 학적 변경 요청
class StudentUpdateStatus(BaseModel):
    status: str  # APPLIED, PASSED, ENROLLED, DROPPED
    student_no: Optional[str] = None
    grade: Optional[int] = None
    class_room: Optional[int] = None

# 학생 전체 정보 수정 요청 (관리자용)
class StudentUpdate(BaseModel):
    name: Optional[str] = None
    birth_date: Optional[datetime.date] = None
    applicant_no: Optional[str] = None
    student_no: Optional[str] = None
    status: Optional[str] = None
    grade: Optional[int] = None
    class_room: Optional[int] = None
    subjects: Optional[List[str]] = None # 교과목 리스트 업데이트용


class StudentSubjectResponse(BaseModel):
    subject_name: str

    class Config:
        from_attributes = True

# 학생 기본 응답
class StudentResponse(BaseModel):
    student_id: int
    applicant_no: Optional[str] = None
    student_no: Optional[str] = None
    name: str
    birth_date: datetime.date
    status: str
    grade: Optional[int] = None
    class_room: Optional[int] = None
    subjects: List[StudentSubjectResponse] = []
    created_at: datetime.datetime
    updated_at: Optional[datetime.datetime] = None

    class Config:
        from_attributes = True

# 학생 리스트 및 페이징 응답
class StudentListResponse(BaseModel):
    items: List[StudentResponse]
    total: int

# 상담 등록 요청
class ConsultationCreate(BaseModel):
    student_id: int
    category: str  # ADMISSION, HOMEROOM, SUBJECT, STAFF
    summary: str
    content: str
    security_level: Optional[int] = 3  # 1: 최고민감, 2: 내부공유, 3: 일반노출
    tags: Optional[str] = None  # 콤마로 구분된 태그들
    consulted_at: datetime.datetime

# 상담 응답 스키마
class ConsultationResponse(BaseModel):
    log_id: int
    student_id: int
    teacher_id: int
    teacher_name: str  # 작성 교사 성명 (조인 결과)
    category: str
    summary: str
    content: str
    record_ready_text: Optional[str] = None
    security_level: int
    tags: Optional[str] = None
    consulted_at: datetime.datetime
    created_at: datetime.datetime

    class Config:
        from_attributes = True

# 타임라인 프로필 미니 통계 데이터 모형 (화면 연동용)
class StudentTimelineProfile(BaseModel):
    student_id: int
    name: str
    applicant_no: Optional[str] = None
    student_no: Optional[str] = None
    status: str
    grade: Optional[int] = None
    class_room: Optional[int] = None
    attendance_rate: float  # 출결 변동 등을 가정한 미니 도넛용 Mock 값
    emotion_sparkline: List[int]  # 정서 진단 추이를 가정한 스파크라인용 Mock 리스트
    tags: List[str]  # 누적 해시태그 목록

# 타임라인 통합 응답
class TimelineResponse(BaseModel):
    student_profile: StudentTimelineProfile
    timeline_logs: List[ConsultationResponse]
