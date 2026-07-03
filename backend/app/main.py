from fastapi import FastAPI, Depends, HTTPException, status, BackgroundTasks, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
import csv
import io
import codecs
from sqlalchemy.orm import Session
from sqlalchemy import text, func
from typing import List, Optional
import datetime
from .database import get_db, engine
from . import models, schemas, auth, crud

app = FastAPI(title="통합 학교 상담 관리 시스템 API", version="1.0.0")

# CORS 설정
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"message": "통합 학교 상담 관리 시스템 API가 정상 구동 중입니다."}

@app.get("/api/health")
def health_check(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))
        return {
            "status": "healthy",
            "database": "connected",
            "message": "백엔드 및 데이터베이스가 정상적으로 연결되었습니다."
        }
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"데이터베이스 연결 실패: {str(e)}"
        )

# 로그인 API
@app.post("/api/auth/login", response_model=schemas.Token)
def login(request: schemas.LoginRequest, db: Session = Depends(get_db)):
    teacher = db.query(models.Teacher).filter(models.Teacher.login_id == request.login_id).first()
    if not teacher or not auth.verify_password(request.password, teacher.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="아이디 또는 비밀번호가 잘못되었습니다."
        )
    if not teacher.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="비활성화된 계정입니다. 관리자에게 문의하세요."
        )
    
    access_token = auth.create_access_token(
        data={
            "sub": teacher.login_id,
            "role": teacher.role,
            "teacher_id": teacher.teacher_id
        }
    )
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "role": teacher.role,
        "name": teacher.name
    }

@app.get("/api/auth/me", response_model=schemas.TeacherResponse)
def get_me(current_user: models.Teacher = Depends(auth.get_current_user)):
    return current_user


# ----------------- 교사 관리 API (ADMIN 전용) -----------------

# 교사 목록 조회
@app.get("/api/teachers", response_model=List[schemas.TeacherResponse])
def list_teachers(
    db: Session = Depends(get_db),
    current_user: models.Teacher = Depends(auth.RoleChecker(["ADMIN"]))
):
    return db.query(models.Teacher).order_by(models.Teacher.teacher_id).all()

# 교사 등록
@app.post("/api/teachers", response_model=schemas.TeacherResponse, status_code=201)
def create_teacher(
    teacher_in: schemas.TeacherCreate,
    db: Session = Depends(get_db),
    current_user: models.Teacher = Depends(auth.RoleChecker(["ADMIN"]))
):
    # 중복 login_id 검사
    existing = db.query(models.Teacher).filter(models.Teacher.login_id == teacher_in.login_id).first()
    if existing:
        raise HTTPException(status_code=409, detail=f"이미 존재하는 로그인 ID입니다: {teacher_in.login_id}")

    import bcrypt
    pwd_bytes = teacher_in.password.encode('utf-8')
    hashed = bcrypt.hashpw(pwd_bytes, bcrypt.gensalt()).decode('utf-8')

    db_teacher = models.Teacher(
        login_id=teacher_in.login_id,
        password_hash=hashed,
        name=teacher_in.name,
        role=teacher_in.role,
        assigned_grade=teacher_in.assigned_grade,
        assigned_class=teacher_in.assigned_class,
        subject_name=teacher_in.subject_name,
        is_active=True
    )
    db.add(db_teacher)
    db.commit()
    db.refresh(db_teacher)
    return db_teacher

# 교사 정보 수정
@app.patch("/api/teachers/{teacher_id}", response_model=schemas.TeacherResponse)
def update_teacher(
    teacher_id: int,
    teacher_in: schemas.TeacherUpdate,
    db: Session = Depends(get_db),
    current_user: models.Teacher = Depends(auth.RoleChecker(["ADMIN"]))
):
    db_teacher = db.query(models.Teacher).filter(models.Teacher.teacher_id == teacher_id).first()
    if not db_teacher:
        raise HTTPException(status_code=404, detail="교사를 찾을 수 없습니다.")

    update_data = teacher_in.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_teacher, key, value)

    db.commit()
    db.refresh(db_teacher)
    return db_teacher

# 교사 비밀번호 변경
@app.patch("/api/teachers/{teacher_id}/password")
def change_teacher_password(
    teacher_id: int,
    pw_in: schemas.PasswordChange,
    db: Session = Depends(get_db),
    current_user: models.Teacher = Depends(auth.RoleChecker(["ADMIN"]))
):
    db_teacher = db.query(models.Teacher).filter(models.Teacher.teacher_id == teacher_id).first()
    if not db_teacher:
        raise HTTPException(status_code=404, detail="교사를 찾을 수 없습니다.")

    import bcrypt
    pwd_bytes = pw_in.new_password.encode('utf-8')
    db_teacher.password_hash = bcrypt.hashpw(pwd_bytes, bcrypt.gensalt()).decode('utf-8')

    db.commit()
    return {"message": f"{db_teacher.name} 교사의 비밀번호가 변경되었습니다."}

# 교사 삭제
@app.delete("/api/teachers/{teacher_id}")
def delete_teacher(
    teacher_id: int,
    db: Session = Depends(get_db),
    current_user: models.Teacher = Depends(auth.RoleChecker(["ADMIN"]))
):
    if teacher_id == current_user.teacher_id:
        raise HTTPException(status_code=400, detail="자기 자신은 삭제할 수 없습니다.")

    db_teacher = db.query(models.Teacher).filter(models.Teacher.teacher_id == teacher_id).first()
    if not db_teacher:
        raise HTTPException(status_code=404, detail="교사를 찾을 수 없습니다.")

    # 상담 기록이 있는 교사는 비활성화 처리
    has_logs = db.query(models.ConsultationLog).filter(
        models.ConsultationLog.teacher_id == teacher_id
    ).first()
    if has_logs:
        db_teacher.is_active = False
        db.commit()
        return {"message": f"{db_teacher.name} 교사는 상담 기록이 있어 비활성화 처리되었습니다.", "deactivated": True}

    db.delete(db_teacher)
    db.commit()
    return {"message": f"{db_teacher.name} 교사가 삭제되었습니다.", "deactivated": False}

# -----------------------------------------------------------

# 학생 검색 및 목록 조회
@app.get("/api/students", response_model=schemas.StudentListResponse)
def read_students(
    query: Optional[str] = None,
    grade: Optional[int] = None,
    class_room: Optional[int] = None,
    status: Optional[str] = None,
    subject_name: Optional[str] = None,
    page: int = 1,
    limit: int = 50,  # 드롭다운 선택 등의 편의를 위해 페이지 리밋을 늘림
    db: Session = Depends(get_db),
    current_user: models.Teacher = Depends(auth.get_current_user)
):
    items, total = crud.get_students(db, query, grade, class_room, status, subject_name, page, limit)
    return {"items": items, "total": total}

# 모든 등록된 과목 목록 조회
@app.get("/api/subjects")
def read_subjects(db: Session = Depends(get_db)):
    # 모든 교사나 학생 매핑에서 과목 추출. 여기서는 학생 매핑 기준으로 가져옴
    subjects = db.query(models.StudentSubject.subject_name).distinct().all()
    # 또한 교사 테이블에서도 추출 (매핑이 없을 수도 있으므로)
    teacher_subjects = db.query(models.Teacher.subject_name).filter(models.Teacher.subject_name.isnot(None)).distinct().all()
    
    unique_subjects = set()
    for s in subjects:
        unique_subjects.add(s[0])
    for ts in teacher_subjects:
        if ts[0]:
            # 쉼표로 분리
            parts = [p.strip() for p in ts[0].split(',')]
            for p in parts:
                if p: unique_subjects.add(p)
                
    return {"items": sorted(list(unique_subjects))}

# 신규 학생 등록
@app.post("/api/students", response_model=schemas.StudentResponse)
def create_student(
    student_in: schemas.StudentCreate,
    db: Session = Depends(get_db),
    current_user: models.Teacher = Depends(auth.RoleChecker(["ADMIN", "ADMISSION", "STAFF"]))
):
    return crud.create_student(db, student_in)

# 학생 학적 상태 변경
@app.patch("/api/students/{student_id}/status", response_model=schemas.StudentResponse)
def update_student_status(
    student_id: int,
    status_in: schemas.StudentUpdateStatus,
    db: Session = Depends(get_db),
    current_user: models.Teacher = Depends(auth.RoleChecker(["ADMIN", "STAFF"]))
):
    student = crud.update_student_status(db, student_id, status_in)
    if not student:
        raise HTTPException(status_code=404, detail="학생을 찾을 수 없습니다.")
    return student

# 학생 전체 정보 수정
@app.put("/api/students/{student_id}", response_model=schemas.StudentResponse)
def update_student(
    student_id: int,
    student_in: schemas.StudentUpdate,
    db: Session = Depends(get_db),
    current_user: models.Teacher = Depends(auth.RoleChecker(["ADMIN", "STAFF"]))
):
    student = crud.update_student(db, student_id, student_in)
    if not student:
        raise HTTPException(status_code=404, detail="학생을 찾을 수 없습니다.")
    return student

# 학생 삭제
@app.delete("/api/students/{student_id}")
def delete_student(
    student_id: int,
    db: Session = Depends(get_db),
    current_user: models.Teacher = Depends(auth.RoleChecker(["ADMIN", "STAFF"]))
):
    success = crud.delete_student(db, student_id)
    if not success:
        raise HTTPException(status_code=404, detail="학생을 찾을 수 없습니다.")
    return {"message": "학생이 삭제되었습니다."}

# CSV 템플릿 다운로드
@app.get("/api/students/template/csv")
def download_student_csv_template():
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["이름", "생년월일(YYYY-MM-DD)", "지원번호", "학번", "상태(APPLIED/ENROLLED/PASSED/DROPPED)", "학년", "반", "교과"])
    
    # 예시 데이터
    writer.writerow(["홍길동", "2010-01-01", "A2026-999", "20260999", "ENROLLED", "1", "1", "수학,정보(컴퓨터)"])
    
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=student_template.csv"}
    )

# CSV 업로드 (Upsert)
@app.post("/api/students/upload/csv")
def upload_students_csv(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: models.Teacher = Depends(auth.RoleChecker(["ADMIN", "STAFF"]))
):
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="CSV 파일만 업로드 가능합니다.")
    
    try:
        csvReader = csv.DictReader(codecs.iterdecode(file.file, 'utf-8-sig'))
    except Exception as e:
        raise HTTPException(status_code=400, detail="CSV 파싱 중 오류가 발생했습니다.")
        
    success_count = 0
    errors = []
    
    import datetime
    
    for row_idx, row in enumerate(csvReader, start=2):
        try:
            name = row.get("이름", "").strip()
            birth_date_str = row.get("생년월일(YYYY-MM-DD)", "").strip()
            applicant_no = row.get("지원번호", "").strip() or None
            student_no = row.get("학번", "").strip() or None
            status = row.get("상태(APPLIED/ENROLLED/PASSED/DROPPED)", "").strip().upper() or "APPLIED"
            grade_str = row.get("학년", "").strip()
            class_str = row.get("반", "").strip()
            subjects_str = row.get("교과", "").strip()
            
            if not name or not birth_date_str:
                errors.append(f"{row_idx}행: 이름과 생년월일은 필수입니다.")
                continue
                
            try:
                birth_date = datetime.datetime.strptime(birth_date_str, "%Y-%m-%d").date()
            except ValueError:
                errors.append(f"{row_idx}행: 생년월일 형식이 잘못되었습니다.")
                continue
                
            grade = int(grade_str) if grade_str.isdigit() else None
            class_room = int(class_str) if class_str.isdigit() else None
            subjects = [s.strip() for s in subjects_str.split(",")] if subjects_str else []
            
            # Upsert Logic
            existing_student = None
            if student_no:
                existing_student = db.query(models.Student).filter(models.Student.student_no == student_no).first()
            if not existing_student and applicant_no:
                existing_student = db.query(models.Student).filter(models.Student.applicant_no == applicant_no).first()
                
            if existing_student:
                update_data = schemas.StudentUpdate(
                    name=name,
                    birth_date=birth_date,
                    applicant_no=applicant_no,
                    student_no=student_no,
                    status=status,
                    grade=grade,
                    class_room=class_room,
                    subjects=subjects
                )
                crud.update_student(db, existing_student.student_id, update_data)
            else:
                create_data = schemas.StudentCreate(
                    name=name,
                    birth_date=birth_date,
                    applicant_no=applicant_no
                )
                new_std = crud.create_student(db, create_data)
                
                update_data = schemas.StudentUpdate(
                    student_no=student_no,
                    status=status,
                    grade=grade,
                    class_room=class_room,
                    subjects=subjects
                )
                crud.update_student(db, new_std.student_id, update_data)
                
            success_count += 1
        except Exception as e:
            errors.append(f"{row_idx}행 처리 중 오류: {str(e)}")
            
    return {"message": "업로드 완료", "success_count": success_count, "errors": errors}

# 상담 기록 작성
@app.post("/api/consultations", response_model=schemas.ConsultationResponse)
def create_consultation(
    log_in: schemas.ConsultationCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: models.Teacher = Depends(auth.get_current_user)
):
    student = db.query(models.Student).filter(models.Student.student_id == log_in.student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="대상 학생을 찾을 수 없습니다.")

    db_log = crud.create_consultation_log(db, current_user.teacher_id, log_in)
    
    background_tasks.add_task(
        crud.log_system_access,
        db=db,
        teacher_id=current_user.teacher_id,
        student_id=log_in.student_id,
        action_type="WRITE"
    )

    return {
        "log_id": db_log.log_id,
        "student_id": db_log.student_id,
        "teacher_id": db_log.teacher_id,
        "teacher_name": current_user.name,
        "category": db_log.category,
        "summary": db_log.summary,
        "content": db_log.content,
        "record_ready_text": db_log.record_ready_text,
        "security_level": db_log.security_level,
        "tags": db_log.tags,
        "consulted_at": db_log.consulted_at,
        "created_at": db_log.created_at
    }

# 학생 타임라인 조회
@app.get("/api/students/{student_id}/timeline", response_model=schemas.TimelineResponse)
def read_student_timeline(
    student_id: int,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: models.Teacher = Depends(auth.get_current_user)
):
    student = db.query(models.Student).filter(models.Student.student_id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="학생을 찾을 수 없습니다.")

    if current_user.role == "ADMISSION" and student.status not in ["APPLIED", "PASSED"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="입학 상담원은 재학생의 상세 이력 타임라인을 열람할 권한이 없습니다."
        )
    if current_user.role == "HOMEROOM":
        if (current_user.assigned_grade != student.grade) or (current_user.assigned_class != student.class_room):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"담임 교사는 본인 담당 학급({current_user.assigned_grade}학년 {current_user.assigned_class}반) 외 학생을 조회할 수 없습니다."
            )

    logs = crud.get_student_timeline_logs(db, student_id)
    
    processed_logs = []
    accumulated_tags = set()

    for log in logs:
        if log.tags:
            for t in log.tags.split(","):
                if t:
                    accumulated_tags.add(t.strip())

        is_masked = False
        if log.security_level == 1:
            is_author = (log.teacher_id == current_user.teacher_id)
            is_admin = (current_user.role == "ADMIN")
            is_homeroom_teacher = (
                current_user.role == "HOMEROOM" and
                current_user.assigned_grade == student.grade and
                current_user.assigned_class == student.class_room
            )
            if not (is_author or is_admin or is_homeroom_teacher):
                is_masked = True

        if current_user.role == "SUBJECT" and log.teacher_id != current_user.teacher_id:
            is_masked = True

        content_value = log.content
        if is_masked:
            content_value = "*** (보안 처리된 민감 정보입니다. 본문 열람 권한이 없습니다.)"

        teacher_name = log.teacher.name if log.teacher else "알 수 없음"

        processed_logs.append({
            "log_id": log.log_id,
            "student_id": log.student_id,
            "teacher_id": log.teacher_id,
            "teacher_name": teacher_name,
            "category": log.category,
            "summary": log.summary,
            "content": content_value,
            "record_ready_text": log.record_ready_text,
            "security_level": log.security_level,
            "tags": log.tags,
            "consulted_at": log.consulted_at,
            "created_at": log.created_at
        })

    sparkline_data = [3, 4, 2, 5, 4, 5]
    attendance_rate = 98.5 if student.status == "ENROLLED" else 0.0

    student_profile = {
        "student_id": student.student_id,
        "name": student.name,
        "applicant_no": student.applicant_no,
        "student_no": student.student_no,
        "status": student.status,
        "grade": student.grade,
        "class_room": student.class_room,
        "attendance_rate": attendance_rate,
        "emotion_sparkline": sparkline_data,
        "tags": list(accumulated_tags)
    }

    background_tasks.add_task(
        crud.log_system_access,
        db=db,
        teacher_id=current_user.teacher_id,
        student_id=student_id,
        action_type="READ"
    )

    return {
        "student_profile": student_profile,
        "timeline_logs": processed_logs
    }

# ----------------- Phase 6 대시보드 및 지표 API -----------------

# 1. 대시보드 기본 핵심 수치 요약
@app.get("/api/dashboard/metrics")
def read_dashboard_metrics(
    db: Session = Depends(get_db),
    current_user: models.Teacher = Depends(auth.RoleChecker(["ADMIN"]))
):
    # 금월 총 상담 건수 계산
    now = datetime.datetime.now()
    start_of_month = datetime.datetime(now.year, now.month, 1)
    monthly_logs_count = db.query(models.ConsultationLog)\
        .filter(models.ConsultationLog.consulted_at >= start_of_month)\
        .count()

    # 4주 미상담 위기 학생 수 계산 (학적이 ENROLLED인 학생 중 최근 30일 이내 상담이 0건인 학생)
    thirty_days_ago = now - datetime.timedelta(days=30)
    
    # 30일 이내에 상담이 있는 학생 ID 서브쿼리
    subquery = db.query(models.ConsultationLog.student_id)\
        .filter(models.ConsultationLog.consulted_at >= thirty_days_ago)\
        .subquery()
        
    no_recent_counseling_count = db.query(models.Student)\
        .filter(models.Student.status == "ENROLLED")\
        .filter(models.Student.student_id.not_in(subquery))\
        .count()

    return {
        "monthly_logs_count": monthly_logs_count,
        "risk_students_count": no_recent_counseling_count
    }

# 2. 입학 파이프라인 트래킹 데이터
@app.get("/api/dashboard/funnel")
def read_dashboard_funnel(
    db: Session = Depends(get_db),
    current_user: models.Teacher = Depends(auth.RoleChecker(["ADMIN", "ADMISSION"]))
):
    # 단계 목록 정의
    stages = ["LEAD", "CONSULTED", "INTERVIEW", "ACCEPTED", "REGISTERED"]
    
    # 각 단계별 학생 수 카운트
    funnel_data = []
    for stage in stages:
        count = db.query(models.AdmissionFunnel)\
            .filter(models.AdmissionFunnel.current_stage == stage)\
            .count()
        funnel_data.append({"stage": stage, "value": count})

    # 이탈 사유 빈도수 집계
    drop_reasons_query = db.query(
        models.AdmissionFunnel.drop_reason,
        func.count(models.AdmissionFunnel.funnel_id).label("count")
    ).filter(models.AdmissionFunnel.current_stage == "CANCELED")\
     .group_by(models.AdmissionFunnel.drop_reason)\
     .all()

    drop_reasons = [{"reason": row[0] or "사유 미작성", "count": row[1]} for row in drop_reasons_query]

    return {
        "funnel": funnel_data,
        "drop_reasons": drop_reasons
    }

# 3. 교사 워크로드 통계 데이터
@app.get("/api/dashboard/workload")
def read_dashboard_workload(
    db: Session = Depends(get_db),
    current_user: models.Teacher = Depends(auth.RoleChecker(["ADMIN"]))
):
    # 교사별 상담 진행 횟수 계산
    workload_query = db.query(
        models.Teacher.name,
        func.count(models.ConsultationLog.log_id).label("count")
    ).join(models.ConsultationLog, models.Teacher.teacher_id == models.ConsultationLog.teacher_id)\
     .group_by(models.Teacher.name)\
     .all()

    workload = [{"name": row[0], "count": row[1]} for row in workload_query]
    return workload

# 4. 4주(30일) 미상담 학급 경고 학생 리스트
@app.get("/api/dashboard/alerts")
def read_dashboard_alerts(
    db: Session = Depends(get_db),
    current_user: models.Teacher = Depends(auth.RoleChecker(["ADMIN"]))
):
    now = datetime.datetime.now()
    thirty_days_ago = now - datetime.timedelta(days=30)

    # 30일 이내에 상담 기록이 있는 학생 ID 추출
    subquery = db.query(models.ConsultationLog.student_id)\
        .filter(models.ConsultationLog.consulted_at >= thirty_days_ago)\
        .subquery()

    # 30일 이내에 상담 기록이 없는 재학생 리스트 조회
    alert_students = db.query(models.Student)\
        .filter(models.Student.status == "ENROLLED")\
        .filter(models.Student.student_id.not_in(subquery))\
        .all()

    response_list = []
    for std in alert_students:
        # 마지막 상담일자 조회
        last_log = db.query(models.ConsultationLog)\
            .filter(models.ConsultationLog.student_id == std.student_id)\
            .order_by(models.ConsultationLog.consulted_at.desc())\
            .first()
        
        last_date = last_log.consulted_at.strftime("%Y-%m-%d") if last_log else "상담 이력 없음"
        
        response_list.append({
            "student_id": std.student_id,
            "name": std.name,
            "grade": std.grade,
            "class_room": std.class_room,
            "last_consulted_at": last_date
        })

    return response_list

# ----- Extra Dashboard Endpoints (match Swagger spec) -----

@app.get("/api/dashboard/consultations-count")
def get_consultations_count(
    db: Session = Depends(get_db),
    current_user: models.Teacher = Depends(auth.RoleChecker(["ADMIN"]))
):
    """Return total consultation count for current month.
    Response: {"month": "YYYY-MM", "total": int}
    """
    now = datetime.datetime.now()
    start_of_month = datetime.datetime(now.year, now.month, 1)
    total = (
        db.query(models.ConsultationLog)
        .filter(models.ConsultationLog.consulted_at >= start_of_month)
        .count()
    )
    return {"month": now.strftime("%Y-%m"), "total": total}

@app.get("/api/dashboard/no-consultations-4w")
def get_no_consultations_4w(
    db: Session = Depends(get_db),
    current_user: models.Teacher = Depends(auth.RoleChecker(["ADMIN"]))
):
    """Count ENROLLED students without a consultation in the past 30 days.
    Response: {"count": int}
    """
    now = datetime.datetime.now()
    thirty_days_ago = now - datetime.timedelta(days=30)
    recent_sub = (
        db.query(models.ConsultationLog.student_id)
        .filter(models.ConsultationLog.consulted_at >= thirty_days_ago)
        .subquery()
    )
    count = (
        db.query(models.Student)
        .filter(models.Student.status == "ENROLLED")
        .filter(models.Student.student_id.not_in(recent_sub))
        .count()
    )
    return {"count": count}

@app.get("/api/dashboard/admission-funnel")
def get_admission_funnel(
    db: Session = Depends(get_db),
    current_user: models.Teacher = Depends(auth.RoleChecker(["ADMIN", "ADMISSION"]))
):
    """Return mapping of funnel stage to student count.
    Response example: {"LEAD": 10, "CONSULTED": 5, ...}
    """
    stages = ["LEAD", "CONSULTED", "INTERVIEW", "ACCEPTED", "REGISTERED"]
    funnel = {}
    for stage in stages:
        cnt = (
            db.query(models.AdmissionFunnel)
            .filter(models.AdmissionFunnel.current_stage == stage)
            .count()
        )
        funnel[stage] = cnt
    return funnel

@app.get("/api/dashboard/teacher-workload")
def get_teacher_workload(
    db: Session = Depends(get_db),
    current_user: models.Teacher = Depends(auth.RoleChecker(["ADMIN"]))
):
    """Return list of teachers with consultation counts.
    Response: [{"teacher_id": int, "consultations": int}, ...]
    """
    workload = (
        db.query(models.Teacher.teacher_id, func.count(models.ConsultationLog.log_id).label("cnt"))
        .join(models.ConsultationLog, models.Teacher.teacher_id == models.ConsultationLog.teacher_id)
        .group_by(models.Teacher.teacher_id)
        .all()
    )
    return [{"teacher_id": row[0], "consultations": row[1]} for row in workload]

# ----------------------------------------------------------
