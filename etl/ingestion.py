import os
from pathlib import Path

import boto3
import psycopg
from botocore.config import Config
from dotenv import load_dotenv

def create_connections():
    # read etl/.env (this file lives in etl/, so .env is in the same folder)
    load_dotenv(Path(__file__).resolve().parent / ".env")

    # one variable holding all credentials
    credentials = {
        "s3_endpoint":   os.getenv("S3_ENDPOINT"),
        "s3_region":     os.getenv("S3_REGION"),
        "s3_access_key": os.getenv("S3_ACCESS_KEY_ID"),
        "s3_secret_key": os.getenv("S3_SECRET_ACCESS_KEY"),
        "database_url":  os.getenv("DATABASE_URL"),
    }

    # fail fast if anything is missing
    missing = [name for name, value in credentials.items() if not value]
    if missing:
        raise RuntimeError(f"Missing credentials in etl/.env: {missing}")

    # S3 client: one client reaches all three buckets
    s3 = boto3.client(
        "s3",
        endpoint_url=credentials["s3_endpoint"],
        region_name=credentials["s3_region"],
        aws_access_key_id=credentials["s3_access_key"],
        aws_secret_access_key=credentials["s3_secret_key"],
        config=Config(s3={"addressing_style": "path"}),
    )

    # database session for ingestion.raw_file_tracking
    db = psycopg.connect(credentials["database_url"])

    return s3, db
