# The Living City

A city monitoring and management dashboard built with React and Vite, connected to the Living City simulation API.

## Setup

### Prerequisites

- Node.js 18 or newer

### 1. Start the API server

```bash
cd server
npm install
npm start
```

The API server runs at `http://localhost:4000`.

To test HTTP 500 error handling (about 10% failure rate):

```bash
cd server
npm run start:chaos
```

### 2. Start the frontend

In a second terminal:

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

To create a production build:

```bash
cd client
npm run build
```

## Features

- **City summary:** Displays city-wide Happiness alongside average Traffic, Power, and Pollution with tabular numbers, progress bars, and `Low` (0-39), `Medium` (40-69), and `High` (70-100) labels.
- **2x2 district grid:** Polls `GET /api/city` every 2 seconds using a non-overlapping `setTimeout` loop with a 4 second request timeout and stale-response protection.
- **District actions:** Each card supports `Add bus`, `Plant trees`, and `Turn power off` / `Turn power on` via `POST /api/districts/:id/action`, disabling that district's buttons while in flight, showing exact server messages or errors, highlighting the card for 1.5 seconds on success, and refetching city state.
- **Power-off state:** Districts with power off switch to a dark card treatment with a `Power off` badge while remaining clickable and keeping `Plant trees` enabled so server errors can be surfaced.
- **Active event alerts:** Marks affected cards and shows alerts above the grid for `Traffic jam` and `Power outage` events with a 1 second live duration timer corrected for server clock offset.
- **Filter and sort:** Filter districts by `All` or `With active events` (with a clear empty state) and sort by `Default`, `Pollution`, or `Traffic`.
- **District detail panel:** Clicking any district name opens a slide-over detail panel with live metrics and event status; closes via the `Close` button or `Escape`.
- **Event log:** Polls `GET /api/events` (incrementally with `?since=` after the initial fetch), displays newest entries first with local timestamps, deduplicates by timestamp, caps at 200 entries, and styles `Action`, `Event`, and `Resolved` entries distinctly.
- **History chart:** Line chart powered by Recharts polling `GET /api/city/history?limit=100` every 2 seconds, with a toggle between Happiness and Pollution and a fixed `0-100` Y axis.
- **Connection resilience:** Displays a `Connection lost` banner immediately on network errors or timeouts, or after 3 consecutive HTTP 500 responses, while preserving the last known data and retrying automatically.
- **Responsive and accessible:** Single-column layout down to 375px with no horizontal scroll, minimum 44px button height, visible keyboard focus rings, and `prefers-reduced-motion` support.

## Screenshots

### Desktop dashboard

![Desktop dashboard](./docs/screenshots/desktop-dashboard.png)

### Active event and detail panel

![Active event and detail panel](./docs/screenshots/detail-panel.png)

### Mobile layout (375px)

![Mobile layout](./docs/screenshots/mobile-375.png)
