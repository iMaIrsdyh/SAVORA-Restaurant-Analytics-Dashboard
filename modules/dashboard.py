"""Shared helpers for the SAVORA Streamlit dashboard."""

from __future__ import annotations

import pandas as pd


def format_rupiah(value: float) -> str:
    """Format a numeric value as Indonesian rupiah without decimals."""
    return f"Rp{value:,.0f}".replace(",", ".")


def apply_order_filters(
    orders: pd.DataFrame,
    start_date,
    end_date,
    branch_ids: list[str],
    categories: list[str],
) -> pd.DataFrame:
    """Apply the selected date, branch, and primary-menu category filters."""
    if orders.empty:
        return orders.copy()

    mask = (
        orders["order_date"].dt.date.between(start_date, end_date)
        & orders["branch_id"].isin(branch_ids)
        & orders["category"].isin(categories)
    )
    return orders.loc[mask].copy()


def apply_branch_date_filters(
    frame: pd.DataFrame,
    start_date,
    end_date,
    branch_ids: list[str],
) -> pd.DataFrame:
    """Apply date and branch filters to data that has no menu category."""
    if frame.empty:
        return frame.copy()

    date_col = "usage_date"
    mask = (
        frame[date_col].dt.date.between(start_date, end_date)
        & frame["branch_id"].isin(branch_ids)
    )
    return frame.loc[mask].copy()


def chart_layout(height: int = 320) -> dict:
    """Shared chart layout aligned with SAVORA's minimalist-luxury identity."""
    return {
        "height": height,
        "paper_bgcolor": "#FFFCF6",
        "plot_bgcolor": "#FFFCF6",
        "font": {"family": "DM Sans, sans-serif", "color": "#262421"},
        "margin": {"l": 35, "r": 20, "t": 30, "b": 45},
        "legend": {"orientation": "h", "y": 1.12, "x": 0},
        "xaxis": {"showgrid": False, "linecolor": "#E7DED1"},
        "yaxis": {"gridcolor": "#EEE7DB", "linecolor": "#E7DED1"},
    }


def build_business_insights(
    orders: pd.DataFrame,
    inventory: pd.DataFrame,
    menu: pd.DataFrame,
) -> list[tuple[str, str, str]]:
    """Generate rule-based insights from filtered synthetic data."""
    insights: list[tuple[str, str, str]] = []

    # Rule 1: menu margin lower than 25%.
    low_margin = menu[menu["gross_margin_pct"] < 25]
    if not low_margin.empty:
        names = ", ".join(low_margin["menu_name"].head(4).tolist())
        insights.append((
            "warning",
            "Low Menu Margin Alert",
            f"{len(low_margin)} menu items have gross margin below 25%: {names}. "
            "Review ingredient cost, portion size, or selling price.",
        ))

    # Rule 2: stock below minimum.
    low_stock = inventory[inventory["current_stock"] < inventory["minimum_stock"]]
    if not low_stock.empty:
        insights.append((
            "critical",
            "Low Stock Alert",
            f"{len(low_stock)} inventory records are below minimum stock. "
            "Prioritize replenishment for the affected branches.",
        ))

    # Rule 3: delayed orders over 15%.
    if not orders.empty:
        delayed_rate = float(orders["is_delayed"].mean() * 100)
        if delayed_rate > 15:
            insights.append((
                "warning",
                "Delayed Orders Alert",
                f"{delayed_rate:.1f}% of filtered orders took more than 20 minutes "
                "to prepare, exceeding the 15% target.",
            ))

    # Rule 4: daily revenue declines by more than 15% versus previous day.
    if not orders.empty:
        daily = orders.groupby(orders["order_date"].dt.date)["total_revenue"].sum().sort_index()
        if len(daily) >= 2:
            previous = float(daily.iloc[-2])
            latest = float(daily.iloc[-1])
            if previous > 0:
                decline = (previous - latest) / previous * 100
                if decline > 15:
                    insights.append((
                        "critical",
                        "Revenue Decline Alert",
                        f"Revenue declined by {decline:.1f}% on {daily.index[-1]} "
                        f"compared with the previous selected day.",
                    ))

    return insights
