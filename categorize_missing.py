#!/usr/bin/env python3
"""Categorize truly missing pages."""
import re, os

PROJECT = "/Users/phiclin/Phiclin_Data/_NewMa/lily-bearing-clone"

existing = set()
for root, dirs, files in os.walk(PROJECT):
    if '.git' in root: continue
    for f in files:
        rel = os.path.relpath(os.path.join(root, f), PROJECT)
        existing.add(rel)
        existing.add(os.path.splitext(rel)[0])  # without .html

# Collect truly missing links
internal_links = set()
link_sources = {}

for root, dirs, files in os.walk(PROJECT):
    if '.git' in root: continue
    for f in files:
        if not f.endswith('.html'): continue
        fp = os.path.join(root, f)
        rel = os.path.relpath(fp, PROJECT)
        try:
            with open(fp, 'r', encoding='utf-8', errors='ignore') as fh:
                html = fh.read()
        except: continue
        for m in re.finditer(r'href=["\']([^"\']+)["\']', html):
            url = m.group(1).split('#')[0].split('?')[0]
            if not url or url.startswith('http') or url.startswith('//') or url.startswith('mailto:') or url.startswith('tel:'):
                continue
            url = url.rstrip('/')
            dir_part = os.path.dirname(rel)
            full = os.path.normpath(os.path.join(dir_part, url))
            if full and full != '.' and full not in existing and full + '.html' not in existing and full + '/index.html' not in existing:
                internal_links.add(full)
                if full not in link_sources:
                    link_sources[full] = set()
                link_sources[full].add(rel)

# Categorize
categories = {
    'en_product': [],
    'en_other': [],
    'de-de': [],
    'es-mx': [],
    'pt-br': [],
    'zh-cn': [],
}

for link in sorted(internal_links):
    if link.startswith('de-de/'):
        categories['de-de'].append(link)
    elif link.startswith('es-mx/'):
        categories['es-mx'].append(link)
    elif link.startswith('pt-br/'):
        categories['pt-br'].append(link)
    elif link.startswith('zh-cn/'):
        categories['zh-cn'].append(link)
    elif link.startswith('product/') or link.startswith('products/'):
        categories['en_product'].append(link)
    else:
        categories['en_other'].append(link)

for cat, items in categories.items():
    print(f"{cat}: {len(items)}")

print()
print("=== English product pages missing ===")
for p in categories['en_product']:
    sources = link_sources.get(p, set())
    print(f"  {p}")
    for s in list(sources)[:2]:
        print(f"    <- {s}")

print()
print("=== English other pages missing ===")
for p in categories['en_other']:
    sources = link_sources.get(p, set())
    print(f"  {p}")
    for s in list(sources)[:2]:
        print(f"    <- {s}")
