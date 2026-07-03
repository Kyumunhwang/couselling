# 통합 학교 상담 관리 시스템 ERD 및 데이터베이스 구조 명세서

본 문서는 통합 학교 상담 관리 시스템의 데이터베이스(RDBMS) 논리적 설계와 테이블 간의 관계(Entity-Relationship)를 정의합니다. Markdown 기반의 Mermaid 문법을 포함하고 있어, 지원되는 마크다운 뷰어에서 시각적인 ERD 다이어그램을 바로 확인할 수 있습니다.

---

## 1. ERD (Entity-Relationship Diagram)

```mermaid
erDiagram
    STUDENTS {
        INT student_id PK "학생 고유 식별자"
        VARCHAR applicant_no "입학 전 지원자 번호"
        VARCHAR student_no "정식 학번"
        VARCHAR name "성명"
        DATE birth_date "생년월일"
        VARCHAR status "학적 상태(APPLIED, PASSED, ENROLLED...)"
        INT grade "학년"
        INT class_room "반"
        TIMESTAMP created_at "최초 등록 일시"
        TIMESTAMP updated_at "최종 수정 일시"
    }

    TEACHERS {
        INT teacher_id PK "교사 고유 식별자"
        VARCHAR login_id "로그인 ID"
        VARCHAR password_hash "암호화된 비밀번호"
        VARCHAR name "성명"
        VARCHAR role "역할(ADMIN, ADMISSION, HOMEROOM...)"
        INT assigned_grade "담당 학년"
        INT assigned_class "담당 반"
        VARCHAR subject_name "담당 교과"
        BOOLEAN is_active "계정 활성화"
    }

    CONSULTATION_LOGS {
        INT log_id PK "상담 기록 고유 식별자"
        INT student_id FK "대상 학생 ID"
        INT teacher_id FK "작성자 ID"
        VARCHAR category "상담 구분"
        VARCHAR summary "상담 요약"
        TEXT content "상담 상세 내용"
        TEXT record_ready_text "생기부용 요약(AI 정제)"
        INT security_level "보안 등급(1~3)"
        VARCHAR tags "해시태그"
        DATETIME consulted_at "상담 일시"
        TIMESTAMP created_at "데이터 생성 일시"
    }

    ADMISSION_FUNNEL {
        INT funnel_id PK "파이프라인 ID"
        INT student_id FK "대상 학생 ID"
        VARCHAR current_stage "현재 단계(LEAD, INTERVIEW...)"
        VARCHAR drop_reason "중도 포기 사유"
        INT score "입학 평가 점수"
        TIMESTAMP updated_at "단계 변경 일시"
    }

    SYSTEM_ACCESS_LOGS {
        INT access_id PK "로그 고유 식별자"
        INT teacher_id FK "접근 교사 ID"
        INT student_id FK "조회 학생 ID"
        VARCHAR action_type "액션(READ, WRITE...)"
        TIMESTAMP accessed_at "접근 일시"
    }

    %% Relationships
    STUDENTS ||--o{ CONSULTATION_LOGS : "has"
    STUDENTS ||--o| ADMISSION_FUNNEL : "tracks"
    STUDENTS ||--o{ SYSTEM_ACCESS_LOGS : "is accessed in"
    
    TEACHERS ||--o{ CONSULTATION_LOGS : "writes"
    TEACHERS ||--o{ SYSTEM_ACCESS_LOGS : "accesses"
```

---

## 2. 테이블 상세 명세 (Table Specifications)

### 2.1 학생 마스터 (`Students`)
*   **Primary Key:** `student_id`
*   **Description:** 입학 전 지원자부터 정식 재학생까지 모든 학생의 기본 정보를 관리합니다. 입학 전에는 `applicant_no`를 사용하며, 합격 후 정식 배정 시 `student_no`를 부여하여 데이터를 연속적으로 연결합니다.

### 2.2 교사 마스터 (`Teachers`)
*   **Primary Key:** `teacher_id`
*   **Description:** 시스템에 접속하는 교직원의 계정 및 권한 정보를 관리합니다. `role` 필드에 따라 접근 가능한 화면과 데이터의 범위가 제어됩니다.

### 2.3 상담 이력 (`Consultation_Logs`)
*   **Primary Key:** `log_id`
*   **Foreign Keys:** `student_id` (Students), `teacher_id` (Teachers)
*   **Description:** 입학, 담임, 교과, 행정 등 모든 유형의 상담 기록이 중앙 집중화되는 핵심 테이블입니다. `security_level`을 통해 민감 정보의 노출을 제어하며, `tags`를 활용해 빠르고 지능적인 검색을 지원합니다.

### 2.4 입학 파이프라인 관리 (`Admission_Funnel`)
*   **Primary Key:** `funnel_id`
*   **Foreign Keys:** `student_id` (Students)
*   **Description:** 신입생 유치 및 입학 전형의 단계별 전환율을 트래킹하기 위한 테이블입니다. 각 학생이 어느 단계에 머물러 있는지, 혹은 이탈했다면 그 사유(`drop_reason`)가 무엇인지 기록하여 운영자 대시보드에 활용됩니다.

### 2.5 시스템 접근 로그 (`System_Access_Logs`)
*   **Primary Key:** `access_id`
*   **Foreign Keys:** `teacher_id` (Teachers), `student_id` (Students)
*   **Description:** 개인정보 보호법 준수 및 보안 감사를 위해 시스템 내에서 발생하는 모든 조회(READ), 쓰기(WRITE), 출력(EXPORT) 행위를 추적하고 기록합니다.
