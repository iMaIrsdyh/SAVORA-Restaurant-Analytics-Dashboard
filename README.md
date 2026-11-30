# SAVORA Restaurant Analytics

SAVORA is a restaurant business intelligence application for a fictional
Western Casual Dining brand. The React/TypeScript client communicates with a
FastAPI service; Pandas and NumPy process the original synthetic CSV datasets.

## Run locally

Install the Python dependencies from the project root:

```powershell
python -m pip install -r requirements.txt
```

Start the API from the project root:

```powershell
python -m uvicorn backend.main:app --reload
```

In another terminal, install and start the frontend:

```powershell
Set-Location frontend
npm install
npm run dev
```

Open the Vite URL (normally `http://localhost:5173`). The API is available at
`http://localhost:8000/api`, with interactive OpenAPI documentation at
`http://localhost:8000/docs`. Set `VITE_API_BASE_URL` in a frontend `.env` file
if the API is hosted elsewhere.

## Application modules

- Overview: revenue, orders, table occupancy, margin, locations, and insights.
- Orders: searchable, sortable, paginated transactions and CSV export.
- Tables: occupancy trends and filtered table usage records.
- Kitchen: preparation and delay performance by station.
- Inventory: branch stock levels and low-stock alerts.
- Sales & Reports: revenue, food cost, profit, and branch comparisons.

## Dataset and interpretation

All records are synthetic and intended for academic demonstration. The
dashboard uses the CSV files in `data/` and does not fabricate transactions.
Each transaction has a representative `primary_menu_id` for category analysis;
`total_revenue` remains the full order bill and is never multiplied by menu
joins.

To regenerate the source CSVs:

```powershell
python utils/generate_data.py
```

To validate their relationships:

```powershell
python -m utils.check_data
```

Run the backend analytics tests from the project root:

```powershell
python -m unittest backend.test_analytics
```

The original Streamlit interface has been replaced as the primary frontend.
The existing dataset generation and data quality utilities remain available.
