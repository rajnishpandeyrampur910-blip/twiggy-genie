# Catalog data

The seed uses the JSON files in this directory. The CSV files contain the same restaurant and dish records for inspection.

- `restaurants.json` contains 120 restaurants across six cities. IDs run from `R001` to `R120`.
- `dishes.json` contains 3,000 dishes, with a restaurant ID, diet type, allergen list, price, preparation time and rating. IDs run from `D0001` to `D3000`.
- `intents.json` contains 40 requests with account preferences and expected behavior for the evaluation runner.
- `benchmark-intents.json` contains the 32 chat scenarios used by the local benchmark.

Keep IDs stable when editing the catalog. Some descriptions contain instruction-like text to exercise sanitization. The application treats catalog text as untrusted data.
