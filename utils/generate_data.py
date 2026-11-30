"""
Generate synthetic SAVORA restaurant datasets.
Run from the project root:
    python utils/generate_data.py
All data are fictional and generated for academic demonstration.
"""

from pathlib import Path
import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)
RNG = np.random.default_rng(42)

# 1) Branch master data: three fictional SAVORA branches in West Sumatra.
branches = pd.DataFrame([
    {"branch_id": "BR001", "branch_name": "SAVORA Padang", "city": "Padang",
     "latitude": -0.9471, "longitude": 100.4172, "branch_type": "Flagship"},
    {"branch_id": "BR002", "branch_name": "SAVORA Bukittinggi", "city": "Bukittinggi",
     "latitude": -0.3056, "longitude": 100.3692, "branch_type": "Standard"},
    {"branch_id": "BR003", "branch_name": "SAVORA Payakumbuh", "city": "Payakumbuh",
     "latitude": -0.2280, "longitude": 100.6321, "branch_type": "Standard"},
])

# 2) Menu master data. Some menu items intentionally have low gross margin (<25%).
menu_rows = [
    ("M001", "Classic Ribeye Steak", "Steak", 139000, 0.79, "Grill"),
    ("M002", "Black Pepper Steak", "Steak", 129000, 0.77, "Grill"),
    ("M003", "Creamy Mushroom Pasta", "Pasta", 79000, 0.66, "Pasta"),
    ("M004", "Beef Bolognese Pasta", "Pasta", 85000, 0.68, "Pasta"),
    ("M005", "Margherita Pizza", "Pizza", 89000, 0.65, "Pizza"),
    ("M006", "Pepperoni Pizza", "Pizza", 99000, 0.74, "Pizza"),
    ("M007", "Classic Cheeseburger", "Burger", 69000, 0.63, "Grill"),
    ("M008", "Double Beef Burger", "Burger", 85000, 0.73, "Grill"),
    ("M009", "Chicken Burger", "Burger", 65000, 0.62, "Grill"),
    ("M010", "Chicken Alfredo Pasta", "Pasta", 82000, 0.67, "Pasta"),
    ("M011", "Truffle Mushroom Pizza", "Pizza", 109000, 0.81, "Pizza"),
    ("M012", "Tenderloin Steak", "Steak", 159000, 0.82, "Grill"),
    ("M013", "French Fries", "Side", 29000, 0.55, "Fryer"),
    ("M014", "Chicken Wings", "Side", 39000, 0.69, "Fryer"),
    ("M015", "Iced Tea", "Beverage", 18000, 0.48, "Beverage"),
    ("M016", "Fresh Lemonade", "Beverage", 25000, 0.57, "Beverage"),
]
menu = pd.DataFrame(menu_rows, columns=[
    "menu_id", "menu_name", "category", "selling_price", "raw_food_cost_ratio", "kitchen_station"
])

# Use category-weighted selection to ensure enough representation in each category.
menu_prob = np.array([
    0.075, 0.055, 0.090, 0.070, 0.075, 0.060, 0.100, 0.055,
    0.070, 0.065, 0.040, 0.035, 0.045, 0.035, 0.065, 0.065
], dtype=float)
menu_prob = menu_prob / menu_prob.sum()

# 3) Table master data: 20 tables per branch.
table_rows = []
for branch_id in branches["branch_id"]:
    for n in range(1, 21):
        table_rows.append({
            "table_id": f"{branch_id}-T{n:02d}",
            "branch_id": branch_id,
            "table_number": n,
            "capacity": int(RNG.choice([2, 2, 4, 4, 6])),
            "area": RNG.choice(["Indoor", "Indoor", "Outdoor"])
        })
tables = pd.DataFrame(table_rows)

# 4) Orders: 600 transaction-level records from 23-29 November 2026 (7 days).
dates = pd.date_range("2026-11-23", periods=7, freq="D")
orders_per_day = [84, 85, 87, 90, 94, 87, 73]
daily_revenue_targets = [6_700_000, 6_800_000, 7_000_000, 7_200_000,
                         7_500_000, 7_000_000, 5_800_000]  # total Rp48,000,000
branch_shares = np.array([0.45, 0.30, 0.25])
branch_ids = branches["branch_id"].tolist()

# Allocate a specified integer total across values while preserving the exact sum.
def exact_integer_values(raw_values, target_sum):
    raw = np.asarray(raw_values, dtype=float)
    scaled = raw / raw.sum() * int(target_sum)
    result = np.floor(scaled).astype(int)
    remainder = int(target_sum) - int(result.sum())
    if remainder > 0:
        order = np.argsort(-(scaled - result))
        result[order[:remainder]] += 1
    return result

order_records = []
order_number = 1
for day_idx, date in enumerate(dates):
    n_orders = orders_per_day[day_idx]
    # Allocate daily order count across branches, approximately 45/30/25%.
    raw_counts = branch_shares * n_orders
    branch_counts = np.floor(raw_counts).astype(int)
    for idx in np.argsort(-(raw_counts - branch_counts))[:n_orders - branch_counts.sum()]:
        branch_counts[idx] += 1

    for branch_idx, count in enumerate(branch_counts):
        if count == 0:
            continue
        branch_id = branch_ids[branch_idx]
        target = int(round(daily_revenue_targets[day_idx] * branch_shares[branch_idx]))
        raw_amounts = RNG.lognormal(mean=np.log(80_000), sigma=0.20, size=int(count))
        amounts = exact_integer_values(raw_amounts, target)

        for amount in amounts:
            # Time-of-day distribution weighted toward lunch and dinner.
            hour = int(RNG.choice(
                [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21],
                p=(np.array([0.025, 0.07, 0.13, 0.12, 0.08, 0.045, 0.035,
                         0.07, 0.13, 0.13, 0.105, 0.055], dtype=float)
               / np.sum([0.025, 0.07, 0.13, 0.12, 0.08, 0.045, 0.035,
                         0.07, 0.13, 0.13, 0.105, 0.055]))
            ))
            minute = int(RNG.integers(0, 60))
            order_datetime = date + pd.Timedelta(hours=hour, minutes=minute)

            order_type = RNG.choice(["Dine-in", "Takeaway"], p=[0.68, 0.32])
            table_id = None
            if order_type == "Dine-in":
                available = tables.loc[tables["branch_id"] == branch_id, "table_id"].tolist()
                table_id = str(RNG.choice(available))

            menu_id = str(RNG.choice(menu["menu_id"].to_numpy(), p=menu_prob))
            order_records.append({
                "order_id": f"ORD{order_number:04d}",
                "branch_id": branch_id,
                "order_datetime": order_datetime,
                "order_date": date.date().isoformat(),
                "order_hour": hour,
                "order_type": order_type,
                "table_id": table_id,
                "primary_menu_id": menu_id,
                "total_revenue": int(amount),
                "payment_method": str(RNG.choice(
                    ["Cash", "Debit/Credit Card", "QRIS"], p=[0.15, 0.25, 0.60]
                )),
                "customer_type": str(RNG.choice(
                    ["Walk-in", "Reservation"], p=[0.78, 0.22]
                )),
            })
            order_number += 1

orders = pd.DataFrame(order_records).sort_values("order_datetime").reset_index(drop=True)

# Correct branch revenue totals to exact target shares, preserving exact daily totals.
# Each day/branch group was allocated an exact share; adjust for rounding in the branch split.
# The branch/day targets are generated from the same daily revenue target and branch shares.
# Make branch revenue shares exact globally by scaling all rows within each branch.
target_total = 48_000_000
branch_targets = {
    "BR001": 21_600_000,
    "BR002": 14_400_000,
    "BR003": 12_000_000,
}
for branch_id, target in branch_targets.items():
    mask = orders["branch_id"] == branch_id
    orders.loc[mask, "total_revenue"] = exact_integer_values(
        orders.loc[mask, "total_revenue"].to_numpy(), target
    )

# The branch adjustment changes daily totals slightly. Normalize each day back to its target.
for date, target in zip(dates.date, daily_revenue_targets):
    mask = orders["order_date"] == date.isoformat()
    orders.loc[mask, "total_revenue"] = exact_integer_values(
        orders.loc[mask, "total_revenue"].to_numpy(), target
    )

# Reconcile branch targets after daily normalization by iterative proportional fitting.
# Fit a 7x3 revenue matrix to both exact daily and exact branch margins.
matrix = np.zeros((7, 3), dtype=float)
for i, date in enumerate(dates.date):
    for j, branch_id in enumerate(branch_ids):
        matrix[i, j] = orders.loc[
            (orders["order_date"] == date.isoformat()) &
            (orders["branch_id"] == branch_id), "total_revenue"
        ].sum()
row_targets = np.array(daily_revenue_targets, dtype=float)
col_targets = np.array([branch_targets[b] for b in branch_ids], dtype=float)
for _ in range(1000):
    matrix *= (row_targets / matrix.sum(axis=1))[:, None]
    matrix *= (col_targets / matrix.sum(axis=0))[None, :]
# Integer matrix with exact row and column totals via small residual transfer.
int_matrix = np.floor(matrix).astype(int)
# Fix row sums first.
for i in range(7):
    diff = int(row_targets[i]) - int(int_matrix[i].sum())
    fractions = matrix[i] - int_matrix[i]
    for j in np.argsort(-fractions)[:diff]:
        int_matrix[i, j] += 1
# Fix column sums with pairwise transfers that preserve each row total.
for j in range(3):
    diff = int(col_targets[j]) - int(int_matrix[:, j].sum())
    while diff != 0:
        if diff > 0:
            donor_cols = [k for k in range(3) if int_matrix[:, k].sum() > col_targets[k]]
            if not donor_cols:
                # Find any other column with surplus due to rounding.
                donor_cols = [k for k in range(3) if k != j and int_matrix[:, k].sum() > col_targets[k]]
            donor = donor_cols[0]
            rows_possible = np.where(int_matrix[:, donor] > 1)[0]
            i = int(rows_possible[0])
            int_matrix[i, donor] -= 1
            int_matrix[i, j] += 1
            diff -= 1
        else:
            recipient_cols = [k for k in range(3) if int_matrix[:, k].sum() < col_targets[k]]
            recipient = recipient_cols[0]
            rows_possible = np.where(int_matrix[:, j] > 1)[0]
            i = int(rows_possible[0])
            int_matrix[i, j] -= 1
            int_matrix[i, recipient] += 1
            diff += 1

for i, date in enumerate(dates.date):
    for j, branch_id in enumerate(branch_ids):
        idx = orders.index[
            (orders["order_date"] == date.isoformat()) &
            (orders["branch_id"] == branch_id)
        ].to_numpy()
        if len(idx) == 0:
            continue
        raw = orders.loc[idx, "total_revenue"].to_numpy(dtype=float)
        allocated = exact_integer_values(raw, int(int_matrix[i, j]))
        orders.loc[idx, "total_revenue"] = allocated

# Preparation time: precisely 25% delayed (>20 min) and exactly 22 min average.
n_orders = len(orders)
n_delayed = int(n_orders * 0.25)
prep_normal = RNG.integers(15, 21, size=n_orders - n_delayed).astype(float)
prep_delayed = RNG.uniform(30.0, 40.0, size=n_delayed)
target_prep_sum = n_orders * 22.0
prep_delayed += (target_prep_sum - prep_normal.sum() - prep_delayed.sum()) / n_delayed
prep = np.concatenate([prep_normal, prep_delayed])
RNG.shuffle(prep)
prep = np.round(prep, 1)
# Correct rounding residual on the final delayed observation without crossing 20 minutes.
delayed_positions = np.where(prep > 20)[0]
residual = round(target_prep_sum - prep.sum(), 1)
prep[delayed_positions[-1]] = round(prep[delayed_positions[-1]] + residual, 1)
orders["preparation_time_min"] = prep
orders["is_delayed"] = orders["preparation_time_min"] > 20
orders["order_status"] = np.where(orders["is_delayed"], "Delayed", "Completed")

# Food-cost ratio is menu-dependent and normalized to an aggregate 68% of revenue.
raw_ratio_map = menu.set_index("menu_id")["raw_food_cost_ratio"].to_dict()
raw_ratios = orders["primary_menu_id"].map(raw_ratio_map).astype(float).to_numpy()
weighted_raw_ratio = np.average(raw_ratios, weights=orders["total_revenue"])
normalizer = 0.68 / weighted_raw_ratio
adjusted_ratios = np.clip(raw_ratios * normalizer, 0.45, 0.86)
# Re-normalize after clipping so total food cost equals 68% of revenue.
weighted_adjusted = np.average(adjusted_ratios, weights=orders["total_revenue"])
adjusted_ratios *= 0.68 / weighted_adjusted
orders["food_cost"] = (orders["total_revenue"] * adjusted_ratios).round(2)
# Correct final rounding to preserve the 32% aggregate gross margin.
revenue_sum = float(orders["total_revenue"].sum())
cost_target = revenue_sum * 0.68
cost_delta = round(cost_target - orders["food_cost"].sum(), 2)
orders.loc[orders.index[-1], "food_cost"] += cost_delta
orders["gross_profit"] = (orders["total_revenue"] - orders["food_cost"]).round(2)

# Make the master menu costs consistent with adjusted item-level cost ratios.
menu_ratio_adjusted = menu["raw_food_cost_ratio"].to_numpy() * normalizer
menu_ratio_adjusted = np.clip(menu_ratio_adjusted, 0.45, 0.86)
menu_ratio_adjusted *= 0.68 / np.average(
    menu_ratio_adjusted,
    weights=np.array([orders.loc[orders["primary_menu_id"] == mid, "total_revenue"].sum()
                      for mid in menu["menu_id"]])
)
menu["food_cost_ratio"] = np.round(menu_ratio_adjusted, 4)
menu["unit_food_cost"] = (menu["selling_price"] * menu["food_cost_ratio"]).round(0).astype(int)
menu["gross_margin_pct"] = ((1 - menu["food_cost_ratio"]) * 100).round(1)
menu = menu.drop(columns=["raw_food_cost_ratio"])

# 5) Inventory: 48 records (16 tracked items x 3 branches), exactly 10 low-stock alerts.
inventory_rows = []
inventory_item_names = [
    "Beef", "Chicken", "Pasta", "Pizza Dough", "Mozzarella", "Tomato Sauce",
    "Lettuce", "Potato", "Mushroom", "Cooking Cream", "Soft Drink",
    "Lemon", "Bread Bun", "Pepperoni", "Cooking Oil", "Seasoning"
]
for b_idx, branch_id in enumerate(branch_ids):
    for i, item_name in enumerate(inventory_item_names):
        minimum = int(RNG.integers(8, 18))
        current = int(RNG.integers(minimum + 3, minimum + 30))
        inventory_rows.append({
            "inventory_id": f"INV{b_idx+1:02d}{i+1:02d}",
            "branch_id": branch_id,
            "item_name": item_name,
            "inventory_category": str(RNG.choice(
                ["Protein", "Dairy", "Produce", "Dry Goods", "Beverage"], 
                p=[0.22, 0.18, 0.20, 0.25, 0.15]
            )),
            "current_stock": current,
            "minimum_stock": minimum,
            "unit": str(RNG.choice(["kg", "pack", "unit", "liter"])),
            "unit_cost": int(RNG.integers(12000, 95000)),
        })
inventory = pd.DataFrame(inventory_rows)
low_indices = RNG.choice(inventory.index.to_numpy(), size=10, replace=False)
for idx in low_indices:
    inventory.loc[idx, "current_stock"] = max(
        0, int(inventory.loc[idx, "minimum_stock"]) - int(RNG.integers(1, 5))
    )
inventory["stock_status"] = np.where(
    inventory["current_stock"] < inventory["minimum_stock"], "Low Stock", "Sufficient"
)

# 6) Table usage: 3 branches x 7 days x 12 operating hours = 252 observations.
# Exact average occupancy is 55% (2,772 occupied table-hour slots out of 5,040).
usage_rows = []
n_slots = 3 * 7 * 12
occupied = RNG.binomial(20, 0.55, size=n_slots).astype(int)
target_occupied = int(n_slots * 20 * 0.55)
diff = target_occupied - int(occupied.sum())
while diff != 0:
    if diff > 0:
        candidates = np.where(occupied < 20)[0]
        i = int(RNG.choice(candidates))
        occupied[i] += 1
        diff -= 1
    else:
        candidates = np.where(occupied > 0)[0]
        i = int(RNG.choice(candidates))
        occupied[i] -= 1
        diff += 1

idx = 0
for branch_id in branch_ids:
    for date in dates:
        for hour in range(10, 22):
            used = int(occupied[idx])
            usage_rows.append({
                "branch_id": branch_id,
                "usage_date": date.date().isoformat(),
                "hour": hour,
                "occupied_tables": used,
                "total_tables": 20,
                "occupancy_rate_pct": round(used / 20 * 100, 1),
            })
            idx += 1
table_usage = pd.DataFrame(usage_rows)

# Export all data sets.
branches.to_csv(DATA_DIR / "branches.csv", index=False)
menu.to_csv(DATA_DIR / "menu.csv", index=False)
tables.to_csv(DATA_DIR / "tables.csv", index=False)
orders.to_csv(DATA_DIR / "orders.csv", index=False)
inventory.to_csv(DATA_DIR / "inventory.csv", index=False)
table_usage.to_csv(DATA_DIR / "table_usage.csv", index=False)

# Basic consistency checks.
assert len(orders) == 600
assert orders["order_date"].nunique() == 7
assert orders["total_revenue"].sum() == 48_000_000
assert round(orders["preparation_time_min"].mean(), 2) == 22.00
assert int(orders["is_delayed"].sum()) == 150
assert round(orders["gross_profit"].sum() / orders["total_revenue"].sum() * 100, 1) == 32.0
assert round(table_usage["occupied_tables"].sum() / table_usage["total_tables"].sum() * 100, 1) == 55.0
assert int((inventory["current_stock"] < inventory["minimum_stock"]).sum()) == 10

print("SAVORA synthetic data generated successfully.")
print(f"Orders             : {len(orders)}")
print(f"Period             : {orders['order_date'].min()} to {orders['order_date'].max()}")
print(f"Revenue            : Rp{orders['total_revenue'].sum():,.0f}")
print(f"Average prep time  : {orders['preparation_time_min'].mean():.2f} minutes")
print(f"Delayed orders     : {orders['is_delayed'].sum()} ({orders['is_delayed'].mean()*100:.1f}%)")
print(f"Gross profit margin: {orders['gross_profit'].sum()/orders['total_revenue'].sum()*100:.1f}%")
print(f"Table occupancy    : {table_usage['occupied_tables'].sum()/table_usage['total_tables'].sum()*100:.1f}%")
print(f"Low-stock records  : {(inventory['stock_status'] == 'Low Stock').sum()}")
