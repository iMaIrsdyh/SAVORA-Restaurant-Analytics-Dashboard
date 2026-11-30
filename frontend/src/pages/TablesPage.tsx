import { useState } from "react";
import { Armchair, Clock3, Gauge, UsersRound } from "lucide-react";
import type { Data } from "plotly.js";
import { useOutletContext } from "react-router-dom";
import { ChartPanel, chartColors } from "../components/ChartPanel";
import { MetricCard } from "../components/MetricCard";
import { ErrorState, LoadingState } from "../components/PageStates";
import { useApiData } from "../lib/useApiData";
import { formatDate, formatPercent } from "../lib/format";
import type { DashboardContext, TablesData } from "../lib/types";

const pageSize = 12;

export function TablesPage() {
  const { filters } = useOutletContext<DashboardContext>();
  const [page, setPage] = useState(1);
  const { data, error, loading } = useApiData<TablesData>("/tables", filters, false);

  if (loading && !data) return <LoadingState />;
  if (error || !data) return <ErrorState message={error ?? "Table usage data is unavailable."} />;

  const hourly: Data[] = [{
    type: "scatter",
    mode: "lines+markers",
    x: data.occupancy_by_hour.map(({ hour }) => `${String(hour).padStart(2, "0")}:00`),
    y: data.occupancy_by_hour.map(({ occupancy }) => occupancy),
    line: { color: chartColors.sage, width: 2.5, shape: "spline" },
    marker: { color: chartColors.sage, size: 7, line: { color: "#FFFFFF", width: 2 } },
    hovertemplate: "%{x}<br>Occupancy %{y:.1f}%<extra></extra>",
    name: "Occupancy",
  }];
  const branchOccupancy: Data[] = [{
    type: "bar",
    orientation: "h",
    x: data.occupancy_by_branch.map(({ occupancy_rate }) => occupancy_rate),
    y: data.occupancy_by_branch.map(({ branch_name }) => branch_name.replace("SAVORA ", "")),
    marker: {
      color: data.occupancy_by_branch.map((branch) =>
        branch.occupancy_rate >= 70 ? chartColors.terra : branch.occupancy_rate <= 40 ? chartColors.taupe : chartColors.gold,
      ),
    },
    hovertemplate: "%{y}<br>Occupancy %{x:.1f}%<extra></extra>",
    name: "Occupancy",
  }];
  const lastPage = Math.max(1, Math.ceil(data.records.length / pageSize));
  const visibleRecords = data.records.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="page-content">
      <div className="page-intro">
        <p>Understand floor utilization across your branches and operating hours.</p>
        <span className="data-period"><span className="status-dot" /> Category selection does not affect table usage</span>
      </div>
      <div className="metrics-grid metrics-grid-three">
        <MetricCard label="Average Occupancy" value={formatPercent(data.kpis.average_occupancy)} caption="Weighted by recorded table capacity" icon={Gauge} accent="sage" />
        <MetricCard label="Peak Operating Hour" value={data.kpis.peak_hour === null ? "—" : `${String(data.kpis.peak_hour).padStart(2, "0")}:00`} caption="Highest average occupancy" icon={Clock3} accent="gold" />
        <MetricCard label="Tables in Selected Branches" value={data.kpis.table_count.toLocaleString("id-ID")} caption="Registered floor tables" icon={Armchair} accent="terra" />
      </div>
      <div className="chart-grid chart-grid-lead">
        <ChartPanel title="Occupancy by hour" description="Average table utilization throughout service" data={hourly} height={300} layout={{ yaxis: { ticksuffix: "%", range: [0, 100] }, xaxis: { type: "category" }, showlegend: false, shapes: [{ type: "line", xref: "paper", x0: 0, x1: 1, y0: 70, y1: 70, line: { color: chartColors.terra, dash: "dot", width: 1 } }] }} />
        <ChartPanel title="Occupancy by branch" description="Filtered table utilization by location" data={branchOccupancy} height={300} layout={{ margin: { l: 130 }, xaxis: { range: [0, 100], ticksuffix: "%" }, yaxis: { showgrid: false, categoryorder: "total ascending", automargin: true }, showlegend: false }} />
      </div>
      <section className="table-section">
        <div className="table-section-header">
          <div>
            <h2>Table usage records</h2>
            <p>{data.records.length.toLocaleString("id-ID")} hourly observations</p>
          </div>
          <div className="record-count"><UsersRound size={15} /> {data.records.length.toLocaleString("id-ID")} records</div>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr><th>Date</th><th>Branch</th><th>Hour</th><th>Occupied</th><th>Capacity</th><th>Occupancy</th><th>Utilization</th></tr>
            </thead>
            <tbody>
              {visibleRecords.map((record) => (
                <tr key={`${record.branch_id}-${record.usage_date}-${record.hour}`}>
                  <td>{formatDate(record.usage_date)}</td>
                  <td>{record.branch_name.replace("SAVORA ", "")}</td>
                  <td>{String(record.hour).padStart(2, "0")}:00</td>
                  <td>{record.occupied_tables}</td>
                  <td>{record.total_tables}</td>
                  <td className="table-amount">{formatPercent(record.occupancy_rate_pct)}</td>
                  <td>
                    <span className={`occupancy-level ${record.occupancy_rate_pct >= 70 ? "occupancy-high" : record.occupancy_rate_pct <= 40 ? "occupancy-low" : "occupancy-balanced"}`}>
                      {record.occupancy_rate_pct >= 70 ? "High" : record.occupancy_rate_pct <= 40 ? "Low" : "Balanced"}
                    </span>
                  </td>
                </tr>
              ))}
              {!data.records.length && <tr><td className="empty-table" colSpan={7}>No table records match the selected date and branches.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="table-pagination">
          <span>Showing {data.records.length ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, data.records.length)} of {data.records.length}</span>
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
