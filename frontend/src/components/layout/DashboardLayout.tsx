import { useEffect, useMemo, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { CalendarDays, CircleUserRound } from "lucide-react";
import { FilterBar } from "./FilterBar";
import { Sidebar } from "./Sidebar";
import { getJson } from "../../lib/api";
import { formatDate } from "../../lib/format";
import type { DashboardContext, DashboardMetadata, Filters } from "../../lib/types";

const pageDetails: Record<string, { title: string; eyebrow: string }> = {
  "/": { title: "Restaurant Performance", eyebrow: "Management overview" },
  "/orders": { title: "Orders", eyebrow: "Order management" },
  "/tables": { title: "Tables & Occupancy", eyebrow: "Restaurant floor" },
  "/kitchen": { title: "Kitchen Performance", eyebrow: "Kitchen operations" },
  "/inventory": { title: "Inventory", eyebrow: "Stock control" },
  "/reports": { title: "Sales & Reports", eyebrow: "Financial performance" },
};

function defaultFilters(metadata: DashboardMetadata): Filters {
  return {
    startDate: metadata.date_min,
    endDate: metadata.date_max,
    branchIds: metadata.branches.map((branch) => branch.branch_id),
    categories: metadata.categories,
  };
}

export function DashboardLayout() {
  const [metadata, setMetadata] = useState<DashboardMetadata | null>(null);
  const [filters, setFilters] = useState<Filters | null>(null);
  const [error, setError] = useState<string | null>(null);
  const location = useLocation();

  useEffect(() => {
    const controller = new AbortController();
    getJson<DashboardMetadata>("/metadata", undefined, controller.signal)
      .then((result) => {
        setMetadata(result);
        setFilters(defaultFilters(result));
      })
      .catch((cause: unknown) => {
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        setError(cause instanceof Error ? cause.message : "Could not load SAVORA data.");
      });
    return () => controller.abort();
  }, []);

  const page = pageDetails[location.pathname] ?? pageDetails["/"];
  const context = useMemo<DashboardContext | null>(() => {
    if (!metadata || !filters) return null;
    return {
      metadata,
      filters,
      updateFilters: setFilters,
      resetFilters: () => setFilters(defaultFilters(metadata)),
    };
  }, [metadata, filters]);

  if (error) {
    return (
      <div className="app-error">
        <div className="app-error-card">
          <div className="eyebrow">SAVORA Analytics</div>
          <h1>Unable to connect to the analytics service</h1>
          <p>{error}</p>
          <span>Start the FastAPI server with <code>uvicorn backend.main:app --reload</code>.</span>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <Sidebar
        datasetPeriod={metadata
          ? `${formatDate(metadata.date_min)} – ${formatDate(metadata.date_max)}`
          : "Loading dataset"}
      />
      <main className="main-panel">
        <header className="topbar">
          <div>
            <div className="topbar-eyebrow">{page.eyebrow}</div>
            <h1 className="topbar-title">{page.title}</h1>
          </div>
          <div className="topbar-meta">
            <div className="reporting-period">
              <CalendarDays size={15} />
              <span>
                {filters?.startDate ? formatDate(filters.startDate) : "—"}
                <span className="period-divider">to</span>
                {filters?.endDate ? formatDate(filters.endDate) : "—"}
              </span>
            </div>
            <div className="manager-chip">
              <span className="manager-avatar"><CircleUserRound size={17} /></span>
              <span>Restaurant Manager</span>
            </div>
          </div>
        </header>

        <div className="workspace">
          {metadata && filters ? (
            <>
              <FilterBar
                filters={filters}
                metadata={metadata}
                onChange={setFilters}
                onReset={() => setFilters(defaultFilters(metadata))}
              />
              <Outlet context={context as DashboardContext} />
            </>
          ) : (
            <div className="loading-view">
              <div className="loading-mark" />
              <span>Loading restaurant data…</span>
            </div>
          )}
          <footer className="workspace-footer">
            SAVORA Restaurant Analytics <span>·</span> Synthetic data for academic demonstration
          </footer>
        </div>
      </main>
    </div>
  );
}
