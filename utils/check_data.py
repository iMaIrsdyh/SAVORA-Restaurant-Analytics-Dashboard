"""Run data loading, cleaning, and validation checks."""

from utils.data_loader import load_datasets
from utils.data_processing import (
    clean_datasets,
    validate_relationships,
    build_analysis_orders,
    data_quality_summary,
)


def main():
    raw_data = load_datasets()
    clean_data = clean_datasets(raw_data)

    print("\n=== DATASET SUMMARY ===")
    print(data_quality_summary(clean_data).to_string(index=False))

    print("\n=== RELATIONSHIP VALIDATION ===")
    checks = validate_relationships(clean_data)
    for name, passed in checks.items():
        status = "PASS" if passed else "FAIL"
        print(f"{status:4} | {name}")

    failed = [name for name, passed in checks.items() if not passed]
    if failed:
        raise SystemExit(
            "\nValidasi gagal pada: " + ", ".join(failed)
        )

    analysis_orders = build_analysis_orders(clean_data)
    print("\n=== MERGED ORDERS PREVIEW ===")
    print(analysis_orders.head(5).to_string(index=False))
    print(f"\nJumlah baris hasil penggabungan: {len(analysis_orders)}")
    print("\nSemua pemeriksaan data berhasil.")


if __name__ == "__main__":
    main()
