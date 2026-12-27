# FixNearby

**CS412 Web Application Development | International University of Sarajevo | Fall 2026**

FixNearby is a location-based service marketplace for Sarajevo, Bosnia and Herzegovina. It connects households with nearby independent professionals, helps customers compare prices and verified reviews, and gives local tradespeople a way to find customers without paying for advertisements.

The application is written in English and prices are displayed in Bosnian convertible marks (KM). All demonstration accounts, profiles, photos, prices and reviews are fictional.

## Features

- Customer, professional and administrator accounts with role-based access control.
- Ten service categories, location-based search, map views, filters and professional recommendations.
- Professional profiles with portfolios, availability, service areas and verified reviews.
- Service requests, photo attachments, quotations, booking management and cancellation.
- Private messaging, notifications, professional applications and administrative moderation.
- Persistent local SQLite storage and optional Supabase integration.

## Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | React, TypeScript, Tailwind CSS, React Router and Vite |
| Backend | Node.js and Express REST API |
| Database | SQLite (local demo), PostgreSQL via Supabase (optional) |
| Authentication | Server-side sessions, scrypt password hashing, optional Supabase Auth |
| Maps | Leaflet, OpenStreetMap and Nominatim |
| Testing | Node.js test runner |

## Getting Started

### Prerequisites

- Node.js 24 or newer, with npm.
- Git, or a downloaded copy of the repository.

Open a terminal in the project directory containing `package.json` and run:

```sh
npm ci
npm run dev
```

Open [http://127.0.0.1:3080](http://127.0.0.1:3080) in your browser. Press Ctrl+C in the terminal to stop the server. On Windows, use `npm.cmd` instead of `npm` if PowerShell blocks the npm script. The local database is created automatically; no Supabase account or API keys are required.

### Standalone Demonstration

The `FixNearby.html` file can also be opened directly in Chrome or Edge for a browser-only demonstration. It stores its data in browser storage, independently of the server-based application. It does not provide server-side authentication or security and must not be used with real personal data.

If a packaged desktop demo is available, `Baslat.cmd` launches its local server. For development and source-code changes, use the npm commands above.

### Demo Accounts

Select **Log in** and choose a role, or enter one of the following demonstration accounts. All three use the demo password `Nearby2026!`.

| Role | Email |
| --- | --- |
| Customer | customer@fixnearby.test |
| Professional | pro@fixnearby.test |
| Administrator | admin@fixnearby.test |

Use the account menu to switch between demonstration roles. These accounts are for local classroom use only and are not created in live Supabase mode.

## Example User Workflow

1. A customer searches for a service or posts a service request with a location, preferred time and description.
2. Available professionals receive the request and can send quotations with their proposed price and scope of work.
3. The customer compares quotations and accepts one, creating a booking.
4. The selected professional starts and completes the job.
5. The customer can leave a verified review after completion. An administrator can manage applications, categories and reported content.

## Project Structure

| Path | Responsibility |
| --- | --- |
| `src/` | React components, routes, forms, dashboards and map interface |
| `server/` | Express API, session management and database adapters |
| `shared/` | TypeScript data models, demo data, matching and business rules |
| `supabase/schema.sql` | PostgreSQL schema, database functions and storage policies |
| `public/images/` | Fictional profile and portfolio images |
| `tests/` | Automated API, business-logic, database-adapter and UI tests |
| `scripts/` | Build and standalone-demo packaging utilities |

## Architecture and Security

The frontend sends JSON requests to the Express API. The backend validates sessions, permissions, input data and booking status transitions before persisting changes. Professional matching considers service category, location, availability and rating. Reviews are restricted to customers with completed jobs, and bookings are checked for scheduling conflicts.

The local mode stores data in SQLite and hashes passwords using scrypt with separate salts. The cloud mode uses Supabase Auth, PostgreSQL and Storage; server-side credentials remain on the backend. Session identifiers are stored in HttpOnly cookies. The active application refreshes relevant data periodically.

## Testing and Production Build

```sh
npm test
npm run build
npm start
```

Stop the development server before starting the production build because both use port 3080 by default. Tests cover service-request workflows, authorization, reviews, persistence, mocked Supabase responses and React rendering. The standalone HTML demo can be rebuilt with `npm run standalone`.

## Optional Supabase Setup

1. Create a Supabase project and execute `supabase/schema.sql` in the SQL Editor.
2. Enable email authentication, configure the application URL and create a confirmed administrator account.
3. Copy `.env.example` to `.env` and set `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` and `ADMIN_USER_ID` (the confirmed administrator UUID).
4. Run `npm run build` followed by `npm start`. Confirm that the server is running in Supabase mode.

Keep `.env` private. Never commit real credentials or expose the service-role key in frontend code. Live Supabase operation requires a configured project and separate integration testing.

## Social Responsibility and Limitations

FixNearby aims to make local services easier to discover, improve price transparency and reduce the visibility barrier for independent tradespeople. The project is a classroom prototype, and its social impact has not been measured with real users.

The app compares quotations and tracks completed-job earnings but does not process payments. Maps and address search depend on third-party services when online; a fallback map is available. Distances are straight-line estimates, not driving distances. Local and standalone demo modes are not intended for production deployment with real customer data.

## Credits and References

- [React](https://react.dev/), [TypeScript](https://www.typescriptlang.org/), [Express](https://expressjs.com/) and [Tailwind CSS](https://tailwindcss.com/)
- [Supabase](https://supabase.com/docs), [Leaflet](https://leafletjs.com/), [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) and [Nominatim](https://nominatim.org/)
- [Lucide](https://lucide.dev/) icons
