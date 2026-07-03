# 기술 요구사항 정의서 (Technical Requirement Document)

## 1. 시스템 아키텍처 및 프레임워크 (Architecture & Frameworks)

본 시스템은 고성능, 실시간성, 반응형 UI/UX 및 명확한 역할 기반 인가를 보장하기 위해 **프론트엔드와 백엔드가 완전히 분리된 SPA(Single Page Application) 아키텍처**로 설계되었습니다.

```
[클라이언트: React/Vue SPA]
         │ (Axios / JWT / HTTPS)
         ▼
┌───────────────────────────────────────────┐
│     1. Nginx 역방향 프록시 (SSL/TLS 1.3)    │
└────────────────────┬──────────────────────┘
                     ▼
┌───────────────────────────────────────────┐
│     2. 백엔드 API 서버 (FastAPI + Uvicorn)   │
│  ┌─────────────────────────────────────┐  │
│  │ - Pydantic (Request/Response 검증)  │  │
│  │ - SQLAlchemy/SQLModel ORM           │  │
│  │ - RBAC 인가 Dependency Injection    │  │
│  │ - Access Log Audit Interceptor      │  │
│  └───────────────────┬─────────────────┘  │
└──────────────────────┼────────────────────┘
                       ▼
┌───────────────────────────────────────────┐
│     3. 데이터베이스 (PostgreSQL/MySQL)     │
│  ┌─────────────────────────────────────┐  │
│  │ - 평문 저장 (암호화 제외)           │  │
│  │ - 외래키 제약조건 & 인덱싱           │  │
│  └─────────────────────────────────────┘  │
└───────────────────────────────────────────┘
```

### 1.1 프론트엔드 기술 스택
- **Core Framework**: React (Vite 빌드 도구 사용)
- **Styling**: Tailwind CSS
- **State Management & HTTP Client**: Axios (인터셉터를 통한 JWT 토큰 관리 및 공통 에러 처리)
- **Visualization**: Recharts (대시보드 히트맵, 막대 차트, 깔때기 차트 및 타임라인 내 스파크라인 그래프 구현)
- **Editor**: Editor.js 또는 Slate.js (에디터 내 서식 지원)

### 1.2 백엔드 기술 스택
- **Language & Framework**: Python 3.10+ / FastAPI
- **ASGI Server**: Uvicorn
- **ORM & DB Library**: SQLAlchemy 또는 SQLModel (비동기 드라이버 사용 권장)
- **Database**: PostgreSQL 14+ (또는 MySQL 8.0+)
- **Authentication**: PyJWT (HS256 알고리즘 기반 JWT 토큰 생성 및 검증)

---

## 2. 데이터베이스 스키마 설계 (Database Schema)

`erd.md`의 구조를 바탕으로 구현된 물리 데이터베이스 스키마 명세입니다.

```mermaid
erDiagram
    STUDENTS {
        INT student_id PK
        VARCHAR applicant_no UNIQUE
        VARCHAR student_no UNIQUE
        VARCHAR name
        DATE birth_date
        VARCHAR status
        INT grade
        INT class_room
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    TEACHERS {
        INT teacher_id PK
        VARCHAR login_id UNIQUE
        VARCHAR password_hash
        VARCHAR name
        VARCHAR role
        INT assigned_grade
        INT assigned_class
        VARCHAR subject_name
        BOOLEAN is_active
    }
    CONSULTATION_LOGS {
        INT log_id PK
        INT student_id FK
        INT teacher_id FK
        VARCHAR category
        VARCHAR summary
        TEXT content
        TEXT record_ready_text
        INT security_level
        VARCHAR tags
        DATETIME consulted_at
        TIMESTAMP created_at
    }
    ADMISSION_FUNNEL {
        INT funnel_id PK
        INT student_id FK
        VARCHAR current_stage
        VARCHAR drop_reason
        INT score
        TIMESTAMP updated_at
    }
    SYSTEM_ACCESS_LOGS {
        INT access_id PK
        INT teacher_id FK
        INT student_id FK
        VARCHAR action_type
        TIMESTAMP accessed_at
    }
    STUDENTS ||--o{ CONSULTATION_LOGS : "has"
    STUDENTS ||--o| ADMISSION_FUNNEL : "tracks"
    STUDENTS ||--o{ SYSTEM_ACCESS_LOGS : "is accessed in"
    TEACHERS ||--o{ CONSULTATION_LOGS : "writes"
    TEACHERS ||--o{ SYSTEM_ACCESS_LOGS : "accesses"
```

### 2.1 테이블 상세 및 데이터 제약조건

#### 2.1.1 `Students` (학생 마스터)
- `student_id` (INT, PK, AUTO_INCREMENT)
- `applicant_no` (VARCHAR(20), UNIQUE, NULLABLE): 입학 전 지원자 식별용.
- `student_no` (VARCHAR(20), UNIQUE, NULLABLE): 합격 후 학적 등록 시 발급되는 학번.
- `status` (VARCHAR(20), NOT NULL): `APPLIED`(입학상담), `PASSED`(합격), `ENROLLED`(재학), `DROPPED`(휴학/퇴학) 중 하나의 상태값을 가짐.
- `grade`, `class_room` (INT, NULLABLE): 학적 등록 전에는 NULL.

#### 2.1.2 `Teachers` (교사 마스터)
- `teacher_id` (INT, PK, AUTO_INCREMENT)
- `login_id` (VARCHAR(30), UNIQUE, NOT NULL)
- `role` (VARCHAR(20), NOT NULL): `ADMIN`, `ADMISSION`, `HOMEROOM`, `SUBJECT`, `STAFF` 중 하나.

#### 2.1.3 `Consultation_Logs` (상담 이력)
- `log_id` (INT, PK, AUTO_INCREMENT)
- `student_id` (INT, FK -> `Students.student_id`, ON DELETE CASCADE)
- `teacher_id` (INT, FK -> `Teachers.teacher_id`, ON DELETE RESTRICT)
- `content` (TEXT, NOT NULL): 상담 상세 내용. **평문(Plain Text)으로 DB에 직접 저장**됩니다. (※ 암호화 제외)
- `record_ready_text` (TEXT, NULLABLE): 생활기록부 제출용 교사 수동 정제/수정 텍스트가 기입되는 공간입니다.
- `security_level` (INT, DEFAULT 3): 1(최고민감), 2(내부공유), 3(일반노출).
- `tags` (VARCHAR(255), NULLABLE): `#학업,#우울` 등 콤마로 분리된 문자열 형태.

#### 2.1.4 `System_Access_Logs` (감사 로그)
- `access_id` (INT, PK, AUTO_INCREMENT)
- `action_type` (VARCHAR(20), NOT NULL): `READ` (조회), `WRITE` (등록/수정), `EXPORT` (내보내기).

---

## 3. 핵심 REST API 명세 (RESTful API Specification)

모든 API 요청 헤더에는 `Authorization: Bearer <JWT_TOKEN>`이 포함되어야 합니다.

### 3.1 학생 조회 및 등록 API
- **학생 다각적 검색**: `GET /api/students`
  - **Query Parameters**: `query` (자연어/이름 검색), `grade`, `class_room`, `status`, `page`, `limit`
  - **Response (200 OK)**:
    ```json
    {
      "items": [
        {
          "student_id": 1,
          "name": "홍길동",
          "student_no": "20260001",
          "grade": 2,
          "class_room": 3,
          "status": "ENROLLED",
          "last_consulted_at": "2026-06-30T15:00:00Z"
        }
      ],
      "total": 120
    }
    ```
- **신규 입학 지원자 등록**: `POST /api/students`
  - **Request Body**: `name`, `birth_date` (`YYYY-MM-DD`), `applicant_no`, `initial_memo`
- **학적 상태 변경**: `PATCH /api/students/{student_id}/status`
  - **Request Body**: `status`, `student_no`, `grade`, `class_room`

### 3.2 상담 이력 및 타임라인 API
- **학생 맞춤형 타임라인 조회**: `GET /api/students/{student_id}/timeline`
  - **Response (200 OK)**:
    ```json
    {
      "student_profile": {
        "student_id": 1,
        "name": "홍길동",
        "status": "ENROLLED",
        "attendance_rate": 98.2,
        "emotion_sparkline": [3, 4, 2, 5, 4, 5],
        "tags": ["#진로고민", "#학업성실"]
      },
      "timeline_logs": [
        {
          "log_id": 105,
          "category": "HOMEROOM",
          "summary": "진로 방향성 결정 상담",
          "content": "학생이 컴퓨터 공학으로 진로를 결정하였으며...",
          "security_level": 3,
          "tags": "#진로,#학업",
          "teacher_name": "김담임",
          "consulted_at": "2026-07-01T10:00:00Z"
        }
      ]
    }
    ```
- **상담 작성**: `POST /api/consultations`
  - **Request Body**: `student_id`, `category`, `summary`, `content`, `security_level`, `tags` (쉼표 구분 문자열), `consulted_at`
- **생기부 제출용 요약 취합**: `GET /api/consultations/export`
  - **Query Parameters**: `student_id`, `semester` (예: "2026-1")
  - **Response (200 OK)**:
    ```json
    {
      "logs_to_review": [
        { "log_id": 105, "summary": "진로 방향성 결정 상담", "tags": "#진로,#학업" }
      ],
      "default_merged_text": "수업 태도가 양호하며 진로 계획에 있어 적극적임."
    }
    ```

---

## 4. 권한 제어 (RBAC) 및 보안 상세 설계 (Security & Authorization)

### 4.1 FastAPI 기반의 RBAC 인가 모델
백엔드 서버는 JWT 토큰 내 교사 정보(`teacher_id`, `role`)를 기반으로 API 라우트별 권한을 제어합니다. FastAPI의 `Depends` 공통 모듈을 사용하여 구현합니다.

```python
# python: 권한 제어 데코레이터 예시
def require_roles(allowed_roles: List[str]):
    def dependency(current_user: Teacher = Depends(get_current_active_teacher)):
        if current_user.role not in allowed_roles:
            raise HTTPException(status_code=403, detail="요청 권한이 없습니다.")
        return current_user
    return Depends(dependency)

# 적용 예시
@app.patch("/api/students/{student_id}/status")
def change_status(student_id: int, db = Depends(get_db), current_user = require_roles(["ADMIN", "STAFF"])):
    # 학적 상태 변경 로직 실행
    ...
```

### 4.2 민감 정보 마스킹 (Field Masking on API level)
데이터베이스에는 상담 내용(`content`)이 평문으로 저장되나, API 호출 시 백엔드 비즈니스 로직단에서 로그인 사용자 권한을 비교하여 마스킹을 수행합니다.

- **마스킹 규칙**:
  - `security_level == 1`인 상담 데이터 조회 시:
    - 로그인한 교사가 **해당 로그의 작성자(`teacher_id`)**이거나 **해당 학생의 담임 교사(학급 일치)**, 또는 **`ADMIN` 역할**이 아닌 경우, 응답 JSON 객체의 `content` 값을 `*** (보안 처리된 민감 정보입니다.)`로 강제 치환하여 전송합니다.

### 4.3 감사 추적 로그 (Auditing Interceptor)
개인정보 열람 행위를 강제 로깅하기 위해, 백엔드 프레임워크의 미들웨어(Middleware) 또는 API Endpoint Dependency 단에서 로그를 데이터베이스에 적재합니다.

- **대상 행위**:
  - `GET /api/students/{student_id}/timeline` ➔ `action_type = 'READ'`
  - `POST /api/consultations` ➔ `action_type = 'WRITE'`
  - `GET /api/consultations/export` ➔ `action_type = 'EXPORT'`
- **동작 흐름**:
  1. 클라이언트의 HTTP 요청 접수 및 인증 완료.
  2. 라우터 비즈니스 로직 정상 수행 후 응답 코드 생성.
  3. `BackgroundTasks`를 이용하여 비동기 방식으로 `System_Access_Logs` 테이블에 교사 ID, 대상 학생 ID, 액션 유형, 접근 시간을 영구 기록.
  4. 로그 삽입 중 예외가 발생하더라도 사용자 응답(Response)은 정상적으로 전달되도록 에러 트랩핑 구현.

---

## 5. 프론트엔드 임시저장(Auto-save) 메커니즘

작성 중 브라우저 비정상 종료 시 작성 내용 손실을 예방하기 위해 로컬스토리지를 이용한 이중 보관 장치를 구축합니다.

1. **로컬스토리지 저장 키 구조**:
   - `counselling_draft_student_{student_id}`
2. **저장 트리거**:
   - 사용자가 상담 에디터 화면에 진입한 후, 입력값 변동이 감지되면 30초 단위의 타이머(`setInterval`)를 실행하여 현재 입력된 `summary`, `content`, `tags`, `security_level` 값을 로컬스토리지에 JSON 직렬화하여 임시 저장합니다.
3. **복구 흐름**:
   - 상세 상담 등록 화면 진입 시 해당 `student_id`에 대응되는 로컬스토리지 키가 있는지 검증합니다.
   - 키가 존재하는 경우 "작성 중이던 상담 임시 저장본이 존재합니다. 복구하시겠습니까?" 팝업 모달을 띄웁니다.
   - [확인] 선택 시 폼 데이터를 로컬스토리지 데이터로 교체합니다.
   - [취소] 선택 시 해당 임시 저장 키를 파기합니다.
4. **소멸 조건**:
   - 사용자가 [저장] 버튼을 클릭하여 백엔드 API에 정상 등록 완료(HTTP 200/201) 시, 로컬스토리지 내 해당 키를 완전히 삭제(`removeItem`)합니다.
