import Plot from "react-plotly.js";
import type { Data, Layout } from "plotly.js";
import type { ReactNode } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";

interface ChartPanelProps {
  title: string;
  description?: string;
  children?: ReactNode;
  data: Data[];
  layout?: Partial<Layout>;
  height?: number;
}

export const chartColors = {
  terra: "#AD7156",
  gold: "#B89A62",
  champagne: "#D5C29B",
  sage: "#71836D",
  taupe: "#B7AD9E",
  ink: "#292722",
  border: "#E8E2D8",
  grid: "#F0ECE4",
};

export function ChartPanel({
  title,
  description,
  children,
  data,
  layout,
  height = 290,
}: ChartPanelProps) {
  const hasData = data.some((trace) =>
    Object.entries(trace).some(([key, value]) =>
      ["x", "y", "lat", "lon", "values"].includes(key)
      && Array.isArray(value)
      && value.length > 0,
    ),
  );
  const defaultXAxis = {
    showgrid: false,
    linecolor: chartColors.border,
    tickfont: { color: "#81796D", size: 10 },
    zeroline: false,
    automargin: true,
  };
  const defaultYAxis = {
    showgrid: true,
    gridcolor: chartColors.grid,
    linecolor: chartColors.border,
    tickfont: { color: "#81796D", size: 10 },
    zeroline: false,
    automargin: true,
  };
  const defaultMargin = { l: 42, r: 16, t: 12, b: 42 };
  const chartLayout: Partial<Layout> = {
    autosize: true,
    height,
    paper_bgcolor: "rgba(255,255,255,0)",
    plot_bgcolor: "rgba(255,255,255,0)",
    colorway: [chartColors.terra, chartColors.gold, chartColors.sage, chartColors.ink],
    font: { family: "DM Sans, sans-serif", color: "#81796D", size: 11 },
    hoverlabel: {
      bgcolor: chartColors.ink,
      bordercolor: chartColors.ink,
      font: { family: "DM Sans, sans-serif", color: "#FFFFFF", size: 12 },
    },
    legend: {
      orientation: "h",
      y: -0.18,
      x: 0,
      font: { color: "#81796D", size: 10 },
    },
    ...layout,
    margin: { ...defaultMargin, ...layout?.margin },
    xaxis: { ...defaultXAxis, ...layout?.xaxis },
    yaxis: { ...defaultYAxis, ...layout?.yaxis },
  };

  return (
    <Card className="chart-card">
      <CardHeader>
        <div className="chart-heading">
          <div>
            <CardTitle>{title}</CardTitle>
            {description && <CardDescription>{description}</CardDescription>}
          </div>
          {children}
        </div>
      </CardHeader>
      <CardContent className="chart-content">
        {hasData ? (
          <Plot
            data={data}
            layout={chartLayout}
            config={{ displayModeBar: false, responsive: true, scrollZoom: false }}
            useResizeHandler
            style={{ width: "100%", height }}
          />
        ) : (
          <div className="chart-empty">No data for these filters.</div>
        )}
      </CardContent>
    </Card>
  );
}
