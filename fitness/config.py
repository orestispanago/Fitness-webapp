import os

from dotenv import load_dotenv

PACKAGE_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(PACKAGE_DIR)
load_dotenv(os.path.join(PROJECT_ROOT, ".env"))

EMAIL = os.getenv("EMAIL")
PASSWORD = os.getenv("PASSWORD")
APP_USER = os.getenv("APP_USER")
APP_PASSWORD = os.getenv("APP_PASSWORD")
SECRET_KEY = os.getenv("SECRET_KEY")
DATA_DIR = os.path.join(PROJECT_ROOT, "data")
TOKEN_PATH = os.path.join(DATA_DIR, ".token")
DB_PATH = os.path.join(DATA_DIR, "fitness.db")
SCHEMA_PATH = os.path.join(PACKAGE_DIR, "schema.sql")

FIRST_DATA_DATE = "2026-06-28"
