# Sala Management System

**Sala Mini Supermarket & Restaurant**

**ሳላ ሚኒ ሱፐርማርኬት እና ምግብ ቤት**

SALA is an Amharic, role-based frontend for restaurant service and mini-market operations. Amounts are stored in integer birr minor units, displayed with ብር, and grouped by the Africa/Addis_Ababa time zone.

## Run locally

Use Node.js 20.9 or later and npm. From this directory run these commands.

```sh
npm ci
npm run dev
```

Open [the local application](http://localhost:3000). Build and check the app with the following commands.

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm start
```

## Demo accounts

| Role | Username | Password | Home |
| --- | --- | --- | --- |
| Administrator | `admin` | `admin123` | `/admin` |
| Waiter | `waiter` | `waiter123` | `/waiter` |
| Chef | `chef` | `chef123` | `/chef` |

Open waiter and chef sessions in separate tabs in the same browser profile to test the notification flow. Sign in separately in each tab. Create a waiter order with a kitchen item, start preparation and mark the item ready in the chef tab, then return to the waiter tab to record delivery. Proceed to payment and use two methods to test a split payment. Administrator settings offer a demo data reset.

## Architecture

- `src/app` uses Next.js App Router with separate role layouts and localized page metadata.
- `src/features` contains the workspaces, checkout and receipt components, and financial reports.
- `src/lib/model.ts` defines the business entities. `src/lib/format.ts` centralizes currency, dates, and timezone handling. Shared labels and branding live in `src/locales/am.ts`.
- `src/services/mock` separates asynchronous storage and authentication from workflow validation. Writes use a fresh draft and commit only after business rules succeed. Where the browser supports the Web Locks API, it serializes shared demo writes across tabs. Zustand updates the current view and storage events synchronize tabs.
- `src/data/demo.ts` generates a related sample catalog, stock ledger, staff roster and 35 days of transaction history. `tests` exercises the order lifecycle, stock, payments, historical prices, permissions, persistence, and report totals.

## Prototype limits

Authentication and route guards simulate role behavior in the browser. Production authentication and authorization must be enforced by the backend. Only the three demo identities have credentials. Employee records added in the prototype are roster records. Use fictional employee details in the browser. The system saves no passwords in browser storage.

Notifications reach tabs in the same browser profile and origin. Cross-device notifications require a backend connection. Payments, cancellations, and refunds record simulated events. Restaurant orders and market checkout support split tender. Market checkout commits stock and payments together after full tender is entered. A market refund leaves physical stock movements to the administrator. Printed receipts are demonstration documents and carry an Amharic prototype notice.

To integrate a Go REST API and PostgreSQL, replace the mock repository and demo authentication with HTTP requests and server-managed sessions. Move operational validation and accounting writes into backend transactions. Replace the storage-event notification bridge with an authenticated WebSocket connection. Preserve line-level price snapshots, staged kitchen transitions, payment idempotency, and branch-scoped reporting in the backend contract.
