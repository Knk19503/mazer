# Mazer sales dashboard

A customisation of [Mazer](https://github.com/zuramai/mazer) by zuramai (MIT licence, see `LICENSE`).

## Changes
- `src/index.html`: new dashboard layout (KPI cards, revenue chart, category breakdown, orders table)
- `src/assets/static/data.json`: 60 made-up sample orders
- `src/assets/static/js/pages/store-dashboard.js`: loads and displays the data
- `src/assets/static/css/store.css`: teal theme

## Setup
Needs Node.js 18 or newer.

    npx yarn@1.22.22 install
    npm run dev      # open the URL it prints
    npm run build    # production files in dist/

## Logic
The script fetches `data.json` once. Filtering, search and paging happen in the browser.
Revenue, order count, average order value, chart and category bars exclude cancelled orders.
The category filter updates everything; search only filters the table.
To use an API, change `DATA_URL`; it must return `{ store, orders: [{ id, date, customer, product, category, quantity, amount, status }] }`. Amounts are in INR.

## Limitations
Sample data only; no backend or login.
