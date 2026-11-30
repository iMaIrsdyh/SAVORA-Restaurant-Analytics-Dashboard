import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface MetricCardProps {
  label: string;
  value: string;
  caption: string;
  icon: LucideIcon;
  accent?: "terra" | "gold" | "sage" | "ink";
  suffix?: ReactNode;
}

export function MetricCard({
  label,
  value,
  caption,
  icon: Icon,
  accent = "terra",
  suffix,
}: MetricCardProps) {
  return (
    <article className="metric-card">
      <div className="metric-card-top">
        <span className="metric-label">{label}</span>
        <span className={`metric-icon metric-icon-${accent}`}><Icon size={17} strokeWidth={1.8} /></span>
      </div>
      <div className="metric-value-row">
        <span className="metric-value">{value}</span>
        {suffix}
      </div>
      <div className="metric-caption">{caption}</div>
    </article>
  );
}
