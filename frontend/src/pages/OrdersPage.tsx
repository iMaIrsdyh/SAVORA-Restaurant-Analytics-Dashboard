import { useEffect, useState } from "react";
import {
  ArrowDownWideNarrow,
  ArrowUpWideNarrow,
  CheckCircle2,
  Clock3,
  Download,
  Search,
  ShoppingBag,
  Timer,
} from "lucide-react";
import type { Data } from "plotly.js";
import { useOutletContext } from "react-router-dom";
import { ChartPanel, chartColors } from "../components/ChartPanel";
import { MetricCard } from "../components/MetricCard";
import { ErrorState, LoadingState } from "../components/PageStates";
import { Badge } from "../components/ui/badge";
import { Input } from "../components/ui/input";
import { exportUrl, filterParams } from "../lib/api";
import { formatDateTime, formatRupiah } from "../lib/format";
import { useApiData } from "../lib/useApiData";
import type { DashboardContext, OrdersData } from "../lib/types";

const pageSize = 10;

export function OrdersPage() {
  const { filters } = useOutletContext<DashboardContext>();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState("order_datetime");
  const [sortOrder, setSortOrder] = useState("desc");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const { data, error, loading } = useApiData<OrdersData>(
    "/orders",
    filters,
    true,
    {
      page: String(page),
      page_size: String(pageSize),
      sort_by: sortBy,
      sort_order: sortOrder,
      search: debouncedSearch,
    },
  );

  if (loading && !data) return <LoadingState />;
  if (error || !data) return <ErrorState message={error ?? "Order data is unavailable."} />;

  const hourChart: Data[] = [{
    type: "bar",
    x: data.by_hour.map(({ order_hour }) => `${String(order_hour).padStart(2, "0")}:00`),
    y: data.by_hour.map(({ orders }) => orders),
    marker: { color: chartColors.terra, line: { color: "#FFFFFF", width: 1 } },
    hovertemplate: "%{x}<br>%{y} orders<extra></extra>",
    name: "Orders",
  }];
  const statusChart: Data[] = [{
    type: "pie",
    hole: 0.68,
    labels: data.by_status.map(({ status }) => status),
    values: data.by_status.map(({ orders }) => orders),
    marker: {
      colors: data.by_status.map(({ status }) =>
        status === "Completed" ? chartColors.sage : status === "Delayed" ? chartColors.terra : chartColors.gold,
      ),
      line: { color: "#FFFFFF", width: 3 },
    },
    textinfo: "percent",
    hovertemplate: "%{label}<br>%{value} orders · %{percent}<extra></extra>",
  }];
  const typeChart: Data[] = [{
    type: "pie",
    hole: 0.68,
    labels: data.by_type.map(({ type }) => type),
    values: data.by_type.map(({ orders }) => orders),
    marker: { colors: [chartColors.terra, chartColors.gold], line: { color: "#FFFFFF", width: 3 } },
    textinfo: "percent",
    hovertemplate: "%{label}<br>%{value} orders · %{percent}<extra></extra>",
  }];

  const exportParams = filterParams(filters);
  exportParams.set("search", debouncedSearch);
  const exportLink = exportUrl("/orders/export.csv", exportParams);
  const lastPage = Math.max(1, Math.ceil(data.total / pageSize));

  function sort(column: string) {
    if (column === sortBy) {
      setSortOrder((current) => current === "asc" ? "desc" : "asc");
    } else {
      setSortBy(column);
      setSortOrder("asc");
    }
    setPage(1);
  }

  function sortIndicator(column: string) {
    if (sortBy !== column) return null;
    return sortOrder === "asc"
      ? <ArrowUpWideNarrow size={13} />
      : <ArrowDownWideNarrow size={13} />;
  }

  return (
    <div className="page-content">
      <div className="page-intro">
        <p>Explore transaction activity, service speed, and order completion across your branches.</p>
        <span className="data-period"><span className="status-dot" /> {data.total.toLocaleString("id-ID")} matching transactions</span>
      </div>

      <div className="metrics-grid metrics-grid-four">
        <MetricCard label="Total Orders" value={data.summary.total_orders.toLocaleString("id-ID")} caption="Transactions in the selected period" icon={ShoppingBag} accent="terra" />
        <MetricCard label="Completed Orders" value={data.summary.completed_orders.toLocaleString("id-ID")} caption="Successfully completed transactions" icon={CheckCircle2} accent="sage" />
        <MetricCard label="Delayed Orders" value={data.summary.delayed_orders.toLocaleString("id-ID")} caption="Preparation exceeded 20 minutes" icon={Clock3} accent="gold" />
        <MetricCard label="Average Preparation" value={`${data.summary.average_preparation_time.toLocaleString("id-ID", { maximumFractionDigits: 1 })} min`} caption="Average order preparation time" icon={Timer} accent="sage" />
      </div>

      <div className="chart-grid chart-grid-lead">
        <ChartPanel title="Orders by hour" description="Transaction volume by order time" data={hourChart} height={260} layout={{ xaxis: { type: "category", tickangle: 0 }, yaxis: { rangemode: "tozero" }, showlegend: false }} />
        <ChartPanel title="Order status" description="Completion and service outcomes" data={statusChart} height={260} />
      </div>
      <div className="chart-grid chart-grid-half">
        <ChartPanel title="Order type" description="Dining room and takeaway mix" data={typeChart} height={260} />
        <div className="orders-note-card">
          <div className="orders-note-icon"><ShoppingBag size={18} /></div>
          <div className="eyebrow">Transaction register</div>
          <h2>Every order, clearly accounted for.</h2>
          <p>Search by order ID, sort columns, and export the records matching your global filters.</p>
        </div>
      </div>

      <section className="table-section">
        <div className="table-section-header">
          <div>
            <h2>Transaction records</h2>
            <p>{data.total.toLocaleString("id-ID")} orders · Page {page} of {lastPage}</p>
          </div>
          <div className="table-actions">
            <div className="search-field">
              <Search size={16} />
              <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search order ID…" aria-label="Search order ID" />
            </div>
            <a className="button button-outline button-default export-button" href={exportLink}>
              <Download size={15} /> Export CSV
            </a>
          </div>
        </div>
        <div className="table-scroll">
          <table className="data-table orders-table">
            <thead>
              <tr>
                {[
                  ["order_id", "Order ID"],
                  ["order_datetime", "Date & time"],
                  ["branch_name", "Branch"],
                  ["order_type", "Order type"],
                  ["menu_name", "Primary menu"],
                  ["category", "Category"],
                  ["total_revenue", "Revenue"],
                  ["preparation_time_min", "Prep time"],
                  ["order_status", "Status"],
                  ["payment_method", "Payment"],
                ].map(([column, label]) => (
                  <th key={column}>
                    <button className="sort-button" onClick={() => sort(column)} type="button">
                      {label}{sortIndicator(column)}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.items.map((order) => (
                <tr key={order.order_id}>
                  <td className="table-order-id">{order.order_id}</td>
                  <td>{formatDateTime(order.order_datetime)}</td>
                  <td>{order.branch_name.replace("SAVORA ", "")}</td>
                  <td>{order.order_type}</td>
                  <td>{order.menu_name}</td>
                  <td><span className="table-category">{order.category}</span></td>
                  <td className="table-amount">{formatRupiah(order.total_revenue)}</td>
                  <td>{order.preparation_time_min.toLocaleString("id-ID", { maximumFractionDigits: 1 })} min</td>
                  <td>
                    <Badge tone={order.order_status === "Completed" ? "sage" : order.order_status === "Delayed" ? "terra" : "gold"}>
                      {order.order_status}
                    </Badge>
                  </td>
                  <td>{order.payment_method}</td>
                </tr>
              ))}
              {!data.items.length && (
                <tr><td className="empty-table" colSpan={10}>No transactions match the current filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="table-pagination">
          <span>Showing {data.total ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, data.total)} of {data.total}</span>
          <div>
            <button type="button" className="pagination-button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button>
            <span className="pagination-current">{page} / {lastPage}</span>
            <button type="button" className="pagination-button" disabled={page >= lastPage} onClick={() => setPage((value) => value + 1)}>Next</button>
          </div>
        </div>
      </section>
    </div>
  );
}
