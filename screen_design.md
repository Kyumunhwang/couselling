# Stitch UI Generation Guide: Integrated School Counseling System (screen_design.md)

이 문서는 'Stitch'와 같은 AI 프론트엔드/UI 제너레이터가 학교 상담 관리 시스템의 화면을 완벽하게 구현할 수 있도록 작성된 **컴포넌트 및 레이아웃 상세 설계서**입니다. 각 화면의 목적, 배치(Layout), 필수 UI 컴포넌트, 상태(State)를 명확히 정의합니다.

---

## 0. Global UI/UX Theme & Layout (공통 설정)

*   **Design System:** Modern, Clean, Dashboard-style (Tailwind CSS 기반 구성 권장)
*   **Base Layout:** 
    *   `Left Sidebar`: 메인 네비게이션 (대시보드, 학생조회, 상담등록, 보고서, 시스템관리)
    *   `Top Header`: 글로벌 검색창(AI 자연어 검색), 알림(🔔), 내 프로필, 다크/라이트 모드 토글
    *   `Main Content Area`: 회색 계열의 배경(`bg-gray-50`) 위에 흰색 카드(`bg-white`, `shadow-sm`)들을 배치.
*   **Color Palette (Role-based):**
    *   입학(Admission): `Blue` (e.g., `text-blue-600`, `bg-blue-50`)
    *   담임(Homeroom): `Green` (e.g., `text-green-600`, `bg-green-50`)
    *   교과(Subject): `Orange` (e.g., `text-orange-600`, `bg-orange-50`)
    *   행정(Staff): `Slate/Gray` (e.g., `text-slate-600`, `bg-slate-50`)
    *   위험/보안(Danger/Security): `Red` (e.g., `text-red-600`)

---

## 1. 조회 화면 (Inquiry & View Screens)

### 1.1 학생 맞춤형 멀티모달 타임라인 뷰 (Comprehensive Timeline View)
**[목적]** 학생 한 명의 모든 이력을 시간순으로 확인하는 시스템의 핵심 화면.
**[레이아웃]** 3-Column Grid 구조 (`grid-cols-12`)

*   **Left Column (col-span-3): Student Profile Card**
    *   `Avatar`, `Name`, `Student ID`, `Current Status` (Badge: 재학/입학상담).
    *   `Mini Charts`: 최근 1년간 출결 상태 도넛 차트, 정서 평가 스파크라인(Sparkline).
    *   `Key Tags`: 학생을 대표하는 누적 해시태그 목록 (예: `#진로고민`, `#모범`).
*   **Center Column (col-span-6): Timeline Feed**
    *   `Filter Bar`: 카테고리별(입학, 담임, 교과) 체크박스 필터.
    *   `Timeline Component`: 수직 선(Vertical Line)을 기준으로 상담 카드들이 나열됨.
    *   `Consultation Card`: 
        *   Header: 작성자 이름, 작성일, 카테고리 뱃지.
        *   Body: 상담 요약(Bold), 상세 내용 텍스트.
        *   Footer: 첨부파일 아이콘, 해시태그 칩(Chips).
        *   *Condition:* `security_level == 1`일 경우 카드 배경을 연한 붉은색으로 처리하고 상단에 '고정(Pin)' 아이콘 표시.
*   **Right Column (col-span-3): Quick Actions & Memo**
    *   `Quick Entry Form`: 현재 화면을 벗어나지 않고 즉시 짧은 상담 메모를 남길 수 있는 미니 입력창.
    *   `Auto-save Indicator`: "방금 전 임시저장됨" 텍스트.

### 1.2 학생 통합 검색 및 리스트 (Advanced Student Directory)
**[목적]** 관리 및 상담할 학생을 검색하고 필터링하는 화면.
**[레이아웃]** Top Filter + Data Table

*   **Top Section:**
    *   `Search Input (Large)`: AI 자연어 검색 지원 ("최근 상담이 없는 2학년 학생 찾아줘" 플레이스홀더).
    *   `Dropdown Filters`: 학년, 반, 학적상태, 최근 상담일 기준.
*   **Main Section (DataGrid):**
    *   Columns: 프로필 사진, 이름, 학번, 학년/반, 최근 상담일, 주요 관심 태그, 액션(타임라인 보기 버튼).
    *   `Pagination` 하단 배치.

---

## 2. 입력 화면 (Input Screens)

### 2.1 상담 기록 상세 작성 화면 (Consultation Entry Form)
**[목적]** 정식 상담 후 심도 있는 기록을 남기는 폼 화면 (전체 화면 모달 또는 별도 라우트).
**[레이아웃]** 1-Column Card Form

*   **Section 1: Meta Information**
    *   `SelectBox`: 대상 학생 선택 (자동완성 지원).
    *   `Radio Group`: 상담 유형 (대면, 전화, 온라인).
    *   `DatePicker` & `TimePicker`: 상담 일시.
*   **Section 2: Content Area**
    *   `TextInput`: 상담 요약 (한 줄).
    *   `RichTextEditor`: 상담 상세 내용 (볼드, 리스트, 표 삽입 기능 지원).
    *   `TagsInput`: 해시태그 직접 입력 또는 추천 태그 클릭 추가.
*   **Section 3: Security & Notification**
    *   `Slider` or `Segmented Control`: 보안 등급 설정 (Level 1: 민감, Level 2: 내부, Level 3: 일반).
    *   `Mention Input`: "@" 입력 시 타 교사(예: 담임교사) 검색 및 알림 전송 기능.
*   **Sticky Footer:** `취소`, `임시저장 (Ghost Button)`, `저장 (Primary Button)`.

### 2.2 신규 학생(입학 지원자) 등록 화면 (New Applicant Form)
**[목적]** 입학 상담 시 최초로 학생 데이터를 생성하는 화면.
**[레이아웃]** 2-Column Split Form

*   `Left`: 기본 인적 사항 (이름, 생년월일, 연락처, 이전 학교).
*   `Right`: 입학 전형 정보 (지원 경로, 관심 분야, 최초 상담 메모 요약창).

---

## 3. 관리자 및 대시보드 화면 (Admin & Dashboard Screens)

### 3.1 학교 상담 운영 대시보드 (Operations Dashboard)
**[목적]** 교장, 교감, 상담부장이 학교 전체의 현황을 파악하는 화면.
**[레이아웃]** Widget-based Grid

*   **Top Row (Key Metrics Cards):**
    *   금월 총 상담 건수 (전월 대비 증감률 화살표 표시).
    *   관심 필요 학생 수 (AI가 분석한 위기 징후 학생 수, 클릭 시 리스트로 이동).
*   **Middle Row (Charts):**
    *   `Funnel Chart (Card)`: 입학 파이프라인 (문의 -> 상담 -> 면접 -> 합격 -> 등록).
    *   `Bar Chart (Card)`: 주요 상담 태그 트렌드 TOP 5.
*   **Bottom Row (Workload Management):**
    *   `Heatmap` or `Horizontal Bar Chart`: 교사별 상담 진행 건수 및 워크로드.
    *   `Alert List`: "30일 이상 상담 미진행 학급" 경고 리스트 표출.

### 3.2 교사 및 권한 관리 (Teacher Role Management)
**[목적]** 시스템 접속자의 권한을 제어하는 관리자 전용 화면.
**[레이아웃]** Data Table with inline editing

*   `DataGrid`: 교사명, 아이디, 역할(Role Dropdown), 담당 학년/반, 상태(Toggle Switch).
*   `Button`: "신규 교사 등록" 클릭 시 우측에서 튀어나오는 `Drawer` 창에서 계정 생성.

---

## 4. 출력 및 보고서 화면 (Report & Export Screens)

### 4.1 생기부 연계형 요약 보고서 생성기 (Record-Ready Text Generator)
**[목적]** 누적된 상담 기록을 AI를 통해 생기부용 공식 문체로 변환하고 내보내는 화면.
**[레이아웃]** 2-Column Split View (Before & After)

*   **Left Column (Raw Data Source):**
    *   특정 학기를 선택하면 해당 기간의 담임/교과 상담 로그들이 카드 리스트 형태로 로드됨.
    *   교사가 포함할 상담 기록을 체크박스로 선택.
*   **Right Column (AI Generated Output):**
    *   `Action Button`: "AI로 생기부 문체 요약하기" (반짝이는 효과 포함).
    *   `TextArea (Large)`: 변환된 공식 문체 텍스트가 표시됨 (교사가 직접 수정 가능).
    *   `Character Counter`: 하단에 현재 글자 수 / 제한 글자 수 (예: 450/500자) 표시.
    *   `Export Buttons`: "텍스트 복사", "엑셀 다운로드" 버튼.

### 4.2 공식 상담 일지 인쇄 뷰 (Print View)
**[목적]** 내부 결재 및 보관을 위한 종이 문서용 레이아웃.
**[레이아웃]** A4 Paper Ratio Container

*   상단에 학교 로고 및 결재란(테이블 형태).
*   불필요한 UI(사이드바, 버튼 등)는 인쇄용 CSS(`@media print`)를 통해 모두 숨김 처리.
*   순수 텍스트와 표 기반의 정갈한 흑백 최적화 뷰.
