# InvoiceFlow 💼

A clean, fast freelance invoice & cash flow tracker. Built with **FastAPI + React**.

## Features

- **Dashboard** — revenue chart (6 months), status breakdown, recent invoices
- **Invoices** — create, edit, delete; quick-change status via dropdown; line items with auto-total
- **Clients** — manage contacts with per-client revenue & outstanding balance
- **SQLite** — zero setup, data persists locally in `backend/invoiceflow.db`
- **Demo data** — seeds 3 clients and 6 invoices on first run

## Quick Start

```bash
chmod +x start.sh
./start.sh
```

Then open **http://localhost:3000**

## Manual Start

**Backend**
```bash
cd backend
pip install fastapi uvicorn sqlalchemy pydantic python-dateutil
uvicorn main:app --reload --port 8000
```

**Frontend** (new terminal)
```bash
cd frontend
npm install
npm run dev
```

## API Docs

FastAPI's interactive docs: **http://localhost:8000/docs**

## Project Structure

```
invoiceflow/
├── backend/
│   ├── main.py        # FastAPI routes
│   ├── database.py    # SQLAlchemy models + seed data
│   └── schemas.py     # Pydantic schemas
├── frontend/
│   └── src/
│       ├── App.jsx
│       ├── api.js
│       └── pages/
│           ├── Dashboard.jsx
│           ├── Invoices.jsx
│           └── Clients.jsx
├── start.sh
└── README.md
```

## Invoice Statuses

| Status | Meaning |
|--------|---------|
| `draft` | Not yet sent to client |
| `sent` | Awaiting payment |
| `paid` | Payment received |
| `overdue` | Past due date, unpaid |
