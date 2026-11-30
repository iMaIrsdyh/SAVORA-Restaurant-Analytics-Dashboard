import * as Checkbox from "@radix-ui/react-checkbox";
import * as Popover from "@radix-ui/react-popover";
import { Check, ChevronDown, RotateCcw, SlidersHorizontal } from "lucide-react";
import type { DashboardMetadata, Filters } from "../../lib/types";
import { Button } from "../ui/button";

interface FilterBarProps {
  filters: Filters;
  metadata: DashboardMetadata;
  onChange: (filters: Filters) => void;
  onReset: () => void;
}

function MultiSelect({
  label,
  items,
  selected,
  onToggle,
}: {
  label: string;
  items: { id: string; label: string }[];
  selected: string[];
  onToggle: (id: string) => void;
}) {
  const allSelected = selected.length === items.length;
  const summary = allSelected ? `All ${items.length} options` : `${selected.length} selected`;
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button className="filter-select" type="button" aria-label={label}>
          <span className="filter-select-copy">
            <span className="filter-label">{label}</span>
            <span className="filter-value">{summary}</span>
          </span>
          <ChevronDown size={15} />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content className="filter-popover" align="start" sideOffset={8}>
          <div className="filter-popover-heading">
            <span>{label}</span>
            <span className="filter-count">{selected.length} selected</span>
          </div>
          <div className="filter-options">
            {items.map((item) => {
              const checked = selected.includes(item.id);
              return (
                <label key={item.id} className="filter-option">
                  <Checkbox.Root
                    className="checkbox-root"
                    checked={checked}
                    onCheckedChange={() => onToggle(item.id)}
                    aria-label={item.label}
                  >
                    <Checkbox.Indicator><Check size={13} /></Checkbox.Indicator>
                  </Checkbox.Root>
                  <span>{item.label}</span>
                </label>
              );
            })}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

export function FilterBar({ filters, metadata, onChange, onReset }: FilterBarProps) {
  const toggle = (field: "branchIds" | "categories", id: string) => {
    const current = filters[field];
    onChange({
      ...filters,
      [field]: current.includes(id)
        ? current.filter((value) => value !== id)
        : [...current, id],
    });
  };

  return (
    <section className="filter-bar" aria-label="Dashboard filters">
      <div className="filter-bar-title">
        <SlidersHorizontal size={16} />
        <span>Filters</span>
      </div>
      <div className="date-filter">
        <label className="filter-select date-select">
          <span className="filter-select-copy">
            <span className="filter-label">From</span>
            <input
              aria-label="Start date"
              type="date"
              min={metadata.date_min}
              max={filters.endDate || metadata.date_max}
              value={filters.startDate}
              onChange={(event) => onChange({ ...filters, startDate: event.target.value })}
            />
          </span>
        </label>
        <span className="date-separator">—</span>
        <label className="filter-select date-select">
          <span className="filter-select-copy">
            <span className="filter-label">To</span>
            <input
              aria-label="End date"
              type="date"
              min={filters.startDate || metadata.date_min}
              max={metadata.date_max}
              value={filters.endDate}
              onChange={(event) => onChange({ ...filters, endDate: event.target.value })}
            />
          </span>
        </label>
      </div>
      <MultiSelect
        label="Branches"
        items={metadata.branches.map(({ branch_id, branch_name }) => ({
          id: branch_id,
          label: branch_name.replace("SAVORA ", ""),
        }))}
        selected={filters.branchIds}
        onToggle={(id) => toggle("branchIds", id)}
      />
      <MultiSelect
        label="Menu category"
        items={metadata.categories.map((category) => ({ id: category, label: category }))}
        selected={filters.categories}
        onToggle={(id) => toggle("categories", id)}
      />
      <Button variant="ghost" size="sm" className="reset-button" onClick={onReset}>
        <RotateCcw size={14} /> Reset
      </Button>
    </section>
  );
}
