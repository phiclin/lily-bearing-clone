#!/usr/bin/env python3
"""
Download missing HTML pages from www.lily-bearing.com using cloudscraper.
Handles Cloudflare protection and rate limiting.
"""
import os, sys, re, time, random
import cloudscraper
from urllib.parse import urljoin, urlparse

PROJECT = "/Users/phiclin/Phiclin_Data/_NewMa/lily-bearing-clone"
BASE_URL = "https://www.lily-bearing.com"

scraper = cloudscraper.create_scraper(
    browser={
        'browser': 'chrome',
        'platform': 'windows',
        'desktop': True,
        'version': '131.0.0.0',
    }
)

# Track existing files for path resolution
existing_files = set()
for root, dirs, files in os.walk(PROJECT):
    if '.git' in root: continue
    for f in files:
        rel = os.path.relpath(os.path.join(root, f), PROJECT)
        existing_files.add(rel)

session_stats = {'downloaded': 0, 'skipped': 0, 'failed': 0, 'errors': []}

def download_page(url_path):
    """Download a page if it doesn't already exist."""
    # url_path like "about-us.html" or "product/aerospace/airframe-control-ball-bearings.html"
    full_path = os.path.join(PROJECT, url_path)
    dir_name = os.path.dirname(full_path)

    if os.path.exists(full_path):
        session_stats['skipped'] += 1
        return True

    os.makedirs(dir_name, exist_ok=True)

    page_url = f"{BASE_URL}/{url_path}"
    if url_path.endswith('.html'):
        page_url_alt = f"{BASE_URL}/{url_path[:-5]}"
    else:
        page_url_alt = None

    for attempt in range(3):
        try:
            resp = scraper.get(page_url, timeout=30, allow_redirects=True)
            if resp.status_code == 200:
                html = resp.text
                # Fix asset paths in the downloaded content
                html = localize_paths(html, url_path)
                with open(full_path, 'w', encoding='utf-8') as f:
                    f.write(html)
                session_stats['downloaded'] += 1
                print(f"  ✓ {url_path}")
                return True
            elif resp.status_code == 429 and attempt < 2:
                wait = (attempt + 1) * random.uniform(5, 15)
                print(f"  ⏳ 429 on {url_path}, waiting {wait:.0f}s...")
                time.sleep(wait)
            elif resp.status_code == 404 and page_url_alt:
                # Try without .html extension (clean URL)
                page_url = page_url_alt
                page_url_alt = None
                continue
            elif resp.status_code == 404:
                # Try other URL patterns
                session_stats['failed'] += 1
                session_stats['errors'].append(f"404: {page_url}")
                print(f"  ✗ 404 {url_path}")
                return False
            else:
                session_stats['failed'] += 1
                session_stats['errors'].append(f"{resp.status_code}: {page_url}")
                print(f"  ✗ {resp.status_code} {url_path}")
                return False
        except Exception as e:
            if attempt < 2:
                time.sleep(random.uniform(3, 8))
                continue
            session_stats['failed'] += 1
            session_stats['errors'].append(f"Error: {url_path} - {e}")
            print(f"  ✗ Error {url_path}: {e}")
            return False

    return False

def localize_paths(html, current_path):
    """Convert absolute URLs and external CDN URLs to local paths."""
    depth = current_path.count('/')
    prefix = '../' * depth if depth > 0 else ''

    # Replace root-relative paths to original domain
    html = re.sub(
        r'(?:https?:)?//(?:www\.)?lily-bearing\.com/',
        '/',
        html
    )

    # Replace CDN paths
    # Images from CDN
    cdn_domains = [
        r'img-nx\.lily-bearing\.com',
        r'imgl\.lily-bearing\.com',
        r'image\.lily-bearing\.com',
        r'img1\.lily-bearing\.com',
        r'images\.lily-bearing\.com',
    ]
    for domain in cdn_domains:
        html = re.sub(
            rf'(?:https?:)?//{domain}/',
            '/',
            html
        )

    return html

# Priority pages to download - ordered by importance
PRIORITY_PAGES = [
    # Top-level pages
    "about-us.html",
    "contact-us.html",
    "resources.html",
    "product.html",
    "request-a-quote.html",

    # Product category pages
    "product/accessories.html",
    "product/aerospace.html",
    "product/ball-bearing.html",
    "product/cam-followers.html",
    "product/ceramic-bearing.html",
    "product/combined-bearings.html",
    "product/custom-bearings.html",
    "product/custom-fastener.html",
    "product/fastening-and-joining.html",
    "product/gears.html",
    "product/gse-and-tools.html",
    "product/linear-guides.html",
    "product/mounted-bearings.html",
    "product/needle-bearing-03.html",
    "product/o-rings.html",
    "product/pulleys.html",
    "product/roller-bearings.html",
    "product/slewing-drivers.html",
    "product/spring.html",
    "product/washers.html",
    "product/wire-race-bearing.html",

    # About-us subpages
    "about-us/about-lily-bearings.html",
    "about-us/why-lily.html",
    "about-us/distributor.html",
    "about-us/affiliations.html",
    "about-us/public-benefit.html",
    "about-us/careers.html",
    "about-us/banking-detail.html",
    "about-us/case-studies.html",
]

print("=" * 60)
print("Downloading priority missing pages...")
print("=" * 60)

for i, page in enumerate(PRIORITY_PAGES):
    print(f"[{i+1}/{len(PRIORITY_PAGES)}] {page}")
    download_page(page)
    # Rate limit: small delay between requests
    if i < len(PRIORITY_PAGES) - 1:
        time.sleep(random.uniform(1, 3))

print(f"\n{'='*60}")
print(f"Priority download complete!")
print(f"Downloaded: {session_stats['downloaded']}")
print(f"Skipped (already exist): {session_stats['skipped']}")
print(f"Failed: {session_stats['failed']}")

if session_stats['errors']:
    print(f"\nErrors ({len(session_stats['errors'])}):")
    for e in session_stats['errors'][:20]:
        print(f"  {e}")

# Save state for next batch
state = {
    'downloaded': session_stats['downloaded'],
    'failed': session_stats['failed'],
    'errors': session_stats['errors'][:50],
}
with open(os.path.join(PROJECT, '.download_state.json'), 'w') as f:
    json.dump(state, f, indent=2)
