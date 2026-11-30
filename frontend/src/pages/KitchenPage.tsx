import { useOutletContext } from "react-router-dom";
import { ChefHat, Clock3, Flame, Timer } from "lucide-react";
import type { Data } from "plotly.js";
import { ChartPanel, chartColors } from "../components/ChartPanel";
import { MetricCard } from "../components/MetricCard";
import { ErrorState, LoadingState } from "../components/PageStates";
import { useApiData } from "../lib/useApiData";
import { formatPercent } from "../lib/format";
import type { DashboardContext, KitchenData } from "../lib/types";

export function KitchenPage() {
  const { filters } = useOutletContext<DashboardContext>();
  const { data, error, loading } = useApiData<KitchenData>("/kitchen", filters);

  if (loading && !data) return <LoadingState />;
  if (error || !data) return <ErrorState message={error ?? "Kitchen analytics are unavailable."} />;

  const preparation: Data[] = [{
    type: "bar",
    x: data.stations.map(({ kitchen_station }) => kitchen_station),
    y: data.stations.map(({ average_preparation_time }) => average_preparation_time),
    marker: { color: chartColors.gold },
    hovertemplate: "%{x}<br>%{y:.1f} minutes<extra></extra>",
    name: "Average preparation",
  }];
  const delayed: Data[] = [{
    type: "bar",
    x: data.stations.map(({ kitchen_station }) => kitchen_station),
    y: data.stations.map(({ delayed_rate }) => delayed_rate),
    marker: {
      color: data.stations.map(({ delayed_rate }) => delayed_rate > 15 ? chartColors.terra : chartColors.sage),
    },
    hovertemplate: "%{x}<br>%{y:.1f}% delayed<extra></extra>",
    name: "Delayed rate",
  }];

  return (
    <div className="page-content">
      <div className="page-intro">
        <p>Monitor station throughput and service delays against your kitchen targets.</p>
        <span className="data-period"><span className="status-dot" /> Targets: 20 min preparation · below 15% delayed</span>
      </div>
      <div className="metrics-grid metrics-grid-three">
        <MetricCard label="Average Preparation" value={`${data.kpis.average_preparation_time.toLocaleString("id-ID", { maximumFractionDigits: 1 })} min`} caption="20-minute service target" icon={Timer} accent="gold" />
        <MetricCard label="Delayed Order Rate" value={formatPercent(data.kpis.delayed_order_rate)} caption="Target: below 15%" icon={Clock3} accent={data.kpis.delayed_order_rate > 15 ? "terra" : "sage"} />
        <MetricCard label="Orders Prepared" value={data.kpis.order_count.toLocaleString("id-ID")} caption="Orders in the selected period" icon={ChefHat} accent="sage" />
      </div>
      <div className="chart-grid chart-grid-half">
        <ChartPanel title="Preparation by station" description="Average minutes per kitchen station" data={preparation} height={315} layout={{ yaxis: { title: { text: "Minutes" }, rangemode: "tozero" }, showlegend: false, shapes: [{ type: "line", xref: "paper", x0: 0, x1: 1, y0: 20, y1: 20, line: { color: chartColors.terra, dash: "dot", width: 1.5 } }], annotations: [{ xref: "paper", x: 1, y: 20, text: "20 min target", showarrow: false, xanchor: "right", yshift: 10, font: { color: chartColors.terra, size: 10 } }] }} />
        <ChartPanel title="Delayed rate by station" description="Share of orders taking more than 20 minutes" data={delayed} height={315} layout={{ yaxis: { ticksuffix: "%", range: [0, Math.max(25, ...data.stations.map(({ delayed_rate }) => delayed_rate))] }, showlegend: false, shapes: [{ type: "line", xref: "paper", x0: 0, x1: 1, y0: 15, y1: 15, line: { color: chartColors.gold, dash: "dot", width: 1.5 } }] }} />
      </div>
      <section className="table-section">
        <div className="table-section-header">
          <div><h2>Kitchen performance summary</h2><p>Station-level workload and service timing</p></div>
          <div className="record-count"><Flame size={15} /> 20 min prep benchmark</div>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead><tr><th>Station</th><th>Orders</th><th>Average prep time</th><th>Delayed orders</th><th>Service level</th></tr></thead>
            <tbody>
              {data.stations.map((station) => (
                <tr key={station.kitchen_station}>
                  <td className="table-order-id">{station.kitchen_station}</td>
                  <td>{station.order_count.toLocaleString("id-ID")}</td>
                  <td>{station.average_preparation_time.toLocaleString("id-ID", { maximumFractionDigits: 1 })} min</td>
                  <td>{formatPercent(station.delayed_rate)}</td>
                  <td><span className={`occupancy-level ${station.delayed_rate > 15 ? "occupancy-high" : "occupancy-balanced"}`}>{station.delayed_rate > 15 ? "Review" : "On target"}</span></td>
                </tr>
              ))}
              {!data.stations.length && <tr><td className="empty-table" colSpan={5}>No orders match the selected filters.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
