# 통합 학교 상담 관리 시스템 (Integrated School Counseling Management System)

본 프로젝트는 입학 상담부터 재학 중 이력 관리, 생활 지도, 대시보드 지표 모니터링, 그리고 생활기록부용 요약 보고서 작성을 단절 없이 지원하기 위해 개발된 학교 전용 상담 이력 관리 시스템입니다.

---

## 📂 프로젝트 디렉토리 구조

```
d:\Counselling\
  ├── backend\
  │     ├── app\
  │     │     ├── main.py        # FastAPI 서버 엔드포인트
  │     │     ├── auth.py        # JWT 토큰 및 RBAC 권한 검증 Dependency
  │     │     ├── models.py      # SQLAlchemy 데이터베이스 ORM 모델
  │     │     ├── schemas.py     # Pydantic DTO 스펙 정의
  │     │     ├── crud.py        # 비즈니스 DB 조작 헬퍼 함수
  │     │     ├── setup_db.py    # 데이터베이스 마이그레이션 및 mock 적재 스크립트
  │     │     ├── test_db.py     # 마이그레이션 정합성 검증 유닛 테스트
  │     │     └── test_auth.py   # JWT & RBAC 권한 검증 유닛 테스트
  │     ├── requirements.txt     # Python 패키지 의존성 목록
  │     └── Dockerfile           # 백엔드 Docker 빌드 파일
  ├── frontend\
  │     ├── src\
  │     │     ├── pages\         # UI 페이지 (Login, Dashboard, StudentTimeline, ReportGenerator)
  │     │     ├── components\    # 공통 레이아웃 (Layout.jsx)
  │     │     ├── api.js         # Axios JWT 인터셉터 공통 모듈
  │     │     ├── App.jsx        # React Router 및 인가 라우팅
  │     │     └── index.css      # Tailwind v4 스타일 및 타이포그래피
  │     ├── tailwind.config.js   # 테마 및 컬러 디자인 설정
  │     ├── postcss.config.js    # 포스트 프로세서 플러그인 설정
  │     ├── nginx.conf           # SPA 라우팅 Fallback이 가미된 Nginx 환경 파일
  │     └── Dockerfile           # 프론트엔드 멀티 스테이지 Docker 빌드 파일
  ├── docker-compose.yml         # 백엔드 & 프론트엔드 일괄 구동 스펙
  └── README.md                  # 본 설치 및 구동 설명서
```

---

## ⚙️ 실행 방법 (Execution Guide)

### 🐳 방법 1: Docker를 이용한 간편 단일 실행 (권장)
Docker 및 Docker-compose가 설치되어 있는 경우, 프로젝트 루트 폴더에서 아래 명령어 단 한 줄로 백엔드와 프론트엔드를 동시에 빌드하고 구동할 수 있습니다.

```bash
# 컨테이너 빌드 및 백그라운드 일괄 실행
docker-compose up --build -d
```

- **프론트엔드 접속**: [http://localhost](http://localhost) (80번 포트)
- **백엔드 API 접속**: [http://localhost:8000](http://localhost:8000)

---

### 💻 방법 2: 로컬 수동 개발용 구동

#### 1. 백엔드 (FastAPI) 구동
```bash
cd backend

# 가상환경 활성화 (Windows 기준)
.venv\Scripts\activate

# 의존성 패키지 설치
pip install -r requirements.txt

# DB 마이그레이션 및 Mock 데이터 세딩 (최초 1회 필수)
python -m app.setup_db

# 로컬 개발 서버 실행
uvicorn app.main:app --reload --port 8000
```

#### 2. 프론트엔드 (React) 구동
```bash
cd frontend

# npm 의존성 패키지 설치
npm install

# 로컬 Vite 개발 서버 구동
npm run dev
```
- **프론트엔드 개발 주소**: [http://localhost:5173](http://localhost:5173)

---

## 🔑 테스트용 계정 정보 (Mock Accounts)

역할별 접근 권한(RBAC)을 검증하기 위해 미리 등록된 5개의 테스트 계정입니다. 비밀번호는 모두 **`password123`**으로 동일합니다.

| 로그인 ID | 교사명 | 권한 및 역할 (Role) | 담당 분야 및 제약 |
| :--- | :---: | :---: | :--- |
| **`admin1`** | 김교장 | **ADMIN** (관리자) | 대시보드, 전체 학생 타임라인 원본 열람, 교직원 관리 전체 허용 |
| **`admission1`** | 이입학 | **ADMISSION** (입학상담) | 입학 파이프라인 관리, **입학 전 상태의 학생만 조회 가능** |
| **`homeroom1`** | 박담임 | **HOMEROOM** (담임교사) | **2학년 3반 전용 담임**, 담당 반 학생만 타임라인 및 민감 정보 열람 허용 |
| **`subject1`** | 최정보 | **SUBJECT** (교과교사) | 전체 학생 정보 조회 가능하나, **본인 작성 글 외 타 기록은 본문 마스킹** |
| **`staff1`** | 정행정 | **STAFF** (교무행정) | 신규 지원자 등록 및 합격 학적 변경(학번 발급) 가능, 민감 타임라인 마스킹 |

---

## 🧪 유닛 테스트 및 정합성 검증

백엔드 내부에 빌드된 핵심 비즈니스 로직과 데이터베이스 구조는 아래 명령어를 통해 자동으로 검증할 수 있습니다.

```bash
cd backend

# 1. 데이터베이스 마이그레이션 정합성 및 관계 매핑 테스트
.venv\Scripts\python -m app.test_db

# 2. JWT 로그인 토큰 발급 및 API RBAC 접근 권한 제어 통합 테스트
.venv\Scripts\python -m app.test_auth

# 3. 학생 등록/학적 승급, 상담 작성, 감사 로그(READ/WRITE) 및 1등급 마스킹 통합 연동 테스트
.venv\Scripts\python -m app.test_core_api
```
