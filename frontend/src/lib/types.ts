export interface Branch {
  branch_id: string;
  branch_name: string;
  city: string;
}

export interface DashboardMetadata {
  date_min: string;
  date_max: string;
  branches: Branch[];
  categories: string[];
  dataset: { orders: number; synthetic: boolean };
}

export interface Filters {
  startDate: string;
  endDate: string;
  branchIds: string[];
  categories: string[];
}

export interface Kpis {
  total_revenue: number;
  total_orders: number;
  average_preparation_time: number;
  delayed_orders: number;
  delayed_order_rate: number;
  occupancy_rate: number;
  food_cost: number;
  gross_profit: number;
  gross_profit_margin: number;
}

export interface OverviewData {
  kpis: Kpis;
  revenue_trend: { date: string; revenue: number }[];
  revenue_by_category: { category: string; revenue: number }[];
  sales_by_branch: { branch: string; revenue: number }[];
  order_types: { type: string; orders: number }[];
  payment_methods: { method: string; orders: number }[];
  branch_locations: {
    branch_id: string;
    branch_name: string;
    city: string;
    latitude: number;
    longitude: number;
  }[];
  insights: Insight[];
}

export interface Insight {
  level: "critical" | "warning" | "neutral";
  title: string;
  metric: string;
  description: string;
  action: string;
}

export interface OrderRecord {
  order_id: string;
  order_datetime: string;
  branch_name: string;
  order_type: string;
  menu_name: string;
  category: string;
  total_revenue: number;
  preparation_time_min: number;
  order_status: string;
  payment_method: string;
  order_hour: number;
  is_delayed: boolean;
}

export interface OrdersData {
  total: number;
  page: number;
  page_size: number;
  summary: {
    total_orders: number;
    completed_orders: number;
    delayed_orders: number;
    average_preparation_time: number;
  };
  by_hour: { order_hour: number; orders: number }[];
  by_status: { status: string; orders: number }[];
  by_type: { type: string; orders: number }[];
  items: OrderRecord[];
}

export interface TablesData {
  kpis: {
    average_occupancy: number;
    peak_hour: number | null;
    table_count: number;
  };
  occupancy_by_hour: { hour: number; occupancy: number }[];
  occupancy_by_branch: {
    branch_id: string;
    branch_name: string;
    occupancy_rate: number;
  }[];
  records: {
    branch_id: string;
    branch_name: string;
    usage_date: string;
    hour: number;
    occupied_tables: number;
    total_tables: number;
    occupancy_rate_pct: number;
  }[];
}

export interface KitchenData {
  kpis: {
    average_preparation_time: number;
    delayed_order_rate: number;
    order_count: number;
  };
  stations: {
    kitchen_station: string;
    average_preparation_time: number;
    order_count: number;
    delayed_rate: number;
  }[];
}

export interface InventoryItem {
  inventory_id: string;
  branch_id: string;
  branch_name: string;
  item_name: string;
  inventory_category: string;
  current_stock: number;
  minimum_stock: number;
  unit: string;
  unit_cost: number;
  stock_status: string;
}

export interface InventoryData {
  kpis: { tracked_items: number; low_stock_items: number; branches: number };
  stock_status: { status: string; items: number }[];
  items: InventoryItem[];
}

export interface ReportsData {
  kpis: Kpis;
  daily: { date: string; revenue: number; food_cost: number; gross_profit: number }[];
  categories: { category: string; revenue: number; gross_profit: number }[];
  branches: {
    branch_id: string;
    branch_name: string;
    orders: number;
    revenue: number;
    food_cost: number;
    gross_profit: number;
    gross_margin_pct: number;
  }[];
}

export interface DashboardContext {
  filters: Filters;
  metadata: DashboardMetadata;
  resetFilters: () => void;
  updateFilters: (filters: Filters) => void;
}
