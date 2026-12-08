import json
import os
import random
import time
from datetime import datetime
from pathlib import Path
from urllib.parse import quote

import boto3
from botocore.config import Config
from dotenv import load_dotenv
from playwright.sync_api import sync_playwright, TimeoutError as PlaywrightTimeoutError

BASE_URL = "https://www.one2car.com/" + quote("รถ-สำหรับ-ขาย")
BRANDS = ["mercedes-benz", "bmw", "audi"]
MAX_PAGES_PER_BRAND = 500

OUTPUT_FILE = os.path.join("etl", "data", "raw_scrape.json")
PROFILE_DIR = os.path.join("etl", ".browser_profile")
SOURCE_BUCKET = "src-used-price-scrape-team"


def build_payload(raw_listings, pages_per_brand, scraped_at):
    return {
        "source": "one2car",
        "query": "Used " + " / ".join(BRANDS),
        "extracted_at": scraped_at.isoformat(),
        "pages_scraped": pages_per_brand,
        "total_extracted": len(raw_listings),
        "listings": raw_listings,
    }


def save_local(payload):
    os.makedirs(os.path.dirname(OUTPUT_FILE), exist_ok=True)
    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)


def upload_scrape(payload, scraped_at):
    load_dotenv(Path(__file__).resolve().parent.parent / ".env")

    s3 = boto3.client(
        "s3",
        endpoint_url=os.getenv("S3_ENDPOINT"),
        region_name=os.getenv("S3_REGION"),
        aws_access_key_id=os.getenv("S3_ACCESS_KEY_ID"),
        aws_secret_access_key=os.getenv("S3_SECRET_ACCESS_KEY"),
        config=Config(s3={"addressing_style": "path"}),
    )

    key = f"scraped_on_{scraped_at:%Y-%m-%d}/{scraped_at:%d-%m-%Y}_listings.json"
    body = json.dumps(payload, ensure_ascii=False, indent=2).encode("utf-8")
    s3.put_object(Bucket=SOURCE_BUCKET, Key=key, Body=body, ContentType="application/json")

    print(f"Uploaded to {SOURCE_BUCKET}/{key}")
    return key


def scrape_brand(page, brand, raw_listings, seen_urls):
    url = f"{BASE_URL}/{brand}"
    print(f"\n=== {brand}: loading {url}")
    page.goto(url, wait_until="domcontentloaded", timeout=30000)
    pages_done = 0

    for page_num in range(1, MAX_PAGES_PER_BRAND + 1):
        print("Waiting for listings (if a security check appears, tick it and the script will resume)...")
        try:
            page.locator("article").first.wait_for(state="visible", timeout=60000)
        except PlaywrightTimeoutError:
            print(f"{brand} p{page_num}: timed out after 60s. Page title: '{page.title()}'")
            break

        page.wait_for_timeout(1500)

        cards = page.locator("article").all()
        new_on_this_page = 0

        for card in cards:
            lines = [l.strip() for l in card.inner_text().splitlines() if l.strip()]
            link_el = card.locator("a").first
            href = link_el.get_attribute("href") if link_el.count() > 0 else ""
            base_url = href.split("?")[0] if href else ""

            if lines and base_url and base_url not in seen_urls:
                seen_urls.add(base_url)
                new_on_this_page += 1
                raw_listings.append({
                    "index": len(raw_listings) + 1,
                    "brand": brand,
                    "page": page_num,
                    "raw_lines": lines,
                    "url": href,
                })

        print(f"{brand} p{page_num}: {len(cards)} cards -> +{new_on_this_page} new (total {len(raw_listings)})")
        pages_done = page_num

        if new_on_this_page == 0:
            print(f"{brand}: no new listings, stopping.")
            break

        next_link = page.locator("a", has_text="ต่อไป").first
        next_href = next_link.get_attribute("href") if next_link.count() > 0 else None
        if not next_href or next_href.startswith("#"):
            print(f"{brand}: reached the final page.")
            break

        next_link.scroll_into_view_if_needed()
        delay = random.uniform(3.0, 5.5)
        print(f"Waiting {delay:.1f}s before page {page_num + 1}...")
        time.sleep(delay)
        next_link.click(force=True)

    return pages_done


def extract_car():
    scraped_at = datetime.now()
    os.makedirs(PROFILE_DIR, exist_ok=True)

    raw_listings = []
    seen_urls = set()
    pages_per_brand = {}

    with sync_playwright() as p:
        context = p.chromium.launch_persistent_context(
            user_data_dir=PROFILE_DIR,
            headless=False,
            args=["--disable-blink-features=AutomationControlled"],
            viewport={"width": 1280, "height": 800},
        )
        page = context.pages[0] if context.pages else context.new_page()

        try:
            for brand in BRANDS:
                pages_per_brand[brand] = scrape_brand(page, brand, raw_listings, seen_urls)
                # checkpoint after each brand so a crash doesn't lose everything
                save_local(build_payload(raw_listings, pages_per_brand, scraped_at))
                time.sleep(random.uniform(5, 10))
        finally:
            context.close()

    payload = build_payload(raw_listings, pages_per_brand, scraped_at)
    save_local(payload)
    print(f"\nSaved {len(raw_listings)} listings locally to {OUTPUT_FILE}")

    if raw_listings:
        upload_scrape(payload, scraped_at)
    else:
        print("Nothing scraped, skipping upload.")


if __name__ == "__main__":
    extract_car()