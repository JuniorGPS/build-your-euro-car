import json
import os
from dotenv import load_dotenv
from supabase import create_client

# Load credentials from Next.js .env.local
load_dotenv(".env.local")

SUPABASE_URL = os.getenv("NEXT_PUBLIC_SUPABASE_URL")
SUPABASE_SERVICE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
CLEAN_FILE = os.path.join("etl", "data", "clean_320d.json")


def load_to_supabase():
    if not SUPABASE_URL or not SUPABASE_SERVICE_KEY:
        raise ValueError("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local")

    supabase = create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)

    with open(CLEAN_FILE, "r", encoding="utf-8") as f:
        clean_rows = json.load(f)

    print(f"Upserting {len(clean_rows)} rows into euro_model_variants...")

    # on_conflict updates existing rows (like F30) and inserts new ones (G20, F34)
    response = (
        supabase.table("euro_model_variants")
        .upsert(clean_rows, on_conflict="brand,chassis_code,variant_name")
        .execute()
    )

    print(f"Success! Loaded {len(response.data)} rows into Supabase.")


if __name__ == "__main__":
    load_to_supabase()