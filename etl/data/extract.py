import json
import os
import random
import time
from datetime import datetime
from playwright.sync_api import sync_playwright, TimeoutError as PlaywrightTimeoutError

START_URL = "https://www.one2car.com/%E0%B8%A3%E0%B8%96%E0%B8%A1%E0%B8%B7%E0%B8%AD%E0%B8%AA%E0%B8%AD%E0%B8%87-%E0%B8%AA%E0%B8%B3%E0%B8%AB%E0%B8%A3%E0%B8%B1%E0%B8%9A-%E0%B8%82%E0%B8%B2%E0%B8%A2/bmw/3-series/320d?page_size=26"
OUTPUT_FILE = os.path.join("etl", "data", "raw_320d.json")
PROFILE_DIR = os.path.join("etl", ".browser_profile")
MAX_PAGES = 10


def extract_bmw_320d():
    print("Opening persistent browser to scrape all pages of BMW 320d...")
    os.makedirs(PROFILE_DIR, exist_ok=True)

    raw_listings = []
    seen_urls = set()
    pages_completed = 0

    with sync_playwright() as p:
        # Persistent context saves your security clearance cookies across pages & runs
        context = p.chromium.launch_persistent_context(
            user_data_dir=PROFILE_DIR,
            headless=False,
            args=["--disable-blink-features=AutomationControlled"],
            viewport={"width": 1280, "height": 800},
        )
        page = context.pages[0] if context.pages else context.new_page()

        print(f"\nLoading Page 1...")
        page.goto(START_URL, wait_until="domcontentloaded", timeout=30000)

        for page_num in range(1, MAX_PAGES + 1):
            print("Waiting for listings (if a security check appears, tick it and the script will resume automatically)...")
            try:
                # 60s timeout gives you plenty of time to solve a security check if one pops up
                page.locator("article").first.wait_for(state="visible", timeout=60000)
            except PlaywrightTimeoutError:
                print(f"Page {page_num}: Timed out after 60s. Page title: '{page.title()}'")
                break

            page.wait_for_timeout(1500)

            cards = page.locator("article").all()
            new_on_this_page = 0

            for card in cards:
                full_text = card.inner_text().strip()
                lines = [line.strip() for line in full_text.splitlines() if line.strip()]

                link_el = card.locator("a").first
                href = link_el.get_attribute("href") if link_el.count() > 0 else ""
                base_url = href.split("?")[0] if href else ""

                if lines and base_url and base_url not in seen_urls:
                    seen_urls.add(base_url)
                    new_on_this_page += 1
                    raw_listings.append({
                        "index": len(raw_listings) + 1,
                        "page": page_num,
                        "raw_lines": lines,
                        "url": href,
                    })

            print(f"Page {page_num}: found {len(cards)} cards -> saved {new_on_this_page} new unique listings (Total: {len(raw_listings)})")
            pages_completed = page_num

            if new_on_this_page == 0:
                print("No new unique listings found. Stopping.")
                break

            # Find "ต่อไป ›" link and check that it still has a real URL
            next_link = page.locator("a", has_text="ต่อไป").first
            next_href = next_link.get_attribute("href") if next_link.count() > 0 else None

            if not next_href or next_href.startswith("#"):
                print("Reached the final page.")
                break

            # Scroll down like a human, pause, and click the next link naturally
            next_link.scroll_into_view_if_needed()
            delay = random.uniform(3.0, 5.5)
            print(f"Waiting {delay:.1f}s before clicking to Page {page_num + 1}...")
            time.sleep(delay)

            next_link.click(force=True)

        context.close()

    os.makedirs(os.path.dirname(OUTPUT_FILE), exist_ok=True)
    payload = {
        "source": "one2car",
        "query": "BMW 320d",
        "extracted_at": datetime.now().isoformat(),
        "pages_scraped": pages_completed,
        "total_extracted": len(raw_listings),
        "listings": raw_listings,
    }

    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)

    print(f"\nDone! Saved {len(raw_listings)} unique listings across {pages_completed} pages to {OUTPUT_FILE}")


if __name__ == "__main__":
    extract_bmw_320d()