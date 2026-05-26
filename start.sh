#!/bin/bash
set -e

# Always run relative to the script's location
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "🚀 Starting InvoiceFlow..."
echo "   Project dir: $SCRIPT_DIR"

# Backend
cd "$SCRIPT_DIR/backend"
pip install fastapi uvicorn sqlalchemy pydantic python-dateutil --break-system-packages -q
uvicorn main:app --reload --port 8000 &
BACKEND_PID=$!

# Frontend
cd "$SCRIPT_DIR/frontend"
npm install --silent
npm run dev &
FRONTEND_PID=$!

echo ""
echo "✅ InvoiceFlow is running!"
echo "   Frontend → http://localhost:3000"
echo "   Backend  → http://localhost:8000"
echo "   API docs → http://localhost:8000/docs"
echo ""
echo "Press Ctrl+C to stop."

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null" EXIT
wait