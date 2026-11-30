# SAVORA Synthetic Dataset

Seluruh data bersifat **sintetis/fiktif** dan dibuat untuk keperluan proyek akademik.

## Periode dan ringkasan
- Periode transaksi: 23–29 November 2026 (7 hari)
- Jumlah transaksi: 600
- Cabang: 3 (Padang, Bukittinggi, Payakumbuh)
- Omzet simulasi: Rp48.000.000
- Waktu persiapan rata-rata: 22 menit
- Pesanan terlambat: 25% (waktu persiapan >20 menit)
- Margin laba kotor agregat: 32%
- Okupansi meja: 55%
- Catatan stok di bawah batas minimum: 10 dari 48 catatan inventaris

## Struktur file dan relasi

| File | Isi | Kunci utama | Relasi |
|---|---|---|---|
| `orders.csv` | 600 transaksi restoran | `order_id` | `branch_id` -> branches; `primary_menu_id` -> menu; `table_id` -> tables |
| `branches.csv` | 3 data cabang dan koordinat geografis | `branch_id` | Direferensikan oleh orders, tables, inventory, table_usage |
| `menu.csv` | 16 menu dan kategori | `menu_id` | Direferensikan oleh `orders.primary_menu_id` |
| `tables.csv` | 60 meja (20 per cabang) | `table_id` | `branch_id` -> branches |
| `inventory.csv` | 48 catatan stok (16 item per cabang) | `inventory_id` | `branch_id` -> branches |
| `table_usage.csv` | Penggunaan meja per cabang, tanggal, dan jam | kombinasi branch/date/hour | `branch_id` -> branches |

## Kolom penting

### orders.csv
`order_id`, `branch_id`, `order_datetime`, `order_date`, `order_hour`, `order_type`, `table_id`, `primary_menu_id`, `total_revenue`, `payment_method`, `customer_type`, `preparation_time_min`, `is_delayed`, `order_status`, `food_cost`, `gross_profit`.

`primary_menu_id` menunjukkan menu utama/representatif pada transaksi. `total_revenue` adalah total tagihan transaksi, bukan hanya harga satu item menu.

### menu.csv
`menu_id`, `menu_name`, `category`, `selling_price`, `unit_food_cost`, `food_cost_ratio`, `gross_margin_pct`, `kitchen_station`.

### inventory.csv
`inventory_id`, `branch_id`, `item_name`, `inventory_category`, `current_stock`, `minimum_stock`, `unit`, `unit_cost`, `stock_status`.

### table_usage.csv
`branch_id`, `usage_date`, `hour`, `occupied_tables`, `total_tables`, `occupancy_rate_pct`.

## Catatan metodologis
Dataset ini sengaja dirancang agar beberapa nilai simulasi konsisten dengan KPI awal Bab I, yaitu omzet Rp48 juta, rata-rata waktu persiapan 22 menit, tingkat keterlambatan 25%, margin laba kotor 32%, dan okupansi 55%. Nilai tersebut bukan data restoran sungguhan dan tidak boleh ditulis sebagai hasil observasi lapangan.
