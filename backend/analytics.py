"""Dataset-backed analytics shared by the SAVORA REST API."""

from __future__ import annotations

from datetime import date
from typing import Any

import numpy as np
import pandas as pd

from utils.data_loader import load_datasets
from utils.data_processing import build_analysis_orders, clean_datasets


def load_analytics_data() -> tuple[dict[str, pd.DataFrame], pd.DataFrame]:
    """Load the original CSVs and build the transaction-level analysis view."""
    data = clean_datasets(load_datasets())
    return data, build_analysis_orders(data)


def filter_orders(
    orders: pd.DataFrame,
    start_date: date | None = None,
    end_date: date | None = None,
    branch_ids: list[str] | None = None,
    categories: list[str] | None = None,
) -> pd.DataFrame:
    """Apply date, branch, and representative-menu category filters."""
    selected = orders
    if start_date is not None:
        selected = selected.loc[selected["order_date"].dt.date >= start_date]
    if end_date is not None:
        selected = selected.loc[selected["order_date"].dt.date <= end_date]
    if branch_ids is not None:
        selected = selected.loc[selected["branch_id"].isin(branch_ids)]
    if categories is not None:
        selected = selected.loc[selected["category"].isin(categories)]
    return selected.copy()


def filter_table_usage(
    usage: pd.DataFrame,
    start_date: date | None = None,
    end_date: date | None = None,
    branch_ids: list[str] | None = None,
) -> pd.DataFrame:
    """Apply date and branch filters to floor utilization records."""
    selected = usage
    if start_date is not None:
        selected = selected.loc[selected["usage_date"].dt.date >= start_date]
    if end_date is not None:
        selected = selected.loc[selected["usage_date"].dt.date <= end_date]
    if branch_ids is not None:
        selected = selected.loc[selected["branch_id"].isin(branch_ids)]
    return selected.copy()


def filter_inventory(
    inventory: pd.DataFrame, branch_ids: list[str] | None = None
) -> pd.DataFrame:
    """Apply branch filters to inventory records."""
    if branch_ids is None:
        return inventory.copy()
    return inventory.loc[inventory["branch_id"].isin(branch_ids)].copy()


def calculate_kpis(
    orders: pd.DataFrame, usage: pd.DataFrame
) -> dict[str, int | float]:
    """Calculate KPIs from the filtered transaction and table usage records."""
    revenue = float(orders["total_revenue"].sum()) if not orders.empty else 0.0
    order_count = int(len(orders))
    delayed_count = int(orders["is_delayed"].sum()) if order_count else 0
    food_cost = float(orders["food_cost"].sum()) if order_count else 0.0
    gross_profit = float(orders["gross_profit"].sum()) if order_count else 0.0
    table_count = float(usage["total_tables"].sum()) if not usage.empty else 0.0
    occupied_count = float(usage["occupied_tables"].sum()) if not usage.empty else 0.0

    return {
        "total_revenue": revenue,
        "total_orders": order_count,
        "average_preparation_time": (
            float(orders["preparation_time_min"].mean()) if order_count else 0.0
        ),
        "delayed_orders": delayed_count,
        "delayed_order_rate": delayed_count / order_count * 100 if order_count else 0.0,
        "occupancy_rate": occupied_count / table_count * 100 if table_count else 0.0,
        "food_cost": food_cost,
        "gross_profit": gross_profit,
        "gross_profit_margin": gross_profit / revenue * 100 if revenue else 0.0,
    }


def records(frame: pd.DataFrame) -> list[dict[str, Any]]:
    """Convert dataframe values to JSON-safe Python values."""
    clean = frame.astype(object).where(pd.notna(frame), None)
    rows: list[dict[str, Any]] = []
    for row in clean.to_dict(orient="records"):
        normalized: dict[str, Any] = {}
        for key, value in row.items():
            if isinstance(value, (pd.Timestamp, date)):
                normalized[key] = value.isoformat()
            elif isinstance(value, np.generic):
                normalized[key] = value.item()
            else:
                normalized[key] = value
        rows.append(normalized)
    return rows


def build_insights(
    orders: pd.DataFrame,
    inventory: pd.DataFrame,
    menu: pd.DataFrame,
) -> list[dict[str, str]]:
    """Create actionable observations using only the currently filtered data."""
    insights: list[dict[str, str]] = []

    low_stock = inventory.loc[inventory["current_stock"] < inventory["minimum_stock"]]
    if not low_stock.empty:
        insights.append({
            "level": "critical",
            "title": "Replenishment needed",
            "metric": f"{len(low_stock)} items below minimum",
            "description": "Some branch inventory is below its replenishment threshold.",
            "action": "Prioritize replenishment for the listed branch and ingredient pairs.",
        })

    if not orders.empty:
        delayed_rate = float(orders["is_delayed"].mean() * 100)
        if delayed_rate > 15:
            insights.append({
                "level": "warning",
                "title": "Kitchen delays above target",
                "metric": f"{delayed_rate:.1f}% delayed",
                "description": "The filtered delayed-order rate exceeds the 15% operating target.",
                "action": "Review preparation capacity and station workload during peak hours.",
            })

        daily = orders.groupby(orders["order_date"].dt.date)["total_revenue"].sum().sort_index()
        if len(daily) > 1 and daily.iloc[-2] > 0:
            decline = (float(daily.iloc[-2]) - float(daily.iloc[-1])) / float(daily.iloc[-2]) * 100
            if decline > 15:
                insights.append({
                    "level": "warning",
                    "title": "Daily revenue softened",
                    "metric": f"{decline:.1f}% day-over-day decline",
                    "description": "Revenue on the latest selected day decreased versus the prior day.",
                    "action": "Compare staffing, service capacity, and menu availability for those days.",
                })

    low_margin = menu.loc[menu["gross_margin_pct"] < 25]
    if not low_margin.empty:
        insights.append({
            "level": "neutral",
            "title": "Menu margin opportunities",
            "metric": f"{len(low_margin)} menu items below 25%",
            "description": "Several menu items have a gross margin below the review threshold.",
            "action": "Review ingredient costs, portions, and selling prices before adjusting the menu.",
        })

    return insights
