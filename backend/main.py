from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import func, extract
from typing import List, Optional
from datetime import date, datetime, timedelta
import calendar

from database import get_db, create_tables, Client, Invoice, InvoiceItem
from schemas import (
    ClientCreate, ClientOut, ClientSummary,
    InvoiceCreate, InvoiceOut, InvoiceUpdate,
    DashboardStats
)

app = FastAPI(title="InvoiceFlow API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def startup():
    create_tables()
    seed_demo_data()


def seed_demo_data():
    from database import SessionLocal
    db = SessionLocal()
    try:
        if db.query(Client).count() > 0:
            return
        # Demo clients
        clients = [
            Client(name="Alex Morgan", email="alex@designco.com", company="DesignCo", phone="+1 555 0101"),
            Client(name="Sam Chen", email="sam@techstartup.io", company="TechStartup", phone="+1 555 0202"),
            Client(name="Jordan Lee", email="jordan@marketingpro.co", company="MarketingPro", phone="+1 555 0303"),
        ]
        db.add_all(clients)
        db.flush()

        today = date.today()
        invoices_data = [
            {"number": "INV-001", "client": clients[0], "status": "paid", "days_ago": 45, "due_offset": 30,
             "items": [("Brand identity design", 1, 2500), ("Logo variations", 3, 200)]},
            {"number": "INV-002", "client": clients[1], "status": "paid", "days_ago": 30, "due_offset": 30,
             "items": [("API development", 20, 150), ("Code review", 5, 100)]},
            {"number": "INV-003", "client": clients[2], "status": "sent", "days_ago": 10, "due_offset": 30,
             "items": [("SEO strategy", 1, 1800), ("Content calendar", 1, 600)]},
            {"number": "INV-004", "client": clients[0], "status": "overdue", "days_ago": 50, "due_offset": 14,
             "items": [("Website redesign", 1, 3500)]},
            {"number": "INV-005", "client": clients[1], "status": "sent", "days_ago": 5, "due_offset": 30,
             "items": [("Mobile app MVP", 40, 150), ("UX consultation", 3, 200)]},
            {"number": "INV-006", "client": clients[2], "status": "draft", "days_ago": 1, "due_offset": 30,
             "items": [("Q3 campaign management", 1, 2200)]},
        ]

        for inv_data in invoices_data:
            issue = today - timedelta(days=inv_data["days_ago"])
            due = issue + timedelta(days=inv_data["due_offset"])
            invoice = Invoice(
                number=inv_data["number"],
                client_id=inv_data["client"].id,
                status=inv_data["status"],
                issue_date=issue,
                due_date=due,
            )
            db.add(invoice)
            db.flush()
            for desc, qty, price in inv_data["items"]:
                db.add(InvoiceItem(invoice_id=invoice.id, description=desc, quantity=qty, unit_price=price))

        db.commit()
    finally:
        db.close()


# ── Dashboard ──────────────────────────────────────────────
@app.get("/api/dashboard", response_model=DashboardStats)
def get_dashboard(db: Session = Depends(get_db)):
    today = date.today()
    invoices = db.query(Invoice).all()

    total_revenue = sum(inv.total for inv in invoices if inv.status == "paid")
    outstanding = sum(inv.total for inv in invoices if inv.status == "sent")
    overdue = sum(inv.total for inv in invoices if inv.status == "overdue")

    # Monthly revenue (last 6 months)
    monthly = []
    for i in range(5, -1, -1):
        month_date = today.replace(day=1) - timedelta(days=i * 30)
        m, y = month_date.month, month_date.year
        rev = sum(
            inv.total for inv in invoices
            if inv.status == "paid"
            and inv.issue_date.month == m
            and inv.issue_date.year == y
        )
        monthly.append({"month": calendar.month_abbr[m], "revenue": rev})

    this_month = [inv for inv in invoices if inv.issue_date.month == today.month and inv.issue_date.year == today.year]
    recent = sorted(invoices, key=lambda x: x.created_at, reverse=True)[:5]

    return DashboardStats(
        total_revenue=total_revenue,
        outstanding=outstanding,
        overdue=overdue,
        total_clients=db.query(Client).count(),
        invoices_this_month=len(this_month),
        paid_count=sum(1 for inv in invoices if inv.status == "paid"),
        sent_count=sum(1 for inv in invoices if inv.status == "sent"),
        overdue_count=sum(1 for inv in invoices if inv.status == "overdue"),
        draft_count=sum(1 for inv in invoices if inv.status == "draft"),
        monthly_revenue=monthly,
        recent_invoices=recent,
    )


# ── Clients ────────────────────────────────────────────────
@app.get("/api/clients", response_model=List[ClientSummary])
def list_clients(db: Session = Depends(get_db)):
    clients = db.query(Client).all()
    result = []
    for c in clients:
        total_revenue = sum(inv.total for inv in c.invoices if inv.status == "paid")
        outstanding = sum(inv.total for inv in c.invoices if inv.status in ("sent", "overdue"))
        result.append(ClientSummary(
            **{k: getattr(c, k) for k in ["id", "name", "email", "company", "phone", "address", "created_at"]},
            total_invoices=len(c.invoices),
            total_revenue=total_revenue,
            outstanding=outstanding,
        ))
    return result


@app.post("/api/clients", response_model=ClientOut)
def create_client(data: ClientCreate, db: Session = Depends(get_db)):
    client = Client(**data.dict())
    db.add(client)
    db.commit()
    db.refresh(client)
    return client


@app.put("/api/clients/{client_id}", response_model=ClientOut)
def update_client(client_id: int, data: ClientCreate, db: Session = Depends(get_db)):
    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    for k, v in data.dict().items():
        setattr(client, k, v)
    db.commit()
    db.refresh(client)
    return client


@app.delete("/api/clients/{client_id}")
def delete_client(client_id: int, db: Session = Depends(get_db)):
    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    db.delete(client)
    db.commit()
    return {"ok": True}


# ── Invoices ───────────────────────────────────────────────
@app.get("/api/invoices", response_model=List[InvoiceOut])
def list_invoices(status: Optional[str] = None, client_id: Optional[int] = None, db: Session = Depends(get_db)):
    q = db.query(Invoice)
    if status:
        q = q.filter(Invoice.status == status)
    if client_id:
        q = q.filter(Invoice.client_id == client_id)
    return sorted(q.all(), key=lambda x: x.created_at, reverse=True)


@app.post("/api/invoices", response_model=InvoiceOut)
def create_invoice(data: InvoiceCreate, db: Session = Depends(get_db)):
    existing = db.query(Invoice).filter(Invoice.number == data.number).first()
    if existing:
        raise HTTPException(status_code=400, detail="Invoice number already exists")
    items = data.items
    inv_data = data.dict(exclude={"items"})
    invoice = Invoice(**inv_data)
    db.add(invoice)
    db.flush()
    for item in items:
        db.add(InvoiceItem(invoice_id=invoice.id, **item.dict()))
    db.commit()
    db.refresh(invoice)
    return invoice


@app.put("/api/invoices/{invoice_id}", response_model=InvoiceOut)
def update_invoice(invoice_id: int, data: InvoiceUpdate, db: Session = Depends(get_db)):
    invoice = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    update = data.dict(exclude_unset=True)
    items = update.pop("items", None)
    for k, v in update.items():
        setattr(invoice, k, v)
    if items is not None:
        for old in invoice.items:
            db.delete(old)
        db.flush()
        for item in items:
            db.add(InvoiceItem(invoice_id=invoice.id, **item))
    db.commit()
    db.refresh(invoice)
    return invoice


@app.delete("/api/invoices/{invoice_id}")
def delete_invoice(invoice_id: int, db: Session = Depends(get_db)):
    invoice = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    db.delete(invoice)
    db.commit()
    return {"ok": True}


@app.get("/api/invoices/next-number")
def next_invoice_number(db: Session = Depends(get_db)):
    count = db.query(Invoice).count()
    return {"number": f"INV-{str(count + 1).zfill(3)}"}
