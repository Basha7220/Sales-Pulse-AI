#!/bin/bash
set -e

echo "============================================"
echo "  SalesIQ - Enterprise Analytics Platform"
echo "  Setup Script"
echo "============================================"

echo "[1/3] Installing backend dependencies..."
cd backend && npm install && cd ..

echo "[2/3] Installing frontend dependencies..."
cd frontend && npm install && cd ..

echo "[3/3] Setup complete!"
echo ""
echo "============================================"
echo "  NEXT STEPS:"
echo "============================================"
echo ""
echo "  OPTION A - Docker (Recommended):"
echo "    docker-compose up --build"
echo "    Open: http://localhost:3000"
echo ""
echo "  OPTION B - Local Development:"
echo "    1. Ensure PostgreSQL is running with database 'salesdb'"
echo "    2. cd backend && npm run seed   (seeds test data)"
echo "    3. cd backend && npm run dev    (port 5000)"
echo "    4. cd frontend && npm run dev   (port 3000)"
echo "    5. cd ml-service && pip install -r requirements.txt"
echo "       uvicorn app.main:app --reload  (port 8000)"
echo ""
echo "  CREDENTIALS (after seed):"
echo "    Admin:       admin@salesplatform.com / Admin@12345"
echo "    Salesperson: ahmed.khan@salesplatform.com / Sales@123"
echo "============================================"
