# FixNearby

**CS412 Web Application Development | International University of Sarajevo | Fall 2026**

FixNearby is a location-based marketplace that connects customers in Sarajevo with local service professionals. Customers can compare quotations, book services and leave verified reviews, while independent tradespeople gain visibility without paying for advertisements.

## Features

- Customer, professional and administrator accounts
- Service search, maps, filters and recommendations
- Professional profiles, availability and portfolios
- Service requests, quotations, bookings and verified reviews
- Messaging, notifications and administrative moderation

## Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | React, TypeScript, Tailwind CSS, React Router, Vite |
| Backend | Node.js, Express |
| Database | SQLite and optional Supabase (PostgreSQL) |
| Maps | Leaflet, OpenStreetMap, Nominatim |

## Getting Started

Requires **Node.js 24 or newer** and npm. Clone or download the repository and run the following commands from the project directory:

```sh
npm ci
npm run dev
```

Open [http://127.0.0.1:3080](http://127.0.0.1:3080). No external database credentials are needed for the local demo. Alternatively, open `FixNearby.html` directly for a browser-only preview.

### Demo Accounts

| Role | Email |
| --- | --- |
| Customer | customer@fixnearby.test |
| Professional | pro@fixnearby.test |
| Administrator | admin@fixnearby.test |

Demo password: `Nearby2026!`

## Project Structure

- `src/` — Frontend components, routing and interface
- `server/` — REST API, authentication and database access
- `shared/` — Data models, matching and business logic
- `supabase/` — Database schema and storage policies
- `public/`, `scripts/`, `tests/` — Assets, build tools and automated tests

## Testing and Build

```sh
npm test
npm run build
npm start
```

For optional Supabase integration, run `supabase/schema.sql` and configure the variables in `.env.example` in a private `.env` file. Never commit real credentials.

## Project Scope

This classroom prototype uses fictional accounts and data. It supports price comparison and booking management, but does not process payments. The standalone preview is not intended for real personal data or production deployment.

## References

[React](https://react.dev/) · [Express](https://expressjs.com/) · [Supabase](https://supabase.com/docs) · [Leaflet](https://leafletjs.com/) · [OpenStreetMap](https://www.openstreetmap.org/copyright) · [Lucide](https://lucide.dev/)
