import json
import os
import re
import statistics
from datetime import datetime, timezone

INPUT_FILE = os.path.join("etl", "data", "raw_320d.json")
OUTPUT_FILE = os.path.join("etl", "data", "clean_320d.json")

# Reject down-payment traps, swapped cars, or heavy-accident listings
BLACKLIST_KEYWORDS = ["ขายดาวน์", "เปลี่ยนสัญญา", "รถย้าย", "ชนหนัก", "ซาก"]

# Default Thai market metadata per chassis so rows match your Supabase schema
CHASSIS_META = {
    "E90": {"variant_name": "320d SE / Sport", "engine_code": "N47", "year_start": 2008, "year_end": 2012, "new_car_price": 2799000},
    "F30": {"variant_name": "320d M Sport", "engine_code": "B47", "year_start": 2012, "year_end": 2019, "new_car_price": 2699000},
    "F34": {"variant_name": "320d Gran Turismo", "engine_code": "B47", "year_start": 2013, "year_end": 2020, "new_car_price": 2959000},
    "G20": {"variant_name": "320d M Sport", "engine_code": "B47", "year_start": 2019, "year_end": 2026, "new_car_price": 2699000},
}


def parse_mileage(lines: list[str]) -> int | None:
    for line in lines:
        # Case 1: Range like "155 - 160K กม."
        range_match = re.search(r"(\d+)\s*-\s*(\d+)\s*K\s*กม\.", line, re.IGNORECASE)
        if range_match:
            low, high = int(range_match.group(1)), int(range_match.group(2))
            return int(((low + high) / 2) * 1000)

        # Case 2: Exact integer like "49000 กม."
        exact_match = re.search(r"^(\d+)\s*กม\.", line)
        if exact_match:
            return int(exact_match.group(1))
    return None


def parse_price(lines: list[str]) -> int | None:
    matched_prices = []
    for line in lines:
        # Match standalone price lines like "1,059,000 บาท" (ignores "ราคาเฉลี่ย" lines)
        price_match = re.match(r"^([\d,]+)\s*บาท$", line.strip())
        if price_match:
            value = int(price_match.group(1).replace(",", ""))
            if value >= 150000:  # Ignore accidental down-payment numbers
                matched_prices.append(value)
    return matched_prices[-1] if matched_prices else None


def parse_title(lines: list[str]) -> tuple[int | None, str | None]:
    for line in lines:
        match = re.search(r"^(\d{4})\s+BMW\s+320d.*?\b(E90|F30|F34|G20)\b", line, re.IGNORECASE)
        if match:
            return int(match.group(1)), match.group(2).upper()
    return None, None


def transform():
    with open(INPUT_FILE, "r", encoding="utf-8") as f:
        raw_data = json.load(f)

    seen_urls = set()
    grouped_cars: dict[str, list[dict]] = {}
    skipped = {"duplicate": 0, "blacklisted": 0, "incomplete": 0}

    for item in raw_data.get("listings", []):
        # 1. Deduplicate by base URL (removes ?auc=true duplicates & showcase repeats)
        clean_url = item.get("url", "").split("?")[0]
        if clean_url in seen_urls:
            skipped["duplicate"] += 1
            continue
        seen_urls.add(clean_url)

        lines = item.get("raw_lines", [])
        full_blob = " ".join(lines)

        # 2. Filter out blacklisted keywords
        if any(bad_word in full_blob for bad_word in BLACKLIST_KEYWORDS):
            skipped["blacklisted"] += 1
            continue

        # 3. Extract structured fields
        year, chassis = parse_title(lines)
        price = parse_price(lines)
        mileage = parse_mileage(lines)

        if not (year and chassis and price and mileage):
            skipped["incomplete"] += 1
            continue

        grouped_cars.setdefault(chassis, []).append({
            "year": year,
            "price": price,
            "mileage": mileage,
            "url": clean_url,
        })

    # 4. Aggregate medians & averages per chassis code
    aggregated_rows = []
    synced_timestamp = datetime.now(timezone.utc).isoformat()

    for chassis, cars in sorted(grouped_cars.items()):
        prices = [c["price"] for c in cars]
        mileages = [c["mileage"] for c in cars]
        meta = CHASSIS_META[chassis]

        aggregated_rows.append({
            "brand": "BMW",
            "series": "3 Series",
            "chassis_code": chassis,
            "variant_name": meta["variant_name"],
            "engine_type": "DIESEL",
            "engine_code": meta["engine_code"],
            "year_start": meta["year_start"],
            "year_end": meta["year_end"],
            "new_car_price": meta["new_car_price"],
            "avg_used_price": int(statistics.median(prices)),  # Median resists price outliers
            "min_used_price": min(prices),
            "max_used_price": max(prices),
            "avg_mileage": int(statistics.mean(mileages)),
            "sample_size": len(cars),
            "last_synced_at": synced_timestamp,
        })

    os.makedirs(os.path.dirname(OUTPUT_FILE), exist_ok=True)
    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        json.dump(aggregated_rows, f, ensure_ascii=False, indent=2)

    print(f"Skipped -> Duplicates: {skipped['duplicate']}, Blacklisted: {skipped['blacklisted']}, Incomplete: {skipped['incomplete']}")
    print(f"Saved {len(aggregated_rows)} cleaned chassis groups to {OUTPUT_FILE}:\n")
    for row in aggregated_rows:
        print(
            f"  {row['chassis_code']} ({row['variant_name']}): "
            f"Median ฿{row['avg_used_price']:,} | "
            f"Range ฿{row['min_used_price']:,}-{row['max_used_price']:,} | "
            f"Avg Mileage {row['avg_mileage']:,} km (n={row['sample_size']})"
        )


if __name__ == "__main__":
    transform()