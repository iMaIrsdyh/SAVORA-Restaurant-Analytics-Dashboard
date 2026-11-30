"""Focused tests for CSV-backed filtering and SAVORA KPI calculations."""

import unittest
from datetime import date

from backend.analytics import (
    calculate_kpis,
    filter_orders,
    filter_table_usage,
    load_analytics_data,
)


class AnalyticsTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data, cls.orders = load_analytics_data()

    def test_analysis_join_preserves_transaction_revenue(self):
        self.assertEqual(len(self.orders), 600)
        self.assertEqual(int(self.orders["total_revenue"].sum()), 48_000_000)

    def test_global_order_filters_apply_date_branch_and_category(self):
        selected = filter_orders(
            self.orders,
            date(2026, 11, 23),
            date(2026, 11, 25),
            ["BR001"],
            ["Steak"],
        )
        self.assertTrue(selected["branch_id"].eq("BR001").all())
        self.assertTrue(selected["category"].eq("Steak").all())
        self.assertTrue(selected["order_date"].dt.date.between(
            date(2026, 11, 23), date(2026, 11, 25)
        ).all())

    def test_empty_branch_or_category_selection_returns_no_orders(self):
        empty_branch = filter_orders(self.orders, branch_ids=[])
        empty_category = filter_orders(self.orders, categories=[])
        self.assertTrue(empty_branch.empty)
        self.assertTrue(empty_category.empty)

    def test_table_usage_uses_date_and_branch_not_menu_category(self):
        usage = filter_table_usage(
            self.data["table_usage"],
            date(2026, 11, 23),
            date(2026, 11, 29),
            ["BR002"],
        )
        self.assertEqual(len(usage), 84)
        self.assertTrue(usage["branch_id"].eq("BR002").all())
        self.assertEqual(
            filter_table_usage(self.data["table_usage"], branch_ids=[]).shape[0],
            0,
        )

    def test_unfiltered_business_kpis_match_existing_dataset(self):
        usage = self.data["table_usage"]
        kpis = calculate_kpis(self.orders, usage)
        self.assertEqual(kpis["total_orders"], 600)
        self.assertEqual(kpis["delayed_order_rate"], 25)
        self.assertAlmostEqual(kpis["occupancy_rate"], 55, places=1)
        self.assertAlmostEqual(kpis["gross_profit_margin"], 32, places=1)


if __name__ == "__main__":
    unittest.main()
