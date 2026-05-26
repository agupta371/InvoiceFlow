from pydantic import BaseModel
from typing import Optional, List
from datetime import date, datetime


class InvoiceItemBase(BaseModel):
    description: str
    quantity: float = 1.0
    unit_price: float


class InvoiceItemCreate(InvoiceItemBase):
    pass


class InvoiceItemOut(InvoiceItemBase):
    id: int
    invoice_id: int

    class Config:
        from_attributes = True


class ClientBase(BaseModel):
    name: str
    email: Optional[str] = None
    company: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None


class ClientCreate(ClientBase):
    pass


class ClientOut(ClientBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


class ClientSummary(ClientOut):
    total_invoices: int = 0
    total_revenue: float = 0.0
    outstanding: float = 0.0


class InvoiceBase(BaseModel):
    number: str
    client_id: int
    status: str = "draft"
    issue_date: date
    due_date: date
    notes: Optional[str] = None


class InvoiceCreate(InvoiceBase):
    items: List[InvoiceItemCreate] = []


class InvoiceUpdate(BaseModel):
    status: Optional[str] = None
    due_date: Optional[date] = None
    notes: Optional[str] = None
    items: Optional[List[InvoiceItemCreate]] = None


class InvoiceOut(InvoiceBase):
    id: int
    total: float
    items: List[InvoiceItemOut] = []
    client: ClientOut
    created_at: datetime

    class Config:
        from_attributes = True


class DashboardStats(BaseModel):
    total_revenue: float
    outstanding: float
    overdue: float
    total_clients: int
    invoices_this_month: int
    paid_count: int
    sent_count: int
    overdue_count: int
    draft_count: int
    monthly_revenue: List[dict]
    recent_invoices: List[InvoiceOut]
