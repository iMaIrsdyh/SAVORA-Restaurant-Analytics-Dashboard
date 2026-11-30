import {
  ArrowDownRight,
  Banknote,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  MapPin,
  ShoppingBag,
  Sparkles,
  UsersRound,
} from "lucide-react";
import type { Data, Layout } from "plotly.js";
import { ChartPanel, chartColors } from "../components/ChartPanel";
import { MetricCard } from "../components/MetricCard";
import { ErrorState, LoadingState } from "../components/PageStates";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { formatPercent, formatRupiah } from "../lib/format";
import { useApiData } from "../lib/useApiData";
import type { DashboardContext, OverviewData } from "../lib/types";
import { useOutletContext } from "react-router-dom";

export function OverviewPage() {
  const { filters } = useOutletContext<DashboardContext>();
  const { data, error, loading } = useApiData<OverviewData>("/overview", filters);

  if (loading && !data) return <LoadingState />;
  if (error || !data) return <ErrorState message={error ?? "Overview data is unavailable."} />;

  const kpis = data.kpis;
  const revenueTrend: Data[] = [{
    type: "scatter",
    mode: "lines+markers",
    x: data.revenue_trend.map(({ date }) => date),
    y: data.revenue_trend.map(({ revenue }) => revenue),
    line: { color: chartColors.terra, width: 2.5, shape: "spline" },
    marker: { color: "#FFFFFF", line: { color: chartColors.terra, width: 2 }, size: 8 },
    hovertemplate: "%{x|%d %b}<br>Rp%{y:,.0f}<extra></extra>",
    name: "Revenue",
  }];
  const revenueCategory: Data[] = [{
    type: "bar",
    orientation: "h",
    x: data.revenue_by_category.map(({ revenue }) => revenue),
    y: data.revenue_by_category.map(({ category }) => category),
    marker: {
      color: data.revenue_by_category.map((_, index) =>
        [chartColors.terra, chartColors.gold, chartColors.sage, chartColors.taupe][index % 4],
      ),
    },
    hovertemplate: "%{y}<br>Rp%{x:,.0f}<extra></extra>",
    name: "Revenue",
  }];
  const branchSales: Data[] = [{
    type: "bar",
    x: data.sales_by_branch.map(({ branch }) => branch),
    y: data.sales_by_branch.map(({ revenue }) => revenue),
    marker: { color: chartColors.gold },
    hovertemplate: "%{x}<br>Rp%{y:,.0f}<extra></extra>",
    name: "Revenue",
  }];
  const orderType: Data[] = [{
    type: "pie",
    hole: 0.7,
    labels: data.order_types.map(({ type }) => type),
    values: data.order_types.map(({ orders }) => orders),
    marker: { colors: [chartColors.terra, chartColors.gold], line: { color: "#fff", width: 3 } },
    textinfo: "percent",
    textposition: "inside",
    hovertemplate: "%{label}<br>%{value} orders · %{percent}<extra></extra>",
    sort: false,
    showlegend: true,
  }];
  const paymentMethods: Data[] = [{
    type: "pie",
    hole: 0.7,
    labels: data.payment_methods.map(({ method }) => method),
    values: data.payment_methods.map(({ orders }) => orders),
    marker: {
      colors: [chartColors.sage, chartColors.gold, chartColors.terra],
      line: { color: "#fff", width: 3 },
    },
    textinfo: "percent",
    textposition: "inside",
    hovertemplate: "%{label}<br>%{value} transactions · %{percent}<extra></extra>",
    sort: false,
    showlegend: true,
  }];
  const locations: Data[] = [{
    type: "scattergeo",
    mode: "markers+text",
    lat: data.branch_locations.map(({ latitude }) => latitude),
    lon: data.branch_locations.map(({ longitude }) => longitude),
    text: data.branch_locations.map(({ branch_name }) => branch_name),
    textposition: data.branch_locations.map(({ city }) =>
      city === "Bukittinggi" ? "top left" : city === "Payakumbuh" ? "bottom right" : "top center",
    ),
    customdata: data.branch_locations.map(({ city }) => city),
    textfont: { color: chartColors.ink, size: 10 },
    marker: {
      color: chartColors.terra,
      size: 13,
      line: { color: "#FFFFFF", width: 2 },
    },
    hovertemplate: "%{text}<br>%{customdata}<br>%{lat:.4f}, %{lon:.4f}<extra></extra>",
    name: "Branches",
  }];
  const latitudes = data.branch_locations.map(({ latitude }) => latitude);
  const longitudes = data.branch_locations.map(({ longitude }) => longitude);
  const geoBounds = data.branch_locations.length
    ? {
        minLatitude: Math.min(...latitudes),
        maxLatitude: Math.max(...latitudes),
        minLongitude: Math.min(...longitudes),
        maxLongitude: Math.max(...longitudes),
        latitudePadding: Math.max(0.15, (Math.max(...latitudes) - Math.min(...latitudes)) * 0.18),
        longitudePadding: Math.max(0.15, (Math.max(...longitudes) - Math.min(...longitudes)) * 0.18),
      }
    : null;
  const geoLayout: Partial<Layout> = {
    geo: {
      scope: "world",
      projection: { type: "mercator" },
      ...(geoBounds ? {
        center: {
          lat: (geoBounds.minLatitude + geoBounds.maxLatitude) / 2,
          lon: (geoBounds.minLongitude + geoBounds.maxLongitude) / 2,
        },
        lataxis: {
          range: [
            geoBounds.minLatitude - geoBounds.latitudePadding,
            geoBounds.maxLatitude + geoBounds.latitudePadding,
          ],
        },
        lonaxis: {
          range: [
            geoBounds.minLongitude - geoBounds.longitudePadding,
            geoBounds.maxLongitude + geoBounds.longitudePadding,
          ],
        },
      } : {}),
      showland: true,
      landcolor: "#F0ECE4",
      showocean: true,
      oceancolor: "#F7F5F0",
      showcountries: true,
      countrycolor: "#E8E2D8",
      showcoastlines: false,
      showframe: false,
    },
    margin: { l: 8, r: 8, t: 8, b: 8 },
  };

  return (
    <div className="page-content">
      <div className="page-intro">
        <p>Monitor sales, operations, and profitability across all SAVORA branches.</p>
        <span className="data-period"><span className="status-dot" /> Live from 600 synthetic transactions</span>
      </div>

      <div className="metrics-grid">
        <MetricCard label="Total Revenue" value={formatRupiah(kpis.total_revenue, true)} caption="Gross sales in selected period" icon={CircleDollarSign} accent="terra" />
        <MetricCard label="Total Orders" value={kpis.total_orders.toLocaleString("id-ID")} caption="Completed and active transactions" icon={ShoppingBag} accent="gold" />
        <MetricCard label="Average Preparation" value={`${kpis.average_preparation_time.toLocaleString("id-ID", { maximumFractionDigits: 1 })} min`} caption="Kitchen preparation time" icon={Clock3} accent="sage" />
        <MetricCard label="Delayed Orders" value={formatPercent(kpis.delayed_order_rate)} caption={`${kpis.delayed_orders.toLocaleString("id-ID")} orders over 20 minutes`} icon={ArrowDownRight} accent="terra" />
        <MetricCard label="Occupancy Rate" value={formatPercent(kpis.occupancy_rate)} caption="Selected table usage records" icon={UsersRound} accent="gold" />
        <MetricCard label="Gross Profit Margin" value={formatPercent(kpis.gross_profit_margin)} caption={`${formatRupiah(kpis.gross_profit, true)} gross profit`} icon={Banknote} accent="sage" />
      </div>

      <div className="chart-grid chart-grid-lead">
        <ChartPanel
          title="Revenue trend"
          description="Daily sales across the selected period"
          data={revenueTrend}
          height={315}
          layout={{
            xaxis: { type: "date", tickformat: "%d %b", nticks: 7 },
            yaxis: { tickprefix: "Rp", tickformat: "~s" },
            showlegend: false,
            hovermode: "x unified",
          }}
        />
        <ChartPanel
          title="Revenue by category"
          description="Sales by primary menu category"
          data={revenueCategory}
          height={315}
          layout={{
            xaxis: { tickprefix: "Rp", tickformat: "~s" },
            yaxis: { showgrid: false, categoryorder: "total ascending" },
            showlegend: false,
          }}
        />
      </div>

      <div className="chart-grid chart-grid-thirds">
        <ChartPanel
          title="Sales by branch"
          description="Branch revenue comparison"
          data={branchSales}
          height={280}
          layout={{
            yaxis: { tickprefix: "Rp", tickformat: "~s" },
            showlegend: false,
          }}
        />
        <ChartPanel
          title="Order type"
          description="Dine-in and takeaway mix"
          data={orderType}
          height={280}
          layout={{ showlegend: true, legend: { orientation: "h", y: -0.14, x: 0 } }}
        />
        <ChartPanel
          title="Payment methods"
          description="Transaction tender mix"
          data={paymentMethods}
          height={280}
          layout={{ showlegend: true, legend: { orientation: "h", y: -0.14, x: 0 } }}
        />
      </div>

      <div className="chart-grid chart-grid-map">
        <ChartPanel
          title="Branch locations"
          description="SAVORA restaurants across West Sumatra"
          data={locations}
          layout={geoLayout}
          height={315}
        />
        <Card className="insights-card">
          <CardHeader>
            <div className="insights-title-row">
              <span className="insights-icon"><Sparkles size={16} /></span>
              <div>
                <CardTitle>Management insights</CardTitle>
                <p className="card-description">Signals from your selected data</p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="insights-list">
            {data.insights.length ? data.insights.map((insight) => (
              <article className={`insight-item insight-${insight.level}`} key={insight.title}>
                <div className="insight-item-top">
                  <span>{insight.title}</span>
                  <strong>{insight.metric}</strong>
                </div>
                <p>{insight.description}</p>
                <div className="insight-action"><CheckCircle2 size={14} /> {insight.action}</div>
              </article>
            )) : (
              <div className="insights-empty">
                <MapPin size={20} />
                <span>No alerts for this selection. Business indicators are within the configured thresholds.</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
