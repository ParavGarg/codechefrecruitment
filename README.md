# The Living City

A city monitoring and management dashboard built with React and Vite, connected to the Living City simulation API.
It combines a live isometric city map, district controls, event alerts, an event log, and a history chart.

## Setup

Requires Node.js 18 or newer.

Start the API server (port `4000`):

```bash
cd server
npm start
```

To test error handling (about 10% of requests return HTTP `500`), run `npm run start:chaos` inside `server/` instead of `npm start`.

In a second terminal, start the frontend (port `5173`):

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## Core features

- **Polling every 2 seconds:** `useCity` polls `GET /api/city` every 2 seconds via a non-overlapping `setTimeout` loop with a 4 second request timeout and stale-timestamp protection.
- **Level colours and bars:** `levels.js` maps 0–39 to Low (`--low`), 40–69 to Medium (`--medium`), and 70–100 to High (`--high`), shown as text badges and 8px progress bars on each district plate and in the city summary.
- **Power off state:** When `powerOn` is `false`, the district plate switches to dark colours with a `Power off` badge and its block on the isometric map turns to night colours with dark windows.
- **City summary:** Displays the API's city-wide Happiness score alongside average traffic, average power, and average pollution without recalculating them.
- **Three actions with server messages:** Each district plate provides `Add bus`, `Plant trees`, and `Turn power off` / `Turn power on` via `POST /api/districts/:id/action`, disabling that district's buttons while in flight, keeping `Plant trees` enabled when power is off so server errors are shown, displaying the exact server `message` or `error`, outlining the block and plate for 1.5 seconds on success, and refetching city state.
- **Event alerts with duration:** A single 44px bar above the map shows `All districts are calm.` when idle, or the active event count and horizontally scrolling chips (district, event name, and a 1 second live elapsed timer corrected for server clock offset).
- **Event log:** Polls `GET /api/events` (initially with no parameters, then incrementally with `?since=`), displays newest entries first with local timestamps, deduplicates by timestamp, caps at 200 entries, and labels `Action`, `Event`, and `Resolved` entries with coloured dots.
- **Loading state and connection lost handling:** Shows loading text until the first successful fetch, displays a `Connection lost` banner immediately on network errors or timeouts (or after 3 consecutive HTTP `500` responses), keeps the last known data on screen, retries automatically, and clears the banner on recovery.

## Bonus features

- **Isometric city map with moving traffic:** A single `20 x 20` isometric SVG map (`CityMap.jsx` and `iso.js`) with Residential, Commercial, Industrial, and Green Zone blocks separated by roads, CSS-animated cars at 3 speeds by traffic level (or stopped bumper-to-bumper during a traffic jam), pollution puffs and haze, power-dependent lit windows, and click-to-highlight blocks.
- **History chart:** Recharts line chart polling `GET /api/city/history?limit=100` every 2 seconds, with a toggle between Happiness and Pollution, a fixed `0–100` Y axis, and line animation disabled.
- **Filter and sort:** Segmented controls to filter districts (`All` / `With active events`, dimming non-matching blocks and hiding their plates) and sort plates (`Default` / `Pollution` / `Traffic`).
- **District detail panel:** Clicking a district's `Details` button opens a slide-over panel showing live metrics, power status, and active event duration; closes via the `Close` button or `Escape`.
- **Responsive layout:** Arranges two plates on each side of the isometric map on desktop and stacks the map above the plates under `900px`, with `prefers-reduced-motion` support.

## Screenshots

### Desktop dashboard

![Desktop dashboard](./docs/screenshots/desktop-dashboard.png)

### Active event and detail panel

![Active event and detail panel](./docs/screenshots/detail-panel.png)

### Mobile layout (375px)

![Mobile layout](./docs/screenshots/mobile-375.png)
