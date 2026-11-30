import { useMemo, useState } from "react";
import { Boxes, CircleAlert, Search, Store } from "lucide-react";
import type { Data } from "plotly.js";
import { useOutletContext } from "react-router-dom";
import { ChartPanel, chartColors } from "../components/ChartPanel";
import { MetricCard } from "../components/MetricCard";
import { ErrorState, LoadingState } from "../components/PageStates";
import { Badge } from "../components/ui/badge";
import { Input } from "../components/ui/input";
import { useApiData } from "../lib/useApiData";
import { formatRupiah } from "../lib/format";
import type { DashboardContext, InventoryData } from "../lib/types";

export function InventoryPage() {
  const { filters } = useOutletContext<DashboardContext>();
  const [search, setSearch] = useState("");
  const { data, error, loading } = useApiData<InventoryData>("/inventory", filters, false);

  const visibleItems = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase();
    return (data?.items ?? []).filter((item) =>
      `${item.item_name} ${item.branch_name} ${item.inventory_category}`.toLocaleLowerCase().includes(needle),
    );
  }, [data, search]);

  if (loading && !data) return <LoadingState />;
  if (error || !data) return <ErrorState message={error ?? "Inventory data is unavailable."} />;

  const chartItems = [...data.items]
    .sort((a, b) => a.current_stock / Math.max(a.minimum_stock, 1) - b.current_stock / Math.max(b.minimum_stock, 1))
    .slice(0, 12);
  const stockLabels = chartItems.map(({ item_name }) =>
    item_name.length > 20 ? `${item_name.slice(0, 19)}…` : item_name,
  );
  const stockDetails = chartItems.map(({ item_name, branch_name }) => `${item_name} · ${branch_name}`);
  const stockComparison: Data[] = [
    {
      type: "bar",
      orientation: "h",
      y: stockLabels,
      customdata: stockDetails,
      x: chartItems.map(({ current_stock }) => current_stock),
      name: "Current stock",
      marker: { color: chartColors.sage },
      hovertemplate: "%{customdata}<br>Current %{x}<extra></extra>",
    },
    {
      type: "scatter",
      mode: "markers",
      y: stockLabels,
      customdata: stockDetails,
      x: chartItems.map(({ minimum_stock }) => minimum_stock),
      name: "Minimum stock",
      marker: { color: chartColors.terra, size: 9, symbol: "line-ew", line: { width: 2, color: chartColors.terra } },
      hovertemplate: "%{customdata}<br>Minimum %{x}<extra></extra>",
    },
  ];
  const stockStatus: Data[] = [{
    type: "pie",
    hole: 0.68,
    labels: data.stock_status.map(({ status }) => status),
    values: data.stock_status.map(({ items }) => items),
    marker: {
      colors: data.stock_status.map(({ status }) => status === "Low Stock" ? chartColors.terra : chartColors.sage),
      line: { color: "#FFFFFF", width: 3 },
    },
    textinfo: "percent",
    hovertemplate: "%{label}<br>%{value} items · %{percent}<extra></extra>",
  }];

  return (
    <div className="page-content">
      <div className="page-intro">
        <p>Keep branch-level ingredient availability in view and identify items that need replenishment.</p>
        <span className="data-period"><span className="status-dot" /> Inventory is filtered by selected branches</span>
      </div>
      <div className="metrics-grid metrics-grid-three">
        <MetricCard label="Tracked Items" value={data.kpis.tracked_items.toLocaleString("id-ID")} caption="Inventory records across branches" icon={Boxes} accent="gold" />
        <MetricCard label="Low-stock Alerts" value={data.kpis.low_stock_items.toLocaleString("id-ID")} caption="Below the minimum stock level" icon={CircleAlert} accent={data.kpis.low_stock_items ? "terra" : "sage"} />
        <MetricCard label="Branches Selected" value={data.kpis.branches.toLocaleString("id-ID")} caption="Locations represented in the stock view" icon={Store} accent="sage" />
      </div>
      <div className="chart-grid chart-grid-lead">
        <ChartPanel title="Stock versus minimum" description="Lowest stock coverage across selected branches" data={stockComparison} height={390} layout={{ margin: { l: 145 }, xaxis: { title: { text: "Quantity on hand" }, rangemode: "tozero" }, yaxis: { showgrid: false, autorange: "reversed", automargin: true }, legend: { orientation: "h", y: -0.15, x: 0 } }} />
        <ChartPanel title="Stock status" description="Items meeting or below minimum levels" data={stockStatus} height={300} />
      </div>
      <section className="table-section">
        <div className="table-section-header">
          <div><h2>Inventory records</h2><p>{visibleItems.length} records · synthetic stock snapshot</p></div>
          <div className="search-field">
            <Search size={16} />
            <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search item or branch…" aria-label="Search inventory" />
          </div>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead><tr><th>Item</th><th>Branch</th><th>Category</th><th>On hand</th><th>Minimum</th><th>Unit cost</th><th>Status</th></tr></thead>
            <tbody>
              {visibleItems.map((item) => {
                const low = item.current_stock < item.minimum_stock;
                return (
                  <tr key={item.inventory_id}>
                    <td className="table-order-id">{item.item_name}</td>
                    <td>{item.branch_name.replace("SAVORA ", "")}</td>
                    <td>{item.inventory_category}</td>
                    <td>{item.current_stock} {item.unit}</td>
                    <td>{item.minimum_stock} {item.unit}</td>
                    <td className="table-amount">{formatRupiah(item.unit_cost)}</td>
                    <td><Badge tone={low ? "terra" : "sage"}>{low ? "Low stock" : "Sufficient"}</Badge></td>
                  </tr>
                );
              })}
              {!visibleItems.length && <tr><td className="empty-table" colSpan={7}>No inventory items match this search and branch selection.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
