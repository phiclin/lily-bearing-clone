#!/bin/bash
echo "============================================"
echo "  LILY Bearing - Local Static Site"
echo "============================================"
echo ""
echo "Starting server at http://localhost:8080"
echo ""
cd "$(dirname "$0")"
python3 -m http.server 8080
