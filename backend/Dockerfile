# 1. Python 3.10 슬림 이미지를 베이스로 지정 (안정적인 컴파일 환경 제공)
FROM python:3.10-slim

# 2. 필수 빌드 도구 및 라이브러리 설치
RUN apt-get update && apt-get install -y \
    build-essential \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# 3. 작업 디렉토리 설정
WORKDIR /app

# 4. 의존성 파일 복사 및 설치
COPY requirements.txt .
# Rust pyo3 빌드 호환성 경고 우회 환경변수 지정하여 설치 진행
ENV PYO3_USE_ABI3_FORWARD_COMPATIBILITY=1
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt

# 5. 소스 코드 복사
COPY . .

# 6. 포트 오픈 설정
EXPOSE 8000

# 7. Uvicorn 서버 실행 명령 정의
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
