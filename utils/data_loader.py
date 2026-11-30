"""Load SAVORA CSV datasets into pandas DataFrames."""

from pathlib import Path
import pandas as pd


PROJECT_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_DATA_DIR = PROJECT_ROOT / "data"


def load_datasets(data_dir: str | Path = DEFAULT_DATA_DIR) -> dict[str, pd.DataFrame]:
    """Load all SAVORA CSV files and apply basic type conversion."""
    data_dir = Path(data_dir)

    filenames = {
        "orders": "orders.csv",
        "branches": "branches.csv",
        "menu": "menu.csv",
        "tables": "tables.csv",
        "inventory": "inventory.csv",
        "table_usage": "table_usage.csv",
    }

    missing_files = [
        filename for filename in filenames.values()
        if not (data_dir / filename).exists()
    ]
    if missing_files:
        raise FileNotFoundError(
            "File dataset tidak ditemukan: " + ", ".join(missing_files)
        )

    data = {
        name: pd.read_csv(data_dir / filename)
        for name, filename in filenames.items()
    }

    # Convert date/time columns.
    data["orders"]["order_datetime"] = pd.to_datetime(
        data["orders"]["order_datetime"], errors="coerce"
    )
    data["orders"]["order_date"] = pd.to_datetime(
        data["orders"]["order_date"], errors="coerce"
    )
    data["table_usage"]["usage_date"] = pd.to_datetime(
        data["table_usage"]["usage_date"], errors="coerce"
    )

    # Convert numeric columns explicitly.
    numeric_columns = {
        "orders": [
            "total_revenue", "preparation_time_min", "food_cost", "gross_profit"
        ],
        "menu": ["selling_price", "unit_food_cost", "food_cost_ratio", "gross_margin_pct"],
        "inventory": ["current_stock", "minimum_stock", "unit_cost"],
        "table_usage": ["occupied_tables", "total_tables", "occupancy_rate_pct"],
    }
    for table_name, columns in numeric_columns.items():
        for column in columns:
            data[table_name][column] = pd.to_numeric(
                data[table_name][column], errors="coerce"
            )

    # Normalize boolean column in orders.
    if data["orders"]["is_delayed"].dtype != bool:
        data["orders"]["is_delayed"] = (
            data["orders"]["is_delayed"]
            .astype(str)
            .str.strip()
            .str.lower()
            .map({"true": True, "false": False})
        )

    return data
