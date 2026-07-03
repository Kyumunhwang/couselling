from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

# SQLite 데이터베이스 파일 사용 (개발 환경)
# 실제 프로덕션 전환 시 postgresql://user:password@host:port/db 형태로 URL만 변경하면 됨
SQLALCHEMY_DATABASE_URL = "sqlite:///./counselling.db"

# SQLite의 경우 멀티 스레드 접근을 허용하기 위해 connect_args={"check_same_thread": False} 추가
engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

# DB 세션 의존성 주입 함수
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
