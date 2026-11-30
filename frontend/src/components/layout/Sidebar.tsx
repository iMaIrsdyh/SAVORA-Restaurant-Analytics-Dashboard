import {
  Boxes,
  ChartNoAxesCombined,
  ChefHat,
  ClipboardList,
  LayoutDashboard,
  TableProperties,
  Utensils,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import { cn } from "../../lib/cn";

const navigation = [
  { to: "/", label: "Overview", icon: LayoutDashboard },
  { to: "/orders", label: "Orders", icon: ClipboardList },
  { to: "/tables", label: "Tables", icon: TableProperties },
  { to: "/kitchen", label: "Kitchen", icon: ChefHat },
  { to: "/inventory", label: "Inventory", icon: Boxes },
  { to: "/reports", label: "Sales & Reports", icon: ChartNoAxesCombined },
];

export function Sidebar({ datasetPeriod }: { datasetPeriod: string }) {
  return (
    <aside className="sidebar">
      <div className="brand-lockup">
        <div className="brand-mark"><Utensils size={17} strokeWidth={1.7} /></div>
        <div>
          <div className="brand-name">SAVORA</div>
          <div className="brand-tagline">A Taste Worth Sharing.</div>
        </div>
      </div>

      <div className="sidebar-section-label">Restaurant Analytics</div>
      <nav className="sidebar-nav" aria-label="Main navigation">
        {navigation.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            title={label}
            aria-label={label}
            className={({ isActive }) => cn("nav-link", isActive && "nav-link-active")}
          >
            <Icon size={18} strokeWidth={1.8} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-foot">
        <div className="sidebar-foot-line" />
        <span className="sidebar-foot-title">SAVORA Restaurant Analytics</span>
        <span className="sidebar-foot-note">Synthetic dataset · Academic use</span>
        <span className="sidebar-foot-note">{datasetPeriod}</span>
      </div>
    </aside>
  );
}
