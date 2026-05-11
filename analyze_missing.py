#!/usr/bin/env python3
"""Analyze which links are truly broken vs. just missing .html extension."""
import re, os
from collections import defaultdict

PROJECT = "/Users/phiclin/Phiclin_Data/_NewMa/lily-bearing-clone"

# Collect all existing local files (relative paths, without extension)
existing_noext = set()
existing_with_ext = set()
for root, dirs, files in os.walk(PROJECT):
    if '.git' in root:
        continue
    for f in files:
        rel = os.path.relpath(os.path.join(root, f), PROJECT)
        existing_with_ext.add(rel)
        # Also track without extension
        name, ext = os.path.splitext(rel)
        existing_noext.add(name)
        # If it's an index.html, the parent dir also counts
        if f == 'index.html':
            parent = os.path.dirname(rel)
            existing_noext.add(parent)

# Collect all links from HTML files
internal_links = set()
link_sources = defaultdict(set)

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
        for m in re.finditer(r'href=["\']([^"\']+)["\']', html):
            url = m.group(1)
            url = url.split('#')[0].split('?')[0]
            if not url or url.startswith('http') or url.startswith('//') or url.startswith('mailto:') or url.startswith('tel:'):
                continue
            # Remove trailing slash for normalization
            url = url.rstrip('/')
            dir_part = os.path.dirname(rel)
            full = os.path.normpath(os.path.join(dir_part, url))
            if full and full != '.':
                internal_links.add(full)
                link_sources[full].add(rel)

# Categorize missing links
truly_missing = []
handled_by_html = []
handled_by_dir_index = []
for link in sorted(internal_links):
    if link in existing_with_ext:
        continue  # exists exactly
    if link in existing_noext:
        continue  # exists without extension
    # Check if link + .html exists
    if link + '.html' in existing_with_ext:
        handled_by_html.append(link)
        continue
    # Check if link/index.html exists
    if link + '/index.html' in existing_with_ext:
        handled_by_dir_index.append(link)
        continue
    truly_missing.append(link)

print(f"Total internal links: {len(internal_links)}")
print(f"Exactly matched: {len(internal_links) - len(truly_missing) - len(handled_by_html) - len(handled_by_dir_index)}")
print(f"Handled by adding .html: {len(handled_by_html)}")
print(f"Handled by index.html: {len(handled_by_dir_index)}")
print(f"TRULY MISSING: {len(truly_missing)}")
print()

if truly_missing:
    print("=== TRULY MISSING PAGES ===")
    for b in truly_missing:
        sources = link_sources.get(b, set())
        print(f"  {b}")
        for s in list(sources)[:2]:
            print(f"    <- {s}")
