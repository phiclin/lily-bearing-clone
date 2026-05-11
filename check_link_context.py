#!/usr/bin/env python3
"""Check what specific link patterns exist in the source HTML to understand the issue."""
import re, os

PROJECT = "/Users/phiclin/Phiclin_Data/_NewMa/lily-bearing-clone"

# Check specific URLs from index.html
with open(os.path.join(PROJECT, 'index.html'), 'r', encoding='utf-8', errors='ignore') as f:
    index_html = f.read()

# Find all links containing aerospace
for m in re.finditer(r'href=["\']([^"\']*aerospace[^"\']*)["\']', index_html):
    print(f"Found aerospace link: {m.group(0)}")
    # Show context
    start = max(0, m.start() - 100)
    end = min(len(index_html), m.end() + 100)
    print(f"Context: ...{index_html[start:end]}...")
    print()

print("=== Checking product page relative links ===")
# Check what about-us links look like in product pages
fp = os.path.join(PROJECT, 'product', 'polyurethane-roller-bearings.html')
if os.path.exists(fp):
    with open(fp, 'r', encoding='utf-8', errors='ignore') as f:
        html = f.read()
    for m in re.finditer(r'href=["\']([^"\']*about-us[^"\']*)["\']', html):
        print(f"Found about-us link: {m.group(0)}")
        start = max(0, m.start() - 150)
        end = min(len(html), m.end() + 150)
        print(f"Context: ...{html[start:end]}...")
        print()

# What about other footer links?
print("=== Footer/nav links from product page ===")
for m in re.finditer(r'href=["\']([^"\']*(?:about|contact|brand|resource)[^"\']*)["\']', html):
    print(f"Found: {m.group(0)}")
