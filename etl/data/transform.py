"""
Bronze -> silver: transform every landed dump in the Supabase Storage `rawdata` bucket into
clean, typed datasets in the `cleandata` bucket, ready for load.py to put into the gold schema.

    rawdata/
      scrape_team/<landed>/.../*.json   one2car scrape (cards as raw_lines)   -> used-car listings
      shared_drive/<landed>/sales/*.xlsx  team spreadsheet of listings         -> used-car listings
      shared_drive/<landed>/parts/*.csv   parts + labour price sheets          -> parts prices

Steps:
  1. find work     ask ingestion.raw_file_tracking which lake files are 'landed'
                   (one row per object_path: ingestion has logged some files twice)
  2. extract       download each object from S3 into memory
  3. parse         route by source/extension to a parser that returns plain dict rows
  4. clean         normalise brands, fuels, provinces, part grades; drop invalid rows
  5. dedupe        same listing seen in several files/landings is kept once
  6. aggregate     price stats per brand/model/chassis/year, and per part/engine/grade
  7. write         JSON per dataset to cleandata/<dataset>/<YYYY-MM-DD>/<dataset>_<run ts>.json
  8. (optional)    --update-tracking marks each file 'transformed' (only after step 7 succeeds)
                   or 'failed'

Run (from the repo root):
  python etl/data/transform.py                       # reads etl/.env, writes to cleandata
  python etl/data/transform.py --update-tracking     # also marks files transformed/failed
  python etl/data/transform.py --env path/.env

Needs only what ingestion.py already uses: boto3, psycopg, python-dotenv. The .xlsx files
are read with the standard library (an .xlsx is a zip of XML), so no openpyxl/pandas.
"""

import argparse
import csv
import hashlib
import io
import json
import os
import re
import statistics
import xml.etree.ElementTree as ET
import zipfile
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path, PurePosixPath

import boto3
import psycopg
from botocore.config import Config
from dotenv import load_dotenv

LAKE_BUCKET = "rawdata"     # bronze: files exactly as ingestion landed them (Supabase Storage)
CLEAN_BUCKET = "cleandata"  # silver: cleaned, typed rows waiting to be loaded into the gold schema
DEFAULT_ENV = Path(__file__).resolve().parent.parent / ".env"  # etl/.env, same as ingestion.py
THIS_YEAR = datetime.now().year

# ===================================================================== step 1-2: find work + extract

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
    db = psycopg.connect(os.getenv("DATABASE_URL"))
    return s3, db


def files_to_transform(db):
    """Latest tracking row per lake path that is still 'landed' (not yet transformed)."""
    with db.cursor() as cur:
        # DISTINCT ON keeps the newest row per path; filter on status *after* that, so a
        # file whose newest row says 'transformed' isn't picked up again via an older 'landed' row.
        cur.execute(
            """
            select object_path, source, file_format from (
              select distinct on (object_path) object_path, source, file_format, status
              from ingestion.raw_file_tracking
              where bucket = %s
              order by object_path, status_updated_at desc
            ) latest
            where status = 'landed'
            order by object_path
            """,
            (LAKE_BUCKET,),
        )
        return [{"path": p, "source": s, "format": f} for p, s, f in cur.fetchall()]


def download(s3, path):
    return s3.get_object(Bucket=LAKE_BUCKET, Key=path)["Body"].read()


def mark(db, path, status, error=None):
    now = datetime.now(timezone.utc)
    with db.cursor() as cur:
        cur.execute(
            """
            update ingestion.raw_file_tracking
               set status = %s, status_updated_at = %s, error_message = %s
             where bucket = %s and object_path = %s
            """,
            (status, now, error, LAKE_BUCKET, path),
        )
    db.commit()


# ===================================================================== step 3: parsers

# ---------- shared normalisers ----------

BRANDS = {
    "bmw": "BMW", "mercedes-benz": "Mercedes-Benz", "mercedes": "Mercedes-Benz", "benz": "Mercedes-Benz",
    "audi": "Audi", "porsche": "Porsche", "volvo": "Volvo", "volkswagen": "Volkswagen", "vw": "Volkswagen",
    "mini": "Mini", "land rover": "Land Rover",
}
FUELS = {"petrol": "petrol", "gasoline": "petrol", "benzin": "petrol", "diesel": "diesel",
         "hybrid": "hybrid", "phev": "phev", "electric": "electric", "ev": "electric"}

# Scrape gives Thai province names, the spreadsheets give English ones: unify on English
PROVINCES_TH = {
    "กรุงเทพมหานคร": "Bangkok", "นนทบุรี": "Nonthaburi", "ปทุมธานี": "Pathum Thani",
    "สมุทรปราการ": "Samut Prakan", "นครปฐม": "Nakhon Pathom", "ชลบุรี": "Chon Buri",
    "เชียงใหม่": "Chiang Mai", "ภูเก็ต": "Phuket", "ขอนแก่น": "Khon Kaen", "นครราชสีมา": "Nakhon Ratchasima",
    "ราชบุรี": "Ratchaburi", "อยุธยา": "Phra Nakhon Si Ayutthaya", "ระยอง": "Rayong",
}
# Different English spellings of the same province
PROVINCE_ALIASES = {"Chonburi": "Chon Buri", "Bkk": "Bangkok", "Ayutthaya": "Phra Nakhon Si Ayutthaya"}


def norm_brand(text):
    return BRANDS.get((text or "").strip().lower())


def norm_province(text):
    text = (text or "").strip()
    name = PROVINCES_TH.get(text, text.title() if text.isascii() else text)
    return PROVINCE_ALIASES.get(name, name) or None


def to_int(value):
    if value is None or value == "":
        return None
    try:
        return int(float(str(value).replace(",", "").strip()))
    except ValueError:
        return None


# ---------- 3a. one2car scrape JSON ----------
#
# extract.py scrapes every model of each brand in BRANDS (one2car's /<brand> pages) and stores
# each card as raw_lines plus the brand slug it was found under. The card's title line is
#
#   <year> <brand> <model words> [<litres>] [<chassis>] [(ปี <yy>-<yy>)] <trim>
#
#   2025 BMW 320d 2.0 G20 (ปี 19-26) M Sport Sedan
#   2005 Mercedes-Benz E200 Kompressor 1.8 W211 (ปี 03-09) Ele...      multi-word model
#   2023 Mercedes-Benz Maybach S580 3.0 W223 (ปี 21-28) e Prem...     prefix word
#   2023 BMW i4 G26 (ปี 22-29) eDrive35 M Sport Hatchback - 0....     EV: no litres
#   2020 Audi TT 2.0 (ปี 14-25) 45 TFSI Quattro S line Coupe -...     Audi: no chassis code
#   2026 Mercedes-Benz G450 3.0 W463 d SUV - AWD                       no generation years
#
# Long titles are cut with "..." by the site, so trim words at the end can be missing.

SCRAPE_BLACKLIST = ["ขายดาวน์", "เปลี่ยนสัญญา", "รถย้าย", "ชนหนัก", "ซาก"]
MIN_PRICE = 150_000  # anything lower on a card is a down payment / installment

BRAND_SLUGS = {"mercedes-benz": "Mercedes-Benz", "bmw": "BMW", "audi": "Audi", "porsche": "Porsche",
               "volvo": "Volvo", "volkswagen": "Volkswagen", "mini": "Mini", "land-rover": "Land Rover"}

TITLE_HEAD_RE = re.compile(r"^(?P<year>(19|20)\d{2})\s+(?P<brand>Mercedes-Benz|Land Rover|\S+)\s+(?P<rest>.+)$")
GENERATION_RE = re.compile(r"\(ปี\s*(?P<from>\d{2})\s*-\s*(?P<to>\d{2})\)")
LITRES_RE = re.compile(r"^\d\.\d$")
CHASSIS_RE = re.compile(r"^[A-Z]{1,2}\d{2,3}[A-Z]?$")   # G20, W213, U11, R171, F02 ...
KM_RANGE_RE = re.compile(r"^(\d+)\s*-\s*(\d+)\s*K\s*กม\.?$", re.IGNORECASE)
KM_EXACT_RE = re.compile(r"^([\d,]+)\s*กม\.?$")
PRICE_RE = re.compile(r"^([\d,]+)\s*บาท$")
LISTING_ID_RE = re.compile(r"/(\d+)/?$")

BODY_TYPES = [  # first match in the trim wins
    ("Convertible", "convertible"), ("Cabriolet", "convertible"), ("Roadster", "convertible"),
    ("Coupe", "coupe"), ("Gran Coupe", "sedan"), ("Sedan", "sedan"), ("Limousine", "sedan"),
    ("SUV", "suv"), ("Hatchback", "hatchback"), ("Sportback", "hatchback"), ("Touring", "wagon"),
    ("Estate", "wagon"), ("Wagon", "wagon"), ("Avant", "wagon"), ("Van", "van"), ("MPV", "van"),
    ("Pickup", "pickup"),
]


def two_digit_year(yy):
    """'95' -> 1995, '03' -> 2003, '31' -> 2031 (generation end years can be in the future)."""
    yy = int(yy)
    return 1900 + yy if yy > (THIS_YEAR % 100) + 10 else 2000 + yy


def split_title(rest):
    """Split the part after '<year> <brand>' into model, litres, chassis, generation and trim."""
    gen = GENERATION_RE.search(rest)
    if gen:
        head, trim = rest[:gen.start()].split(), rest[gen.end():]
    else:
        # No "(ปี ..)": the head ends at the last litres/chassis token, the rest is trim
        tokens = rest.split()
        cut = max((i for i, t in enumerate(tokens) if i > 0 and (LITRES_RE.match(t) or CHASSIS_RE.match(t))),
                  default=0)
        head, trim = tokens[:cut + 1], " ".join(tokens[cut + 1:])

    litres_at = next((i for i, t in enumerate(head) if LITRES_RE.match(t)), None)
    chassis_at = max((i for i, t in enumerate(head) if i > 0 and CHASSIS_RE.match(t)), default=None)
    model_end = min(i for i in (litres_at, chassis_at, len(head)) if i is not None)
    return {
        "model": " ".join(head[:model_end]) or (head[0] if head else None),
        "engine_litres": float(head[litres_at]) if litres_at is not None else None,
        "chassis_code": head[chassis_at].upper() if chassis_at is not None else None,
        "generation_start": two_digit_year(gen["from"]) if gen else None,
        "generation_end": two_digit_year(gen["to"]) if gen else None,
        "trim": trim.replace("...", "").strip(" -") or None,
    }


# Fuel is never on the card as its own field, so it is read from the badge and trim naming.
# Checked in order; the first rule that matches decides.
# Case matters: BMW's 330e is a plug-in but Mercedes' classic 190E/300E is not, so only the
# keyword parts are case-insensitive (?i:...).
FUEL_RULES = [
    ("phev",   r"^[iI]8\b"),                                                    # i8 is a plug-in, not an EV
    ("ev",     r"^(EQ[A-Z]|i\d|iX|e-tron)"),                                    # EQS450, i4, iX3, e-tron
    ("phev",   r"^\d{3}L?e\b|\b[sx]Drive\d{2}e\b|(?i:\bTFSI ?e\b|plug-in)"),    # 330e, 745Le, xDrive45e
    ("hybrid", r"(?i:activehybrid|\bhybrid\b)"),                                # ActiveHybrid 7, S300 BlueTEC Hybrid
    ("diesel", r"^\d{3}L?d\b|\b[sx]Drive\d{2}d\b|\bM\d{2}d\b|(?i:\b(CDI|BlueTEC|TDI|CRDi)\b)|^\d{3}(TD|CD|D)\b"),
    ("diesel", r"(?i:^(vito|sprinter)\b)"),                                     # Thai-market vans are diesel
    ("petrol", r"^\d{3}L?i|^\d{3}iL|\b[sx]Drive\d{2}i\b|(?i:\b(CGI|TFSI|TSI|FSI|Kompressor)\b)"),
    ("petrol", r"^(AMG )?[A-Z]{1,3}\d{2}\b|^(M\d|XM|Z\d)|^X\d M( Competition)?( SUV|$| -)"),  # AMG 43/63, M cars
    ("petrol", r"^(GT\b|RS|S\d\b|TTS?\b|R8\b)"),                                # AMG GT, Audi RS/S/TT/R8
    ("petrol", r"^\d{3}(S|SE|SEL|SEC|SL|CE|TE|E)\b"),                           # classic Mercedes: 190E, 500SEL
]
FUEL_RULES = [(fuel, re.compile(rx)) for fuel, rx in FUEL_RULES]


def guess_fuel(brand, model, trim):
    # Mercedes writes the fuel as its own word right after the badge: "C220 d", "E300 e", "E300 de"
    first_trim_word = (trim or "").split(" ")[0]
    if first_trim_word in ("e", "de"):
        return "phev"
    if first_trim_word == "d":
        return "diesel"
    text = f"{model} {trim or ''}".strip()
    for fuel, rx in FUEL_RULES:
        if rx.search(text):
            return fuel
    # Mercedes always marks diesels (d / CDI / BlueTEC) and plug-ins (e), so a plain
    # numbered Mercedes badge (C200, E300, GLC250) is petrol.
    if brand == "Mercedes-Benz" and re.match(r"^(Maybach )?[A-Z]{1,3}\d{3}\b", model):
        return "petrol"
    return None  # don't invent it; load.py reports these


def guess_body_type(trim):
    for word, body in BODY_TYPES:
        if re.search(rf"\b{word}\b", trim or "", re.IGNORECASE):
            return body
    return None


def parse_scrape_json(data, path):
    payload = json.loads(data)
    scraped_at = payload.get("extracted_at")
    rows, rejects = [], Counter()

    for card in payload.get("listings", []):
        lines = [l.strip() for l in card.get("raw_lines", []) if l and l.strip()]
        blob = " ".join(lines)
        if any(w in blob for w in SCRAPE_BLACKLIST):
            rejects["blacklisted"] += 1
            continue

        head = next((m for l in lines if (m := TITLE_HEAD_RE.match(l))
                     and (norm_brand(m["brand"]) or m["brand"].lower() == card.get("brand"))), None)
        brand = (norm_brand(head["brand"]) if head else None) or BRAND_SLUGS.get(card.get("brand"))
        if not head or not brand:
            rejects["no_title_or_not_euro"] += 1
            continue
        title = split_title(head["rest"])

        km_low = km_high = None
        for l in lines:
            if m := KM_RANGE_RE.match(l):
                km_low, km_high = int(m[1]) * 1000, int(m[2]) * 1000
                break
            if m := KM_EXACT_RE.match(l):
                km_low = km_high = int(m[1].replace(",", ""))
                break

        prices = [int(m[1].replace(",", "")) for l in lines if (m := PRICE_RE.match(l))]
        prices = [p for p in prices if p >= MIN_PRICE]

        province = None
        for i, l in enumerate(lines):
            if l.startswith("เกียร์") and i + 1 < len(lines):
                province = lines[i + 1]
                break

        url = (card.get("url") or "").split("?")[0]
        id_match = LISTING_ID_RE.search(url)

        rows.append({
            "source": "one2car",
            "source_listing_id": id_match[1] if id_match else None,
            "listing_date": (scraped_at or "")[:10] or None,
            "brand": brand,
            "model": title["model"],
            "trim": title["trim"],
            "chassis_code": title["chassis_code"],      # None for most Audi titles
            "generation_start": title["generation_start"],
            "generation_end": title["generation_end"],
            "body_type": guess_body_type(title["trim"]),
            "engine_code": None,                        # one2car titles don't carry it
            "engine_litres": title["engine_litres"],    # None for EVs
            "fuel": guess_fuel(brand, title["model"], title["trim"]),
            "year": int(head["year"]),
            "mileage_km_low": km_low,
            "mileage_km_high": km_high,
            "price_thb": prices[-1] if prices else None,
            "province": norm_province(province),
            "seller_type": "dealer" if "รถดีลเลอร์" in lines else "private",
            "url": url,
        })
    return {"listings": rows}, rejects


# ---------- 3b. shared-drive sales spreadsheet (.xlsx, read with stdlib) ----------

NS = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}


def read_xlsx_first_sheet(data):
    """Return the first worksheet as a list of row lists. Handles shared + inline strings and numbers."""
    z = zipfile.ZipFile(io.BytesIO(data))
    shared = []
    if "xl/sharedStrings.xml" in z.namelist():
        root = ET.fromstring(z.read("xl/sharedStrings.xml"))
        shared = ["".join(t.text or "" for t in si.iter(f"{{{NS['m']}}}t")) for si in root.findall("m:si", NS)]

    sheet = sorted(n for n in z.namelist() if n.startswith("xl/worksheets/sheet"))[0]
    root = ET.fromstring(z.read(sheet))
    out = []
    for row in root.iter(f"{{{NS['m']}}}row"):
        cells = {}
        for c in row.findall("m:c", NS):
            col = re.match(r"[A-Z]+", c.get("r"))[0]
            idx = 0
            for ch in col:
                idx = idx * 26 + (ord(ch) - 64)
            kind = c.get("t")
            if kind == "inlineStr":
                value = "".join(t.text or "" for t in c.iter(f"{{{NS['m']}}}t"))
            elif kind == "s":
                value = shared[int(c.find("m:v", NS).text)]
            else:
                v = c.find("m:v", NS)
                value = v.text if v is not None else None
            cells[idx - 1] = value
        out.append([cells.get(i) for i in range(max(cells) + 1)] if cells else [])
    return out


ENGINE_RE = re.compile(r"^(?P<litres>\d\.\d)\s+(?P<fuel>\w+)\s+(?P<code>\S+)$")  # "2.0 Diesel B47"


def parse_sales_xlsx(data, path):
    table = read_xlsx_first_sheet(data)
    header = [str(h).strip().lower() for h in table[0]]
    rows, rejects = [], Counter()

    for raw in table[1:]:
        r = dict(zip(header, raw))
        if not any(raw):
            continue
        eng = ENGINE_RE.match((r.get("engine") or "").strip())
        brand = norm_brand(r.get("brand"))
        if not brand:
            rejects["not_euro_brand"] += 1
            continue
        km = to_int(r.get("mileage_km"))
        rows.append({
            "source": "shared_drive",
            "source_listing_id": None,
            "listing_date": (r.get("listing_date") or "")[:10] or None,
            "brand": brand,
            "model": (r.get("model") or "").strip() or None,
            "trim": None,
            "chassis_code": (r.get("chassis") or "").strip().upper() or None,
            "generation_start": None,
            "generation_end": None,
            "body_type": None,
            "engine_code": eng["code"].upper() if eng else None,
            "engine_litres": float(eng["litres"]) if eng else None,
            "fuel": FUELS.get(eng["fuel"].lower()) if eng else None,
            "year": to_int(r.get("year")),
            "mileage_km_low": km,
            "mileage_km_high": km,
            "price_thb": to_int(r.get("price_thb")),
            "province": norm_province(r.get("province")),
            "seller_type": None,
            "url": None,
            "is_placeholder": "placeholder" in (r.get("notes") or "").lower(),
        })
    return {"listings": rows}, rejects


# ---------- 3c. shared-drive parts price CSV ----------

GRADES = {"oem": "OEM", "oe supplier": "OES", "oes": "OES", "aftermarket": "Aftermarket"}


def parse_parts_csv(data, path):
    text = data.decode("utf-8-sig")  # -sig strips the BOM Excel likes to add
    rows, rejects = [], Counter()
    for r in csv.DictReader(io.StringIO(text)):
        part = (r.get("part_name") or "").strip()
        engine = (r.get("engine_code") or "").strip().upper()
        price, labour = to_int(r.get("part_price_thb")), to_int(r.get("labour_thb"))
        if not (part and engine and price is not None):
            rejects["incomplete"] += 1
            continue
        rows.append({
            "part_name": part[0].upper() + part[1:],
            "engine_code": engine,
            "part_grade": GRADES.get((r.get("part_grade") or "").strip().lower(), "Unknown"),
            "part_price_thb": price,
            "labour_thb": labour or 0,
            "total_thb": price + (labour or 0),
            "is_placeholder": "placeholder" in (r.get("notes") or "").lower(),
        })
    return {"parts": rows}, rejects


# ---------- router ----------

def pick_parser(path):
    p = PurePosixPath(path)
    ext = p.suffix.lower()
    if p.parts[0] == "scrape_team" and ext == ".json":
        return parse_scrape_json
    if p.parts[0] == "shared_drive" and "sales" in p.parts and ext == ".xlsx":
        return parse_sales_xlsx
    if p.parts[0] == "shared_drive" and "parts" in p.parts and ext == ".csv":
        return parse_parts_csv
    return None


# ===================================================================== step 4-5: clean + dedupe


def valid_listing(r):
    # A chassis code or the generation years are needed to place the car (Audi titles have no code)
    if not all([r["brand"], r["model"], r["year"], r["price_thb"]]) or \
            not (r["chassis_code"] or r["generation_start"]):
        return "incomplete"
    if not (1950 <= r["year"] <= THIS_YEAR + 1):  # one2car has classics (190E, 280CE...)
        return "bad_year"
    if not (MIN_PRICE <= r["price_thb"] <= 30_000_000):
        return "bad_price"
    if r["mileage_km_low"] is not None and r["mileage_km_low"] > 1_000_000:
        return "bad_mileage"
    return None


def listing_key(r):
    # Scraped cards have a stable site id. Spreadsheet rows don't, so hash their facts.
    if r["source_listing_id"]:
        return f"{r['source']}:{r['source_listing_id']}"
    facts = "|".join(str(r[k]) for k in ("brand", "model", "chassis_code", "year",
                                          "mileage_km_low", "price_thb", "province", "listing_date"))
    return f"{r['source']}:{hashlib.sha1(facts.encode()).hexdigest()[:16]}"


def dedupe(rows, key, rejects):
    seen, out = set(), []
    for r in rows:
        k = key(r)
        if k in seen:
            rejects["duplicate"] += 1
            continue
        seen.add(k)
        out.append(r)
    return out


# ===================================================================== step 6: aggregate

def listing_stats(listings):
    groups = {}
    for r in listings:
        groups.setdefault((r["brand"], r["model"], r["chassis_code"], r["year"]), []).append(r)
    out = []
    # key=str: chassis_code can be None (Audi), and None can't be compared with str
    for (brand, model, chassis, year), cars in sorted(groups.items(), key=lambda kv: str(kv[0])):
        prices = [c["price_thb"] for c in cars]
        kms = [(c["mileage_km_low"] + c["mileage_km_high"]) / 2 for c in cars if c["mileage_km_low"] is not None]
        out.append({
            "brand": brand, "model": model, "chassis_code": chassis, "model_year": year,
            "median_price_thb": int(statistics.median(prices)),
            "min_price_thb": min(prices), "max_price_thb": max(prices),
            "avg_mileage_km": int(statistics.mean(kms)) if kms else None,
            "sample_size": len(cars),
            "sources": sorted({c["source"] for c in cars}),
        })
    return out


def parts_stats(parts):
    groups = {}
    for r in parts:
        groups.setdefault((r["engine_code"], r["part_name"], r["part_grade"]), []).append(r["total_thb"])
    return [
        {"engine_code": e, "part_name": p, "part_grade": g,
         "median_total_thb": int(statistics.median(t)), "min_total_thb": min(t), "max_total_thb": max(t),
         "quotes": len(t)}
        for (e, p, g), t in sorted(groups.items())
    ]


# ===================================================================== driver

def upload_silver(s3, dataset, rows, run_ts):
    """Write one dataset to cleandata/<dataset>/<YYYY-MM-DD>/<dataset>_<run timestamp>.json

    Dated folders mirror the bronze layout in rawdata. The timestamp in the file name means a
    second run on the same day adds a new file instead of overwriting the first run's rows.
    """
    key = f"{dataset}/{run_ts:%Y-%m-%d}/{dataset}_{run_ts:%Y%m%dT%H%M%SZ}.json"
    s3.put_object(
        Bucket=CLEAN_BUCKET,
        Key=key,
        Body=json.dumps(rows, ensure_ascii=False, indent=2).encode("utf-8"),
        ContentType="application/json",
    )
    return key


def run(env_path, update_tracking=False):
    s3, db = connect(env_path)
    run_ts = datetime.now(timezone.utc)  # one timestamp for the whole run
    listings, parts = [], []
    rejects = Counter()
    file_report = []
    parsed_ok = []  # lake paths to mark 'transformed' once silver is safely written
    written = []

    try:
        work = files_to_transform(db)
        print(f"{len(work)} landed file(s) to transform")

        for f in work:
            parser = pick_parser(f["path"])
            if parser is None:
                file_report.append((f["path"], "skipped", "no parser for this path"))
                continue
            try:
                result, file_rejects = parser(download(s3, f["path"]), f["path"])
            except Exception as exc:  # one bad file must not stop the run
                file_report.append((f["path"], "failed", repr(exc)))
                if update_tracking:
                    mark(db, f["path"], "failed", repr(exc)[:500])
                continue

            for r in result.get("listings", []):
                r["lake_path"] = f["path"]
                if reason := valid_listing(r):
                    rejects[reason] += 1
                else:
                    listings.append(r)
            for r in result.get("parts", []):
                r["lake_path"] = f["path"]
                parts.append(r)

            rejects.update(file_rejects)
            n = len(result.get("listings", [])) + len(result.get("parts", []))
            file_report.append((f["path"], "ok", f"{n} rows"))
            parsed_ok.append(f["path"])

        listings = dedupe(listings, listing_key, rejects)
        parts = dedupe(parts, lambda r: (r["part_name"], r["engine_code"], r["part_grade"],
                                         r["part_price_thb"], r["labour_thb"]), rejects)
        for r in listings + parts:
            r["transformed_at"] = run_ts.isoformat()

        outputs = {
            "used_car_listings": listings,
            "used_car_price_stats": listing_stats(listings),
            "parts_prices": parts,
            "parts_price_stats": parts_stats(parts),
        }
        for dataset, rows in outputs.items():
            if rows:  # an empty run writes nothing rather than empty files
                written.append((len(rows), upload_silver(s3, dataset, rows, run_ts)))

        # Only now is it safe to call these raw files done: if an upload above had
        # failed, they stay 'landed' and the next run picks them up again.
        if update_tracking:
            for path in parsed_ok:
                mark(db, path, "transformed")
    finally:
        db.close()

    print("\nPer file:")
    for path, status, note in file_report:
        print(f"  [{status:7}] {path}  ({note})")
    print(f"\nRejected rows: {dict(rejects) or 'none'}")
    for n, key in written:
        print(f"Wrote {n:4} rows -> s3://{CLEAN_BUCKET}/{key}")
    if not written:
        print("Nothing to write.")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--env", dest="env_path", default=str(DEFAULT_ENV), help="path to the .env (default: etl/.env)")
    ap.add_argument("--update-tracking", action="store_true",
                    help="set raw_file_tracking.status to transformed/failed (off by default)")
    a = ap.parse_args()
    run(a.env_path, a.update_tracking)
