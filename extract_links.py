#!/usr/bin/env python3
"""Extract all internal links from local clone to find missing pages."""
import re, os, sys
from collections import defaultdict

PROJECT = "/Users/phiclin/Phiclin_Data/_NewMa/lily-bearing-clone"

# Collect all existing local files (relative paths)
existing = set()
for root, dirs, files in os.walk(PROJECT):
    if '.git' in root:
        continue
    for f in files:
        rel = os.path.relpath(os.path.join(root, f), PROJECT)
        existing.add(rel)

# Collect all links from all HTML files
all_links = defaultdict(set)  # source_file -> set of links
internal_links = set()

for root, dirs, files in os.walk(PROJECT):
    if '.git' in root:
        continue
    for f in files:
        if not f.endswith('.html'):
            continue
        fp = os.path.join(root, f)
        rel = os.path.relpath(fp, PROJECT)
        try:
            with open(fp, 'r', encoding='utf-8', errors='ignore') as fh:
                html = fh.read()
        except:
            continue

        # Find all href links
        for m in re.finditer(r'href=["\']([^"\']+)["\']', html):
            url = m.group(1)
            # Normalize: remove hash, query params
            url = url.split('#')[0].split('?')[0]
            if url and not url.startswith('http') and not url.startswith('//') and not url.startswith('mailto:') and not url.startswith('tel:'):
                # Normalize relative paths
                dir_part = os.path.dirname(rel)
                full = os.path.normpath(os.path.join(dir_part, url))
                if full and full != '.':
                    internal_links.add(full)
                    all_links[rel].add(full)

# Find broken links
broken = []
for link in sorted(internal_links):
    if link not in existing:
        broken.append(link)

print(f"Total existing files: {len(existing)}")
print(f"Total internal HTML links: {len(internal_links)}")
print(f"Broken/missing pages: {len(broken)}")
print()
print("=== MISSING PAGES ===")
for b in broken:
    print(b)
