import { useOutletContext } from "react-router-dom";
import { Banknote, Download, Percent, ReceiptText, WalletCards } from "lucide-react";
import type { Data } from "plotly.js";
import { ChartPanel, chartColors } from "../components/ChartPanel";
import { MetricCard } from "../components/MetricCard";
import { ErrorState, LoadingState } from "../components/PageStates";
import { useApiData } from "../lib/useApiData";
import { exportUrl, filterParams } from "../lib/api";
import { formatPercent, formatRupiah } from "../lib/format";
import type { DashboardContext, ReportsData } from "../lib/types";

export function ReportsPage() {
  const { filters } = useOutletContext<DashboardContext>();
  const { data, error, loading } = useApiData<ReportsData>("/reports", filters);

  if (loading && !data) return <LoadingState />;
  if (error || !data) return <ErrorState message={error ?? "Financial reports are unavailable."} />;

  const daily: Data[] = [
    {
      type: "bar",
      x: data.daily.map(({ date }) => date),
      y: data.daily.map(({ revenue }) => revenue),
      name: "Revenue",
      marker: { color: chartColors.terra },
      hovertemplate: "%{x|%d %b}<br>Revenue Rp%{y:,.0f}<extra></extra>",
    },
    {
      type: "bar",
      x: data.daily.map(({ date }) => date),
      y: data.daily.map(({ food_cost }) => food_cost),
      name: "Food cost",
      marker: { color: chartColors.taupe },
      hovertemplate: "%{x|%d %b}<br>Food cost Rp%{y:,.0f}<extra></extra>",
    },
    {
      type: "bar",
      x: data.daily.map(({ date }) => date),
      y: data.daily.map(({ gross_profit }) => gross_profit),
      name: "Gross profit",
      marker: { color: chartColors.sage },
      hovertemplate: "%{x|%d %b}<br>Gross profit Rp%{y:,.0f}<extra></extra>",
    },
  ];
  const category: Data[] = [{
    type: "bar",
    orientation: "h",
    y: data.categories.map(({ category }) => category),
    x: data.categories.map(({ revenue }) => revenue),
    marker: { color: chartColors.gold },
    hovertemplate: "%{y}<br>Revenue Rp%{x:,.0f}<extra></extra>",
    name: "Revenue",
  }];
  const exportLink = exportUrl("/reports/export.csv", filterParams(filters));

  return (
    <div className="page-content">
      <div className="page-intro">
        <p>Understand revenue composition, food cost, and gross profit to guide your next decision.</p>
        <a className="button button-outline button-default export-button" href={exportLink}>
          <Download size={15} /> Export branch report
        </a>
      </div>
      <div className="metrics-grid metrics-grid-four">
        <MetricCard label="Total Revenue" value={formatRupiah(data.kpis.total_revenue, true)} caption="Full transaction bill value" icon={Banknote} accent="terra" />
        <MetricCard label="Food Cost" value={formatRupiah(data.kpis.food_cost, true)} caption="Recorded order food costs" icon={WalletCards} accent="gold" />
        <MetricCard label="Gross Profit" value={formatRupiah(data.kpis.gross_profit, true)} caption="Revenue less food cost" icon={ReceiptText} accent="sage" />
        <MetricCard label="Gross Profit Margin" value={formatPercent(data.kpis.gross_profit_margin)} caption="Weighted by transaction revenue" icon={Percent} accent="gold" />
      </div>
      <div className="chart-grid chart-grid-lead">
        <ChartPanel title="Revenue, food cost & gross profit" description="Daily financial performance" data={daily} height={320} layout={{ barmode: "group", xaxis: { type: "date", tickformat: "%d %b" }, yaxis: { tickprefix: "Rp", tickformat: "~s" }, legend: { orientation: "h", y: 1.12, x: 0 } }} />
        <ChartPanel title="Revenue by category" description="Revenue by primary menu category" data={category} height={320} layout={{ margin: { l: 120 }, xaxis: { tickprefix: "Rp", tickformat: "~s" }, yaxis: { showgrid: false, categoryorder: "total ascending", automargin: true }, showlegend: false }} />
      </div>
      <section className="table-section">
        <div className="table-section-header">
          <div><h2>Branch financial summary</h2><p>Revenue, food cost, and gross margin for each selected branch</p></div>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead><tr><th>Branch</th><th>Orders</th><th>Revenue</th><th>Food cost</th><th>Gross profit</th><th>Gross margin</th></tr></thead>
            <tbody>
              {data.branches.map((branch) => (
                <tr key={branch.branch_id}>
                  <td className="table-order-id">{branch.branch_name}</td>
                  <td>{branch.orders.toLocaleString("id-ID")}</td>
                  <td className="table-amount">{formatRupiah(branch.revenue)}</td>
                  <td>{formatRupiah(branch.food_cost)}</td>
                  <td>{formatRupiah(branch.gross_profit)}</td>
                  <td><span className="occupancy-level occupancy-balanced">{formatPercent(branch.gross_margin_pct)}</span></td>
                </tr>
              ))}
              {!data.branches.length && <tr><td className="empty-table" colSpan={6}>No financial records match the selected filters.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
