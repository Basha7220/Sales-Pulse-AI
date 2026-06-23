import os
from sqlalchemy import create_engine, text
import pandas as pd

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://salesadmin:salespass123@localhost:5432/salesdb")
engine = create_engine(DATABASE_URL)

def get_sales_df(salesperson_id: str = None) -> pd.DataFrame:
    query = """
        SELECT 
            s."saleDate" as ds,
            s.amount as y,
            s."salespersonId",
            s.region,
            s.category,
            u.name as salesperson_name
        FROM "Sales" s
        LEFT JOIN "Users" u ON s."salespersonId" = u.id
        WHERE s.status = 'completed'
    """
    params = {}
    if salesperson_id:
        query += ' AND s."salespersonId" = :sp_id'
        params['sp_id'] = salesperson_id
    query += ' ORDER BY s."saleDate" ASC'
    
    with engine.connect() as conn:
        df = pd.read_sql(text(query), conn, params=params)
    return df

def get_leads_df() -> pd.DataFrame:
    query = """
        SELECT 
            DATE("createdAt") as date,
            status,
            COUNT(*) as count
        FROM "Leads"
        GROUP BY DATE("createdAt"), status
        ORDER BY date ASC
    """
    with engine.connect() as conn:
        df = pd.read_sql(text(query), conn)
    return df
