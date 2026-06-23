# SalesIQ — Enterprise Salesperson Analytics Platform

<div align="center">

![SalesIQ](https://img.shields.io/badge/SalesIQ-Enterprise%20Analytics-3b82f6?style=for-the-badge)
![Node.js](https://img.shields.io/badge/Node.js-20-green?style=for-the-badge&logo=node.js)
![React](https://img.shields.io/badge/React-18-blue?style=for-the-badge&logo=react)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-blue?style=for-the-badge&logo=postgresql)
![Python](https://img.shields.io/badge/Python-3.11-yellow?style=for-the-badge&logo=python)
![Docker](https://img.shields.io/badge/Docker-Compose-blue?style=for-the-badge&logo=docker)

**A fully functional enterprise-grade sales analytics platform with real-time KPIs, ML forecasting, AI insights, leaderboards, and complete business logic.**

</div>

---

## Architecture

```
┌─────────────┐    ┌──────────────────┐    ┌─────────────┐
│   Frontend   │    │  Backend (Node)   │    │  ML Service  │
│  React+Vite  │◄──►│  Express+Socket   │◄──►│  FastAPI+ML  │
│   Port 3000  │    │    Port 5000      │    │   Port 8000  │
└─────────────┘    └──────────────────┘    └─────────────┘
                            │
                   ┌────────▼────────┐
                   │   PostgreSQL 16  │
                   │    Port 5432     │
                   └─────────────────┘
```

## Features

| Module | Description |
|---|---|
| **Real-time Dashboard** | KPIs update via WebSocket on every sale/lead/target change |
| **KPI Engine** | Revenue, conversion rate, target achievement, avg deal size, retention |
| **Leaderboard** | Composite ranking (revenue 40% + conversion 30% + target 30%) |
| **Lead Pipeline** | 8-stage funnel with live funnel analytics |
| **Sales Management** | Full CRUD with RBAC, CSV/Excel import |
| **Attendance System** | Check-in/out, working hours, overtime, productivity report |
| **Target Management** | Monthly/quarterly/yearly targets with live achievement % |
| **Incentive Engine** | 4-tier commission (0/2/5/10%) auto-calculated |
| **Customer Analytics** | CLV, churn rate, retention, segment breakdown |
| **AI Insights** | 6 types of plain-English insights from live DB data |
| **ML Forecasting** | Linear Regression + Random Forest + XGBoost + Prophet ensemble |
| **Report Generator** | PDF (styled), Excel (multi-sheet), CSV export |
| **Data Import** | CSV/Excel upload with validation, dedup, cleaning |
| **Audit Logs** | Every mutating action logged with old/new values |
| **RBAC** | Admin, Regional Manager, Team Lead, Salesperson roles |
| **Security** | JWT, bcrypt, rate limiting, SQL injection protection |

## Quick Start

### Option A: Docker (Recommended)

```bash
# 1. Clone and enter directory
cd "sales person analysis"

# 2. Copy env file
copy .env.example .env

# 3. Start all services
docker-compose up --build

# 4. Seed the database (in a new terminal)
docker-compose exec backend npm run seed

# 5. Open browser
start http://localhost:3000
```

### Option B: Local Development

**Prerequisites:** Node.js 20+, PostgreSQL 16, Python 3.11+

```bash
# 1. Setup environment
copy .env.example backend\.env
# Edit backend\.env with your PostgreSQL credentials

# 2. Install dependencies
setup.bat      # Windows
# OR
bash setup.sh  # Linux/Mac

# 3. Start PostgreSQL and run migrations + seed
cd backend
npm run migrate
npm run seed

# 4. Start backend (Terminal 1)
cd backend
npm run dev

# 5. Start frontend (Terminal 2)
cd frontend
npm run dev

# 6. Start ML service (Terminal 3) — optional
cd ml-service
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

## Login Credentials

After seeding the database:

| Role | Email | Password |
|---|---|---|
| Admin | `admin@salesplatform.com` | `Admin@12345` |
| Salesperson | `ahmed.khan@salesplatform.com` | `Sales@123` |
| Manager | `manager.north@salesplatform.com` | `Manager@123` |

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/login` | Login |
| `POST` | `/api/auth/register` | Register user |
| `GET` | `/api/dashboard` | KPIs + insights |
| `GET` | `/api/dashboard/revenue-trend` | 12-month trend |
| `GET` | `/api/dashboard/funnel` | Lead funnel stages |
| `GET/POST` | `/api/sales` | Sales CRUD |
| `GET/POST` | `/api/leads` | Leads CRUD |
| `GET` | `/api/leads/funnel` | Funnel analytics |
| `POST` | `/api/attendance/checkin` | Check in |
| `POST` | `/api/attendance/checkout` | Check out |
| `GET` | `/api/attendance/report/:id` | Productivity report |
| `GET/POST` | `/api/targets` | Targets CRUD |
| `GET` | `/api/leaderboard` | Ranked leaderboard |
| `GET` | `/api/incentive` | Commission records |
| `POST` | `/api/incentive/calculate` | Recalculate all commissions |
| `GET` | `/api/customers/analytics` | Customer KPIs |
| `GET` | `/api/forecast/revenue` | Revenue forecast |
| `POST` | `/api/forecast/retrain` | Retrain ML models |
| `GET` | `/api/reports/pdf` | Download PDF |
| `GET` | `/api/reports/excel` | Download Excel |
| `GET` | `/api/reports/csv` | Download CSV |
| `POST` | `/api/upload/sales` | Import sales CSV/Excel |
| `POST` | `/api/upload/leads` | Import leads CSV/Excel |
| `GET` | `/api/insights` | AI-generated insights |
| `GET` | `/api/audit` | Audit logs (admin only) |

## CSV Import Format

### Sales Template
```
amount,saleDate,product,category,region,salesperson,customer,company,dealSize,status
5000,2024-01-15,Enterprise Suite,Software,North,Ahmed Khan,Acme Corp,Acme Inc,large,completed
```

### Leads Template
```
name,email,company,source,status,estimatedValue,region,priority,salesperson
John Doe,john@acme.com,Acme Corp,website,new,15000,North,high,Ahmed Khan
```

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite 5, Recharts, Socket.io-client |
| Styling | Vanilla CSS (custom design system) |
| Backend | Node.js 20, Express 4, Socket.io 4 |
| ORM | Sequelize 6 |
| Database | PostgreSQL 16 |
| Auth | JWT + bcrypt |
| ML Service | Python 3.11, FastAPI, scikit-learn, XGBoost, Prophet |
| Reports | PDFKit, ExcelJS |
| File Upload | Multer + csv-parse + xlsx |
| Real-time | WebSockets (Socket.io) |
| Scheduling | node-cron (daily snapshots, hourly KPI broadcast) |
| Logging | Winston |
| Containerization | Docker + Docker Compose |

## Project Structure

```
sales-analytics/
├── backend/
│   ├── src/
│   │   ├── models/         # Sequelize models (User, Sale, Lead, ...)
│   │   ├── routes/         # Express routes (auth, sales, leads, ...)
│   │   ├── services/       # Business logic (KPI engine, insights)
│   │   ├── middleware/     # Auth, audit logging
│   │   ├── socket/         # WebSocket initialization
│   │   └── utils/          # Logger, cron, seed, migrate
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── pages/          # 12 full pages
│   │   ├── components/     # Layout, UI components
│   │   ├── context/        # Auth context
│   │   └── services/       # API client, Socket.io
│   └── .env
├── ml-service/
│   └── app/
│       ├── models/         # DB connector + forecasting engine
│       └── routes/         # Forecast endpoints
├── docker-compose.yml
├── setup.bat               # Windows installer
└── setup.sh                # Unix installer
```

## Environment Variables

See `.env.example` for all required variables.

Key variables:
- `DATABASE_URL` — PostgreSQL connection string
- `JWT_SECRET` — Change in production (min 32 chars)
- `FRONTEND_URL` — CORS allowed origin
- `ML_SERVICE_URL` — Python forecasting service URL

## License

MIT
