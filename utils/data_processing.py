"""Clean, validate, and combine SAVORA datasets."""

from __future__ import annotations

import pandas as pd


def clean_datasets(data: dict[str, pd.DataFrame]) -> dict[str, pd.DataFrame]:
    """
    Apply conservative cleaning rules:
    - remove fully duplicated rows;
    - trim text fields;
    - retain valid missing table_id values for takeaway orders;
    - do not invent replacement values for missing business data.
    """
    cleaned = {}

    for table_name, frame in data.items():
        df = frame.copy()
        df = df.drop_duplicates()

        for column in df.select_dtypes(include=["object"]).columns:
            df[column] = df[column].map(
                lambda value: value.strip() if isinstance(value, str) else value
            )

        cleaned[table_name] = df

    # An empty table_id is expected for takeaway orders; preserve it.
    return cleaned


def validate_relationships(data: dict[str, pd.DataFrame]) -> dict[str, object]:
    """Check primary keys, foreign keys, and basic business rules."""
    orders = data["orders"]
    branches = data["branches"]
    menu = data["menu"]
    tables = data["tables"]
    inventory = data["inventory"]
    table_usage = data["table_usage"]

    checks = {}

    checks["unique_order_id"] = bool(orders["order_id"].is_unique)
    checks["unique_branch_id"] = bool(branches["branch_id"].is_unique)
    checks["unique_menu_id"] = bool(menu["menu_id"].is_unique)
    checks["unique_table_id"] = bool(tables["table_id"].is_unique)
    checks["unique_inventory_id"] = bool(inventory["inventory_id"].is_unique)

    valid_branch_ids = set(branches["branch_id"].dropna())
    valid_menu_ids = set(menu["menu_id"].dropna())
    valid_table_ids = set(tables["table_id"].dropna())

    checks["orders_branch_fk_valid"] = bool(
        orders["branch_id"].isin(valid_branch_ids).all()
    )
    checks["orders_menu_fk_valid"] = bool(
        orders["primary_menu_id"].isin(valid_menu_ids).all()
    )

    dine_in = orders["order_type"].eq("Dine-in")
    takeaway = orders["order_type"].eq("Takeaway")
    checks["dine_in_table_fk_valid"] = bool(
        orders.loc[dine_in, "table_id"].isin(valid_table_ids).all()
    )
    checks["takeaway_table_id_empty"] = bool(
        orders.loc[takeaway, "table_id"].isna().all()
    )

    checks["inventory_branch_fk_valid"] = bool(
        inventory["branch_id"].isin(valid_branch_ids).all()
    )
    checks["table_branch_fk_valid"] = bool(
        tables["branch_id"].isin(valid_branch_ids).all()
    )
    checks["table_usage_branch_fk_valid"] = bool(
        table_usage["branch_id"].isin(valid_branch_ids).all()
    )

    checks["revenue_non_negative"] = bool(
        orders["total_revenue"].ge(0).all()
    )
    checks["prep_time_positive"] = bool(
        orders["preparation_time_min"].gt(0).all()
    )
    checks["inventory_stock_non_negative"] = bool(
        inventory["current_stock"].ge(0).all()
    )

    return checks


def build_analysis_orders(data: dict[str, pd.DataFrame]) -> pd.DataFrame:
    """
    Join orders with branch and menu master data for dashboard analysis.
    A transaction's total_revenue remains the full order value; primary_menu_id
    is a representative menu field used for category-based analysis.
    """
    orders = data["orders"].copy()

    branch_columns = branches_columns = [
        "branch_id", "branch_name", "city", "latitude", "longitude"
    ]
    menu_columns = [
        "menu_id", "menu_name", "category", "kitchen_station",
        "selling_price", "unit_food_cost", "gross_margin_pct"
    ]

    merged = orders.merge(
        data["branches"][branch_columns],
        on="branch_id",
        how="left",
        validate="many_to_one",
    )

    merged = merged.merge(
        data["menu"][menu_columns],
        left_on="primary_menu_id",
        right_on="menu_id",
        how="left",
        validate="many_to_one",
    )

    return merged


def data_quality_summary(data: dict[str, pd.DataFrame]) -> pd.DataFrame:
    """Return row count, duplicate count, and missing values per dataset."""
    rows = []

    for table_name, df in data.items():
        rows.append({
            "dataset": table_name,
            "rows": len(df),
            "columns": len(df.columns),
            "duplicate_rows": int(df.duplicated().sum()),
            "missing_cells": int(df.isna().sum().sum()),
        })

    return pd.DataFrame(rows)
