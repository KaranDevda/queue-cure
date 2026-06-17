import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATABASE_PATH = os.environ.get("DATABASE_PATH", os.path.join(BASE_DIR, "queue_cure.db"))
DEFAULT_CONSULTATION_TIME = int(os.environ.get("DEFAULT_CONSULTATION_TIME", "15"))
CORS_ORIGINS = os.environ.get("CORS_ORIGINS", "http://localhost:5173").split(",")
