"""
Silver -> gold: load the newest cleaned listings from the Supabase Storage `cleandata` bucket
into the reference schema with plain SQL.

    brands  <- series  <- chassis  <- variants -> engines -> brands (manufacturer)

Steps:
  1. pick        newest cleandata/used_car_listings/<date>/used_car_listings_<ts>.json
                 (or the one given with --key)
  2. read        download it and json.loads the rows
  3. map         each listing -> (brand, series, chassis, engine, badge, year)
                 - series name derived from the model  ("320d" -> "3 Series", "CLS350" -> "CLS-Class")
                 - engine code from the row, else from ENGINE_RULES (one2car titles don't carry it)
                 - fuel/cylinders from ENGINE_INFO, mapped onto the fuel_type enum
                 - rows marked as placeholder data are skipped unless --include-placeholders
  4. group       one variant per (chassis, badge, engine); its years = min/max model year seen,
                 its used price = median asking price of those listings
  5. upsert      INSERT ... ON CONFLICT on each table's unique key, parents first, one transaction.
                 Reference values are never overwritten (conflicts only fill NULLs, a variant's
                 year range can only widen); the used price is refreshed on every load.

The used price goes into variants.used_car_price_thb (see USED_PRICE_COLUMN).
Only used_car_listings feeds this schema. The price stats and parts datasets in cleandata
have no gold table yet, so they aren't loaded.

Run (from the repo root):
  python etl/data/load.py --dry-run          # does everything, then rolls back
  python etl/data/load.py                    # commits
  python etl/data/load.py --key used_car_listings/2026-12-08/used_car_listings_20261208T150218Z.json
"""

import argparse
import json
import os
import re
import statistics
from collections import Counter
from pathlib import Path

import boto3
import psycopg
from botocore.config import Config
from dotenv import load_dotenv

CLEAN_BUCKET = "cleandata"
# variants column that holds the median used price (renamed from new_car_price_thb).
USED_PRICE_COLUMN = "used_car_price_thb"
LISTINGS_PREFIX = "used_car_listings/"
DEFAULT_ENV = Path(__file__).resolve().parent.parent / ".env"  # etl/.env, same as ingestion.py

# ============================================================== reference knowledge

BRAND_COUNTRY = {
    "BMW": "Germany", "Mercedes-Benz": "Germany", "Audi": "Germany", "Porsche": "Germany",
    "Volkswagen": "Germany", "Volvo": "Sweden", "Mini": "United Kingdom", "Land Rover": "United Kingdom",
}

# engine_code -> (fuel_type enum value, cylinders)
ENGINE_INFO = {
    "N47": ("diesel", 4), "B47": ("diesel", 4), "OM642": ("diesel", 6), "OM651": ("diesel", 4),
    "M276": ("petrol", 6), "M274": ("petrol", 4), "EA888": ("petrol", 4), "B4204": ("petrol", 4),
}

# For rows with no engine code. First matching rule wins; None means "any".
# (brand, model, chassis, litres, first model year, last model year) -> engine_code
ENGINE_RULES = [
    ("BMW", "320d", "E90", 2.0, None, None, "N47"),
    ("BMW", "320d", "F30", 2.0, None, 2015, "N47"),  # B47 replaced N47 with the 2015/16 LCI
    ("BMW", "320d", "F30", 2.0, 2016, None, "B47"),
    ("BMW", "320d", "F34", 2.0, None, 2015, "N47"),
    ("BMW", "320d", "F34", 2.0, 2016, None, "B47"),
    ("BMW", "320d", "G20", 2.0, None, None, "B47"),
    ("Mercedes-Benz", "CLS350", "W218", 3.0, None, None, "OM642"),  # CDI diesel V6
    ("Mercedes-Benz", "CLS350", "W218", 3.5, None, None, "M276"),   # petrol V6
]

# Production years for a new chassis row: (start, end); end None = still built.
# Chassis not listed here fall back to the min/max model year seen in the data.
CHASSIS_YEARS = {
    "E90": (2008, 2012), "F30": (2012, 2019), "F34": (2013, 2020), "G20": (2019, None),
    "W218": (2011, 2016),
}

SILVER_FUEL_TO_ENUM = {"diesel": "diesel", "petrol": "petrol", "phev": "phev", "electric": "ev", "ev": "ev"}


def series_name(brand, model):
    """Map a model badge to its series/line, e.g. BMW 320d -> 3 Series, Merc E300 -> E-Class."""
    first = model.split()[0]
    if brand == "BMW":
        if m := re.match(r"^(\d)\d\d", first):          # 320d, 520d, 330e
            return f"{m[1]} Series"
        if m := re.match(r"^M(\d)", first):              # M340i, M3
            return f"{m[1]} Series"
        return first.upper()                             # X5, Z4, i4
    if brand == "Mercedes-Benz":
        if m := re.match(r"^([A-Z]+)\s?\d", first):     # CLS350, E300, GLC 300
            return f"{m[1]}-Class"
        return first
    return first                                         # Audi A4, Volvo S60, Porsche 911


def resolve_engine(row):
    """Return (engine_code, fuel_enum, cylinders) or None if we can't tell."""
    code = row.get("engine_code")
    if not code:
        for brand, model, chassis, litres, y_from, y_to, rule_code in ENGINE_RULES:
            if (row["brand"], row["model"], row["chassis_code"]) != (brand, model, chassis):
                continue
            if litres is not None and row.get("engine_litres") != litres:
                continue
            if (y_from and row["year"] < y_from) or (y_to and row["year"] > y_to):
                continue
            code = rule_code
            break
    if not code:
        return None
    fuel, cylinders = ENGINE_INFO.get(code, (SILVER_FUEL_TO_ENUM.get(row.get("fuel")), None))
    if fuel is None:
        return None  # engines.fuel is NOT NULL
    return code, fuel, cylinders


# ============================================================== step 1-2: pick + read silver

def connect(env_path):
    load_dotenv(env_path)
    s3 = boto3.client(
        "s3",
        endpoint_url=os.getenv("S3_ENDPOINT"),
        region_name=os.getenv("S3_REGION"),
        aws_access_key_id=os.getenv("S3_ACCESS_KEY_ID"),
        aws_secret_access_key=os.getenv("S3_SECRET_ACCESS_KEY"),
        config=Config(s3={"addressing_style": "path"}),
    )
    # autocommit=True so the only transaction is the explicit db.transaction() block in run()
    db = psycopg.connect(os.getenv("DATABASE_URL"), autocommit=True)
    return s3, db


def newest_listings_key(s3):
    keys = []
    for page in s3.get_paginator("list_objects_v2").paginate(Bucket=CLEAN_BUCKET, Prefix=LISTINGS_PREFIX):
        keys += [o["Key"] for o in page.get("Contents", []) if o["Key"].endswith(".json")]
    if not keys:
        raise SystemExit(f"No files under s3://{CLEAN_BUCKET}/{LISTINGS_PREFIX} - run transform.py first")
    return max(keys)  # <date>/<name>_<YYYYMMDDTHHMMSSZ>.json sorts chronologically


def read_json(s3, key):
    return json.loads(s3.get_object(Bucket=CLEAN_BUCKET, Key=key)["Body"].read())


# ============================================================== step 3-4: map + group

def build_variants(rows, include_placeholders, skipped):
    """Collapse listings into one entry per (brand, series, chassis, badge, engine)."""
    variants = {}
    for r in rows:
        if r.get("is_placeholder") and not include_placeholders:
            skipped["placeholder"] += 1
            continue
        if not all(r.get(k) for k in ("brand", "model", "chassis_code", "year")):
            skipped["incomplete"] += 1
            continue
        engine = resolve_engine(r)
        if engine is None:
            skipped[f"unknown_engine:{r['brand']} {r['model']} {r['chassis_code']}"] += 1
            continue

        key = (r["brand"], series_name(r["brand"], r["model"]), r["chassis_code"], r["model"], engine)
        v = variants.setdefault(key, {"years": [], "prices": []})
        v["years"].append(r["year"])
        if r.get("price_thb"):
            v["prices"].append(r["price_thb"])
    return variants


# ============================================================== step 5: SQL

# "DO UPDATE SET x = x" on conflict is a no-op that still lets RETURNING give back the
# existing row's id, so each statement is "get or create" in one round trip.

SQL_BRAND = """
insert into public.brands (name, country)
values (%(name)s, %(country)s)
on conflict (name) do update
   set country = coalesce(brands.country, excluded.country)
returning id
"""

SQL_SERIES = """
insert into public.series (brand_id, name)
values (%(brand_id)s, %(name)s)
on conflict (brand_id, name) do update
   set name = series.name
returning id
"""

SQL_CHASSIS = """
insert into public.chassis (series_id, chassis_code, body_type, year_start, year_end)
values (%(series_id)s, %(chassis_code)s, null, %(year_start)s, %(year_end)s)
on conflict (series_id, chassis_code) do update
   set chassis_code = chassis.chassis_code
returning id
"""

SQL_ENGINE = """
insert into public.engines (manufacturer_id, engine_code, fuel, cylinders)
values (%(manufacturer_id)s, %(engine_code)s, %(fuel)s::fuel_type, %(cylinders)s)
on conflict (engine_code) do update
   set cylinders = coalesce(engines.cylinders, excluded.cylinders)
returning id
"""

# Year range only ever widens; a NULL year_end ("still built") is kept.
# The used price is market data, so it's replaced with the newest median on every load
# (unless this load has no prices for the variant: then the old value stays).
# factory_hp isn't in the silver data, so it's left as it is.
SQL_VARIANT = f"""
insert into public.variants (chassis_id, engine_id, badge, year_start, year_end, {USED_PRICE_COLUMN})
values (%(chassis_id)s, %(engine_id)s, %(badge)s, %(year_start)s, %(year_end)s, %(used_price)s)
on conflict (chassis_id, badge, engine_id) do update
   set year_start = least(variants.year_start, excluded.year_start),
       year_end   = case when variants.year_end is null or excluded.year_end is null then null
                         else greatest(variants.year_end, excluded.year_end) end,
       {USED_PRICE_COLUMN} = coalesce(excluded.{USED_PRICE_COLUMN}, variants.{USED_PRICE_COLUMN})
returning id, (xmax = 0) as inserted
"""


def upsert_all(db, variants):
    ids = {"brand": {}, "series": {}, "chassis": {}, "engine": {}}
    counts = Counter()

    def one(sql, params):
        return db.execute(sql, params).fetchone()[0]

    # Chassis years for chassis not in CHASSIS_YEARS: span of every model year seen on it
    seen_years = {}
    for (brand, series, chassis, _badge, _engine), v in variants.items():
        seen_years.setdefault((brand, series, chassis), []).extend(v["years"])

    for (brand, series, chassis, badge, (engine_code, fuel, cylinders)), v in sorted(variants.items(), key=str):
        if brand not in ids["brand"]:
            ids["brand"][brand] = one(SQL_BRAND, {"name": brand, "country": BRAND_COUNTRY.get(brand)})
        brand_id = ids["brand"][brand]

        if (brand, series) not in ids["series"]:
            ids["series"][(brand, series)] = one(SQL_SERIES, {"brand_id": brand_id, "name": series})
        series_id = ids["series"][(brand, series)]

        if (brand, series, chassis) not in ids["chassis"]:
            seen = seen_years[(brand, series, chassis)]
            c_start, c_end = CHASSIS_YEARS.get(chassis, (min(seen), max(seen)))
            ids["chassis"][(brand, series, chassis)] = one(SQL_CHASSIS, {
                "series_id": series_id, "chassis_code": chassis, "year_start": c_start, "year_end": c_end,
            })
        chassis_id = ids["chassis"][(brand, series, chassis)]

        if engine_code not in ids["engine"]:
            ids["engine"][engine_code] = one(SQL_ENGINE, {
                "manufacturer_id": brand_id, "engine_code": engine_code, "fuel": fuel, "cylinders": cylinders,
            })
        engine_id = ids["engine"][engine_code]

        chassis_end = CHASSIS_YEARS.get(chassis, (None, max(v["years"])))[1]
        # Median, not mean: one silly asking price can't drag it around
        used_price = int(statistics.median(v["prices"])) if v["prices"] else None
        _, inserted = db.execute(SQL_VARIANT, {
            "chassis_id": chassis_id, "engine_id": engine_id, "badge": badge,
            "year_start": min(v["years"]),
            "year_end": None if chassis_end is None else max(v["years"]),  # chassis still built -> open-ended
            "used_price": used_price,
        }).fetchone()
        counts["variants_inserted" if inserted else "variants_updated"] += 1
        price_txt = f"median used {used_price:,} THB" if used_price else "no price"
        print(f"  {'+' if inserted else '='} {brand} {series} {chassis} {badge} [{engine_code}, {fuel}] "
              f"{min(v['years'])}-{max(v['years'])}, {price_txt} (from {len(v['years'])} listings)")

    counts.update({f"{t}_touched": len(m) for t, m in ids.items()})
    return counts


# ============================================================== driver

def run(env_path, key=None, include_placeholders=False, dry_run=False):
    s3, db = connect(env_path)
    try:
        key = key or newest_listings_key(s3)
        rows = read_json(s3, key)
        print(f"Silver file: s3://{CLEAN_BUCKET}/{key}  ({len(rows)} listings)")

        skipped = Counter()
        variants = build_variants(rows, include_placeholders, skipped)
        print(f"{len(variants)} distinct variant(s); skipped listings: {dict(skipped) or 'none'}\n")

        with db.transaction(force_rollback=dry_run):  # all or nothing; --dry-run always rolls back
            counts = upsert_all(db, variants)

        print(f"\n{dict(counts)}")
        print("DRY RUN - rolled back, nothing saved." if dry_run else "Committed.")
    finally:
        db.close()


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--env", dest="env_path", default=str(DEFAULT_ENV), help="path to the .env (default: etl/.env)")
    ap.add_argument("--key", help="a specific cleandata object to load (default: newest used_car_listings file)")
    ap.add_argument("--include-placeholders", action="store_true", help="also load rows marked PLACEHOLDER")
    ap.add_argument("--dry-run", action="store_true", help="run every query, then roll back")
    a = ap.parse_args()
    run(a.env_path, a.key, a.include_placeholders, a.dry_run)
