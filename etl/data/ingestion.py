import os
from datetime import datetime, timezone
from pathlib import Path, PurePosixPath
import boto3
import psycopg
from botocore.config import Config
from dotenv import load_dotenv

SOURCES = [
    {"name": "shared_drive", "bucket": "src-shared-drive"},
    {"name": "scrape_team",  "bucket": "src-used-price-scrape-team"},
]

def create_connections():
    # read .env
    load_dotenv(Path(__file__).resolve().parent.parent / ".env")

    # one variable holding all s3&database  credentials
    credentials = {
        "s3_endpoint":   os.getenv("S3_ENDPOINT"),
        "s3_region":     os.getenv("S3_REGION"),
        "s3_access_key": os.getenv("S3_ACCESS_KEY_ID"),
        "s3_secret_key": os.getenv("S3_SECRET_ACCESS_KEY"),
        "database_url":  os.getenv("DATABASE_URL"),
    }

    # error message for missing s3 credentials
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

def list_files(s3, bucket):
    files = []
    paginator = s3.get_paginator("list_objects_v2")
    for page in paginator.paginate(Bucket=bucket):
        for obj in page.get("Contents", []):
            files.append({
                "path": obj["Key"],
                "size": obj["Size"],
                "last_modified": obj["LastModified"],
            })

    return files

s3,db = create_connections()

def download(s3, bucket, path):
    response = s3.get_object(Bucket=bucket, Key=path)
    data = response["Body"].read()
    return data

def upload(s3, data, path):
    s3.put_object(Body=data,Bucket='rawdata',Key=path)

# one landing date for the whole run, even if it crosses midnight
landing_date = datetime.now(timezone.utc).strftime("%Y-%m-%d")

def uploaded_log(db, source, lake_path, source_path, size, collected_at):
    original_filename = PurePosixPath(source_path).name
    file_format = PurePosixPath(source_path).suffix.lstrip(".").lower()
    now = datetime.now(timezone.utc)

    with db.cursor() as cur:
        cur.execute(
            """
            insert into ingestion.raw_file_tracking (
                bucket, object_path, source, original_filename, file_format,
                size_bytes, collected_at, landed_at, status, status_updated_at
            )
            values (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            """,
            (
                "rawdata", lake_path, source, original_filename, file_format,
                size, collected_at, now, "landed", now,
            ),
        )
    db.commit()

try:
    for s in SOURCES:
        for f in list_files(s3,s["bucket"]):
            lake_path = f"{s['name']}/{landing_date}/{f['path']}"
            data = download(s3,s["bucket"],f["path"])
            upload(s3,data,lake_path)
            uploaded_log(db, s["name"], lake_path, f["path"], f["size"], f["last_modified"])
finally:
    db.close()
