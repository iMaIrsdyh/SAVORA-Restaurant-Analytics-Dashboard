"""FastAPI application for the SAVORA React dashboard."""

from __future__ import annotations

from datetime import date
from io import BytesIO
from typing import Annotated

import pandas as pd
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

from backend.analytics import (
    build_insights,
    calculate_kpis,
    filter_inventory,
    filter_orders,
    filter_table_usage,
    load_analytics_data,
    records,
)

DATA, ALL_ORDERS = load_analytics_data()
BRANCHES = DATA["branches"].sort_values("branch_name").copy()
MENU = DATA["menu"].copy()

app = FastAPI(title="SAVORA Restaurant Analytics API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def selected_values(values: list[str] | None) -> list[str] | None:
    """Treat an empty repeated query parameter list as an active empty filter."""
    if values is None:
        return None
    return [value for value in values if value]


def get_filtered_orders(
    start_date: date | None,
    end_date: date | None,
    branch_ids: list[str] | None,
    categories: list[str] | None,
) -> pd.DataFrame:
    if start_date and end_date and start_date > end_date:
        raise HTTPException(status_code=422, detail="start_date must be on or before end_date")
    return filter_orders(
        ALL_ORDERS,
        start_date,
        end_date,
        selected_values(branch_ids),
        selected_values(categories),
    )


def get_filtered_usage(
    start_date: date | None, end_date: date | None, branch_ids: list[str] | None
) -> pd.DataFrame:
    if start_date and end_date and start_date > end_date:
        raise HTTPException(status_code=422, detail="start_date must be on or before end_date")
    return filter_table_usage(
        DATA["table_usage"], start_date, end_date, selected_values(branch_ids)
    )


def summary_for_orders(orders: pd.DataFrame) -> dict[str, int | float]:
    return calculate_kpis(orders, pd.DataFrame(columns=["occupied_tables", "total_tables"]))


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/metadata")
def metadata() -> dict:
    return {
        "date_min": ALL_ORDERS["order_date"].min().date().isoformat(),
        "date_max": ALL_ORDERS["order_date"].max().date().isoformat(),
        "branches": records(BRANCHES[["branch_id", "branch_name", "city"]]),
        "categories": sorted(ALL_ORDERS["category"].dropna().unique().tolist()),
        "dataset": {"orders": int(len(ALL_ORDERS)), "synthetic": True},
    }


@app.get("/api/overview")
def overview(
    start_date: date | None = None,
    end_date: date | None = None,
    branch_ids: Annotated[list[str] | None, Query()] = None,
    categories: Annotated[list[str] | None, Query()] = None,
) -> dict:
    orders = get_filtered_orders(start_date, end_date, branch_ids, categories)
    usage = get_filtered_usage(start_date, end_date, branch_ids)
    inventory = filter_inventory(DATA["inventory"], selected_values(branch_ids))
    menu = MENU
    if categories is not None:
        menu = menu.loc[menu["category"].isin(selected_values(categories) or [])]

    revenue_daily = (
        orders.groupby(orders["order_date"].dt.date)["total_revenue"].sum().sort_index()
    )
    revenue_by_category = orders.groupby("category")["total_revenue"].sum().sort_values(
        ascending=False
    )
    revenue_by_branch = orders.groupby("branch_name")["total_revenue"].sum().sort_values(
        ascending=False
    )

    return {
        "kpis": calculate_kpis(orders, usage),
        "revenue_trend": [
            {"date": day.isoformat(), "revenue": float(value)}
            for day, value in revenue_daily.items()
        ],
        "revenue_by_category": [
            {"category": category, "revenue": float(value)}
            for category, value in revenue_by_category.items()
        ],
        "sales_by_branch": [
            {"branch": branch, "revenue": float(value)}
            for branch, value in revenue_by_branch.items()
        ],
        "order_types": records(
            orders["order_type"].value_counts().rename_axis("type").reset_index(name="orders")
        ),
        "payment_methods": records(
            orders["payment_method"].value_counts().rename_axis("method").reset_index(name="orders")
        ),
        "branch_locations": records(
            BRANCHES.loc[
                BRANCHES["branch_id"].isin(
                    BRANCHES["branch_id"]
                    if selected_values(branch_ids) is None
                    else selected_values(branch_ids)
                ),
                ["branch_id", "branch_name", "city", "latitude", "longitude"],
            ]
        ),
        "insights": build_insights(orders, inventory, menu),
    }


@app.get("/api/orders")
def orders_page(
    start_date: date | None = None,
    end_date: date | None = None,
    branch_ids: Annotated[list[str] | None, Query()] = None,
    categories: Annotated[list[str] | None, Query()] = None,
    search: str = "",
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    sort_by: str = "order_datetime",
    sort_order: str = "desc",
) -> dict:
    orders = get_filtered_orders(start_date, end_date, branch_ids, categories)
    if search.strip():
        orders = orders.loc[
            orders["order_id"].str.contains(search.strip(), case=False, regex=False, na=False)
        ]

    allowed_sort_columns = {
        "order_id", "order_datetime", "branch_name", "order_type", "menu_name",
        "category", "total_revenue", "preparation_time_min", "order_status", "payment_method",
    }
    if sort_by not in allowed_sort_columns:
        raise HTTPException(status_code=422, detail="Unsupported sort_by field")
    orders = orders.sort_values(sort_by, ascending=sort_order.lower() != "desc")

    start = (page - 1) * page_size
    visible = orders.iloc[start : start + page_size]
    return {
        "total": int(len(orders)),
        "page": page,
        "page_size": page_size,
        "summary": {
            "total_orders": int(len(orders)),
            "completed_orders": int(orders["order_status"].eq("Completed").sum()),
            "delayed_orders": int(orders["is_delayed"].sum()),
            "average_preparation_time": (
                float(orders["preparation_time_min"].mean()) if not orders.empty else 0.0
            ),
        },
        "by_hour": records(
            orders.groupby("order_hour").size().rename("orders").reset_index()
        ),
        "by_status": records(
            orders["order_status"].value_counts().rename_axis("status").reset_index(name="orders")
        ),
        "by_type": records(
            orders["order_type"].value_counts().rename_axis("type").reset_index(name="orders")
        ),
        "items": records(visible),
    }


@app.get("/api/orders/export.csv")
def export_orders(
    start_date: date | None = None,
    end_date: date | None = None,
    branch_ids: Annotated[list[str] | None, Query()] = None,
    categories: Annotated[list[str] | None, Query()] = None,
    search: str = "",
) -> StreamingResponse:
    orders = get_filtered_orders(start_date, end_date, branch_ids, categories)
    if search.strip():
        orders = orders.loc[
            orders["order_id"].str.contains(search.strip(), case=False, regex=False, na=False)
        ]
    csv = orders.to_csv(index=False).encode("utf-8-sig")
    return StreamingResponse(
        BytesIO(csv),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="savora-orders.csv"'},
    )


@app.get("/api/tables")
def tables(
    start_date: date | None = None,
    end_date: date | None = None,
    branch_ids: Annotated[list[str] | None, Query()] = None,
) -> dict:
    usage = get_filtered_usage(start_date, end_date, branch_ids)
    selected_branches = selected_values(branch_ids)
    tables_master = DATA["tables"]
    if selected_branches is not None:
        tables_master = tables_master.loc[tables_master["branch_id"].isin(selected_branches)]

    occupied = float(usage["occupied_tables"].sum()) if not usage.empty else 0.0
    capacity = float(usage["total_tables"].sum()) if not usage.empty else 0.0
    by_hour = usage.groupby("hour")["occupancy_rate_pct"].mean().sort_index()
    by_branch = usage.groupby("branch_id", as_index=False).agg(
        occupied_tables=("occupied_tables", "sum"),
        total_tables=("total_tables", "sum"),
    )
    by_branch["occupancy_rate"] = (
        by_branch["occupied_tables"] / by_branch["total_tables"] * 100
    )
    by_branch = by_branch.merge(
        BRANCHES[["branch_id", "branch_name"]], on="branch_id", how="left"
    )
    usage_records = usage.merge(
        BRANCHES[["branch_id", "branch_name"]], on="branch_id", how="left"
    ).sort_values(["usage_date", "branch_name", "hour"])

    return {
        "kpis": {
            "average_occupancy": occupied / capacity * 100 if capacity else 0.0,
            "peak_hour": int(by_hour.idxmax()) if not by_hour.empty else None,
            "table_count": int(tables_master["table_id"].nunique()),
        },
        "occupancy_by_hour": [
            {"hour": int(hour), "occupancy": float(value)} for hour, value in by_hour.items()
        ],
        "occupancy_by_branch": records(
            by_branch[["branch_id", "branch_name", "occupancy_rate"]].sort_values(
                "occupancy_rate", ascending=False
            )
        ),
        "records": records(usage_records),
    }


@app.get("/api/kitchen")
def kitchen(
    start_date: date | None = None,
    end_date: date | None = None,
    branch_ids: Annotated[list[str] | None, Query()] = None,
    categories: Annotated[list[str] | None, Query()] = None,
) -> dict:
    orders = get_filtered_orders(start_date, end_date, branch_ids, categories)
    by_station = orders.groupby("kitchen_station").agg(
        average_preparation_time=("preparation_time_min", "mean"),
        order_count=("order_id", "count"),
        delayed_rate=("is_delayed", "mean"),
    ).reset_index()
    by_station["delayed_rate"] *= 100
    return {
        "kpis": {
            "average_preparation_time": (
                float(orders["preparation_time_min"].mean()) if not orders.empty else 0.0
            ),
            "delayed_order_rate": (
                float(orders["is_delayed"].mean() * 100) if not orders.empty else 0.0
            ),
            "order_count": int(len(orders)),
        },
        "stations": records(by_station.sort_values("average_preparation_time", ascending=False)),
    }


@app.get("/api/inventory")
def inventory(
    branch_ids: Annotated[list[str] | None, Query()] = None,
) -> dict:
    inventory_data = filter_inventory(DATA["inventory"], selected_values(branch_ids))
    joined = inventory_data.merge(
        BRANCHES[["branch_id", "branch_name"]], on="branch_id", how="left"
    ).sort_values(["stock_status", "branch_name", "item_name"])
    low_stock = joined.loc[joined["current_stock"] < joined["minimum_stock"]]
    return {
        "kpis": {
            "tracked_items": int(len(joined)),
            "low_stock_items": int(len(low_stock)),
            "branches": int(joined["branch_id"].nunique()),
        },
        "stock_status": records(
            joined["stock_status"].value_counts().rename_axis("status").reset_index(name="items")
        ),
        "items": records(joined),
    }


@app.get("/api/reports")
def reports(
    start_date: date | None = None,
    end_date: date | None = None,
    branch_ids: Annotated[list[str] | None, Query()] = None,
    categories: Annotated[list[str] | None, Query()] = None,
) -> dict:
    orders = get_filtered_orders(start_date, end_date, branch_ids, categories)
    daily = orders.groupby(orders["order_date"].dt.date).agg(
        revenue=("total_revenue", "sum"),
        food_cost=("food_cost", "sum"),
        gross_profit=("gross_profit", "sum"),
    )
    category = orders.groupby("category").agg(
        revenue=("total_revenue", "sum"),
        gross_profit=("gross_profit", "sum"),
    ).sort_values("revenue", ascending=False)
    branch = orders.groupby(["branch_id", "branch_name"]).agg(
        orders=("order_id", "count"),
        revenue=("total_revenue", "sum"),
        food_cost=("food_cost", "sum"),
        gross_profit=("gross_profit", "sum"),
    ).reset_index()
    branch["gross_margin_pct"] = branch["gross_profit"] / branch["revenue"] * 100
    kpis = summary_for_orders(orders)
    return {
        "kpis": kpis,
        "daily": [
            {"date": day.isoformat(), **{key: float(value) for key, value in row.items()}}
            for day, row in daily.iterrows()
        ],
        "categories": [
            {"category": name, **{key: float(value) for key, value in row.items()}}
            for name, row in category.iterrows()
        ],
        "branches": records(branch),
    }


@app.get("/api/reports/export.csv")
def export_report(
    start_date: date | None = None,
    end_date: date | None = None,
    branch_ids: Annotated[list[str] | None, Query()] = None,
    categories: Annotated[list[str] | None, Query()] = None,
) -> StreamingResponse:
    orders = get_filtered_orders(start_date, end_date, branch_ids, categories)
    branch = orders.groupby(["branch_id", "branch_name"]).agg(
        orders=("order_id", "count"),
        revenue=("total_revenue", "sum"),
        food_cost=("food_cost", "sum"),
        gross_profit=("gross_profit", "sum"),
    ).reset_index()
    branch["gross_margin_pct"] = branch["gross_profit"] / branch["revenue"] * 100
    csv = branch.to_csv(index=False).encode("utf-8-sig")
    return StreamingResponse(
        BytesIO(csv),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="savora-branch-report.csv"'},
    )
