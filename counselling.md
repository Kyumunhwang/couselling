# 통합 학교 상담 관리 시스템 개발 요구사항 정의서 (System Requirements Specification)

본 문서는 입학 전 상담 단계부터 재학 중 생활 지도, 학업 관리, 행정 처리까지 학생의 전체 성장 이력을 단절 없이 기록하고 관리하기 위한 **'통합 학교 상담 관리 시스템'** 개발 사양서입니다. 개발팀은 본 요구사항을 기반으로 데이터베이스 설계 및 UI/UX 구현을 진행해 주시기 바랍니다.

---

## 1. 시스템 개요 (System Overview)

*   **시스템명:** 통합 학교 상담 관리 시스템 (Integrated School Counseling Management System)
*   **개발 목적:** 
    *   입학 상담 데이터의 유실 없는 재학 데이터 연계
    *   역할 기반 권한 제어(RBAC)를 통한 학생 민감 개인정보 보호
    *   지능형 조회(타임라인) 및 행정 보고서 자동화를 통한 교사 업무 경감
    *   학교 관리자를 위한 운영 지표(교사 워크로드, 입학 전환율) 시각화
*   **주요 사용자:** 시스템 관리자(교장/교감/상담부장), 입학 상담원, 담임 교사, 교과 교사, 교무 행정 교사

---

## 2. 데이터베이스(DB) 구조 설계안

관계형 데이터베이스(RDBMS) 기준으로 설계되었으며, 데이터의 정규화와 이력 추적성, 보안에 초점을 맞추었습니다.

### 2.1 학생 마스터 테이블 (`Students`)
입학 전 지원자 상태부터 정식 재학생까지 모두 관리하는 중심 테이블입니다.

| 컬럼명 (Column) | 데이터 타입 (Type) | 제약조건 (Constraints) | 설명 (Description) |
| :--- | :--- | :--- | :--- |
| `student_id` | INT (PK) | AUTO_INCREMENT | 학생 고유 식별자 |
| `applicant_no` | VARCHAR(20) | UNIQUE, NULLABLE | 입학 전 지원자 번호 |
| `student_no` | VARCHAR(20) | UNIQUE, NULLABLE | 정식 학번 (입학 시 부여) |
| `name` | VARCHAR(50) | NOT NULL | 학생 성명 |
| `birth_date` | DATE | NOT NULL | 생년월일 |
| `status` | VARCHAR(20) | NOT NULL | 학적 상태 (`APPLIED`:입학상담, `PASSED`:합격, `ENROLLED`:재학, `DROPPED`:휴학/퇴학) |
| `grade` | INT | NULLABLE | 학년 |
| `class_room` | INT | NULLABLE | 반 |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | 최초 등록 일시 |
| `updated_at` | TIMESTAMP | DEFAULT ON UPDATE CURRENT_TIMESTAMP | 최종 수정 일시 |

### 2.2 교사 마스터 테이블 (`Teachers`)
사용자 인증 및 권한 제어를 위한 교사 정보 테이블입니다.

| 컬럼명 (Column) | 데이터 타입 (Type) | 제약조건 (Constraints) | 설명 (Description) |
| :--- | :--- | :--- | :--- |
| `teacher_id` | INT (PK) | AUTO_INCREMENT | 교사 고유 식별자 |
| `login_id` | VARCHAR(30) | UNIQUE, NOT NULL | 로그인 ID |
| `password_hash` | VARCHAR(255) | NOT NULL | 암호화된 비밀번호 |
| `name` | VARCHAR(50) | NOT NULL | 교사 성명 |
| `role` | VARCHAR(20) | NOT NULL | 주 역할 (`ADMIN`, `ADMISSION`, `HOMEROOM`, `SUBJECT`, `STAFF`) |
| `assigned_grade` | INT | NULLABLE | 담당 학년 (담임 교사일 경우) |
| `assigned_class` | INT | NULLABLE | 담당 반 (담임 교사일 경우) |
| `subject_name` | VARCHAR(50) | NULLABLE | 담당 교과 과목명 (교과 교사일 경우) |
| `is_active` | BOOLEAN | DEFAULT TRUE | 계정 활성화 여부 |

### 2.3 상담 이력 테이블 (`Consultation_Logs`)
모든 주체의 상담 내용이 기록되는 핵심 테이블입니다.

| 컬럼명 (Column) | 데이터 타입 (Type) | 제약조건 (Constraints) | 설명 (Description) |
| :--- | :--- | :--- | :--- |
| `log_id` | INT (PK) | AUTO_INCREMENT | 상담 기록 고유 식별자 |
| `student_id` | INT (FK) | REFERENCES Students(id) | 대상 학생 ID |
| `teacher_id` | INT (FK) | REFERENCES Teachers(id) | 작성자(교사) ID |
| `category` | VARCHAR(20) | NOT NULL | 상담 구분 (`ADMISSION`, `HOMEROOM`, `SUBJECT`, `STAFF`) |
| `summary` | VARCHAR(255) | NOT NULL | 상담 한 줄 요약 |
| `content` | TEXT | NOT NULL | 상담 상세 내용 |
| `record_ready_text`| TEXT | NULLABLE | 생활기록부용 정제된 요약 문장 (AI 정제 결과 저장) |
| `security_level` | INT | DEFAULT 3 | 보안 등급 (1: 최고민감, 2: 내부공유, 3: 일반노출) |
| `tags` | VARCHAR(255) | NULLABLE | 콤마(,)로 구분된 해시태그 (예: "#학업,#우울,#교우관계") |
| `consulted_at` | DATETIME | NOT NULL | 실제 상담이 이루어진 일시 |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | 데이터 생성 일시 |

### 2.4 입학 파이프라인 관리 테이블 (`Admission_Funnel`)
입학 전형 단계 및 등록 전환 추적을 위한 테이블입니다.

| 컬럼명 (Column) | 데이터 타입 (Type) | 제약조건 (Constraints) | 설명 (Description) |
| :--- | :--- | :--- | :--- |
| `funnel_id` | INT (PK) | AUTO_INCREMENT | 파이프라인 ID |
| `student_id` | INT (FK) | REFERENCES Students(id) | 대상 학생 ID (학적 상태가 APPLIED 이상인 대상) |
| `current_stage` | VARCHAR(30) | NOT NULL | 현재 단계 (`LEAD`:최초문의, `CONSULTED`:사전상담, `INTERVIEW`:면접, `ACCEPTED`:합격, `REGISTERED`:등록완료, `CANCELED`:취소) |
| `drop_reason` | VARCHAR(255) | NULLABLE | 중도 포기 및 이탈 사유 |
| `score` | INT | NULLABLE | 입학 평가 점수 |
| `updated_at` | TIMESTAMP | DEFAULT ON UPDATE CURRENT_TIMESTAMP | 단계 변경 일시 |

### 2.5 시스템 접근 로그 테이블 (`System_Access_Logs`)
개인정보 보호 및 보안 감사를 위한 조회 이력 테이블입니다.

| 컬럼명 (Column) | 데이터 타입 (Type) | 제약조건 (Constraints) | 설명 (Description) |
| :--- | :--- | :--- | :--- |
| `access_id` | INT (PK) | AUTO_INCREMENT | 로그 고유 식별자 |
| `teacher_id` | INT (FK) | REFERENCES Teachers(id) | 접근 교사 ID |
| `student_id` | INT (FK) | REFERENCES Students(id) | 조회한 학생 ID |
| `action_type` | VARCHAR(20) | NOT NULL | 액션 유형 (`READ`, `WRITE`, `EXPORT`) |
| `accessed_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | 접근 일시 |

---

## 3. 권한 기반 접근 제어 (RBAC) 및 기능 매핑

학생 정보의 민감도에 따라 접근 권한을 철저히 차등 분배합니다.

### 3.1 권한 매핑 매트릭스
*   **O:** 전체 조회 및 쓰기 가능
*   **P (Partial):** 조건부 조회 또는 제한적 보기 가능 (예: 본인 작성 건 혹은 민감 정보 마스킹)
*   **X:** 메뉴 접근 및 조회 불가

| 기능 / 화면 | 시스템 관리자 | 입학 상담원 | 담임 교사 | 교과 교사 | 교무 행정 교사 |
| :--- | :---: | :---: | :---: | :---: | :---: |
| 교사 계정 및 권한 등록 | **O** | **X** | **X** | **X** | **X** |
| 학생 신규 등록 및 학적 전환 | **O** | **O** (입학전) | **O** (배정반) | **X** | **O** (전체) |
| 멀티모달 타임라인 종합 뷰 | **O** | **P** (입학전만) | **O** (배정반) | **P** (교과기록만) | **P** (행정기록만) |
| 상담 내용 입력 및 태그 지정 | **O** | **O** | **O** | **O** | **O** |
| 생기부 연계형 요약 보고서 출력 | **O** | **X** | **O** | **P** (추천문장) | **X** |
| 교사 워크로드 관리 대시보드 | **O** | **X** | **X** | **X** | **X** |
| 입학 -> 등록 전환율 트래킹 | **O** | **O** | **X** | **X** | **X** |

---

## 4. 핵심 기능 상세 요구사항

### 4.1 지능형 조회 시스템: 학생 맞춤형 멀티모달 타임라인 뷰 (Comprehensive Timeline)
*   **시각적 스트리밍 UI:** 학생 상세 조회 시, 중앙 영역에 모든 상담 일지가 최신순/과거순 선택 정렬되어 SNS 피드 형태로 렌더링되어야 합니다.
*   **작성자별 컬러 코딩 가이드:**
    *   `ADMISSION` (입학): `#E3F2FD` (연파랑 배경), 블루 텍스트 아이콘
    *   `HOMEROOM` (담임): `#E8F5E9` (연초록 배경), 그린 텍스트 아이콘
    *   `SUBJECT` (교과): `#FFF3E0` (연주황 배경), 오렌지 텍스트 아이콘
    *   `STAFF` (행정): `#F5F5F5` (연회색 배경), 차콜 텍스트 아이콘
*   **멀티모달 결합:** 타임라인 스트림 중간에 외부 데이터(출결 변동 건수 발생 시점, 모의고사 성적 변동 그래프, 정서 자가진단 주기)를 연동하여 미니 컴포넌트(Sparkline 등) 형태로 삽입합니다.
*   **고정 피드 (Pinned Post):** 자살 징후, 심각한 폭력 노출 등 연속 관찰이 필요한 '보안등급 1'에 해당하거나 교사가 직접 마킹한 로그는 타임라인 최상단에 상시 고정 노출합니다.

### 4.2 행정 효율 극대화 보고서: 학업/생활 기록부 연계형 요약 보고서 (Record-Ready Export)
*   **데이터 필터 및 취합:** 담임 교사가 학기 말에 버튼을 클릭하면, 해당 학기에 축적된 모든 상담 태그와 내용 요약(`summary`)을 수집합니다.
*   **AI 텍스트 정제 가이딩:** 시스템 내부에 텍스트 가공 모듈(또는 LLM API 연동부)을 두어 교사의 구어체, 메모식 입력 데이터를 학교 생활기록부 기재 표준 문체(문어체, 학생 중심의 객관적 성술 기술)로 변환해 줍니다.
    *   *예시:* "수업 시간에 멍하니 있고 발표도 안 함" ➔ "학업 성취를 위한 잠재력은 지니고 있으나 수업 중 집중도 향상을 위한 정서적 지지와 지속적인 동기부여가 요구됨."
*   **바이트(Byte)/글자 수 제어:** 글자 수 입력 제한 규칙(예: 1,000자 이내)을 스크립트로 구현하여, 텍스트가 양식을 초과하여 잘리는 현상을 사전에 방지합니다.

### 4.3 상담 운영자(관리자) 특화 대시보드
*   **교사별 상담 참여도 및 워크로드 관리:**
    *   차트 유형: Bar Chart 및 Heatmap
    *   표시 지표: 교사별 월간 상담 건수, 학생 1인당 배정된 평균 상담 분량, 장기 상담 미실시 반(공백 학급) 경고 알림 아이콘 표출.
    *   알림 로직: 담임 교사가 담당 학생 전체를 기준으로 4주 동안 한 번도 상담 로그를 기록하지 않은 학생이 존재할 시 대시보드에 '관리 필요 리스트'로 자동 바인딩.
*   **입학 상담 ➔ 등록 전환율 트래킹:**
    *   차트 유형: Funnel Chart (깔때기 차트)
    *   흐름 단계: `최초 문의(Lead)` ➔ `사전 상담(Consulted)` ➔ `전형 면접(Interview)` ➔ `합격(Accepted)` ➔ `최종 등록(Registered)`.
    *   이탈(Drop) 분석: 각 단계별 우측 영역에 중도 포기자들의 사유(`drop_reason`) 빈도수를 워드클라우드나 텍스트 리스트 형태로 차트 옆에 대치하여 마케팅 및 운영 보완 기초자료로 제공.

---

## 5. 필수 화면 및 UI 컴포넌트 정의

### 5.1 학생 등록 및 학적 전환 화면
*   **입학 상담자 뷰:** 기본 인적사항, 문의 경로, 유입 배경, 초기 고민 사항 입력창 노출. (학적: 입학상담)
*   **행정/관리자 뷰:** 합격 처리 후 정식 학번, 학년, 반 배정 필드 활성화 및 저장 버튼 클릭 시 학적 상태 변경 모달 팝업.

### 5.2 교사 권한 관리 화면
*   신규 교사 생성 시 ID/PW, 성명, 조직 내 직책 지정.
*   체크박스 형태로 역할(`role`) 세부 커스텀 매핑 기능 제공.

### 5.3 상담 종합 타임라인 피드 화면
*   좌측: 학생 검색바, 학생 기본 프로필 서머리 카드, 주요 통계 지표 차트.
*   중앙: 스크롤 가능한 멀티모달 타임라인 카드 배열.
*   우측: 해시태그 클라우드, 빠른 상담 입력(임시저장 기능 포함) 미니 폼.

---

## 6. 기술 구현 및 보안 요구사항 (Technical & Security Guidance)

*   **필드 레벨 보안 (Field-level Encryption & Masking):** DB 저장 시 학생의 민감정보(가정 환경, 심리 상태 등)가 포함된 `content` 필드는 대칭키(AES-256) 암호화를 권장하며, 화면 출력 시 보안 등급(1등급) 데이터는 비인가 교사 로그인 시 마스킹(`***`) 처리해야 합니다.
*   **상담 임시 저장 (Auto-save):** 상담 입력 UI 컴포넌트에 30초 단위 로컬스토리지(Local Storage) 자동 저장 메커니즘을 적용하여 작성 중 브라우저 종료 시 데이터를 복구할 수 있어야 합니다.
*   **감사 추적성 (Auditing):** 개인정보 보호법에 의거하여, 학생 상담 기록을 조회(READ)하거나 다운로드(EXPORT)한 모든 행위는 `System_Access_Logs` 테이블에 강제적으로 적재되며 관리자 외에는 삭제할 수 없어야 합니다.
