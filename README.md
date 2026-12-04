# Digital Scam Detection System

This project contains a responsive React frontend and an Express/Mongoose backend. The backend provides user registration, login, JWT authentication, logout, a protected profile API, authenticated rule-based message, URL, and suspicious-call-description checks, account-scoped scan history, and private scam reports.

The frontend includes the public home page, login and registration screens, dashboard, message/link/call checkers, account-backed scan history, a private scam-report form and report list, safety guidance, and emergency help information.

The scanners use transparent, server-side rules for demonstration and education. Results are indicative, are not a guarantee of safety, and are not an official investigation. The link checker inspects the address as text and never opens it. Call checking only analyzes information entered by the user; it does not listen to calls, identify the caller, or verify phone ownership.

## Requirements

- Node.js 20 or newer
- npm

## Run the frontend

```powershell
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

To create and preview a production build:

```powershell
cd frontend
npm run build
npm run preview
```

## Backend setup

Requirements: Node.js 20+, npm, and a MongoDB Atlas cluster (or a compatible MongoDB connection string).

1. Copy `backend/.env.example` to `backend/.env`.
2. Set `MONGODB_URI` to your Atlas connection string and replace its username, password, cluster and database placeholders. URL-encode special characters in the database password.
3. Generate a private JWT secret of at least 32 characters and set `JWT_SECRET`. Keep `.env` private; it is ignored by Git.
4. Set `FRONTEND_URL` to the frontend origin or comma-separated origins. The example includes `localhost` and `127.0.0.1` for Vite.
5. Install and start the API:

```powershell
cd backend
npm install
npm run dev
```

The API listens on port `5000` by default. `npm start` starts it without watch mode. Startup fails explicitly if the MongoDB URI or a sufficiently long JWT secret is missing, or if MongoDB cannot be reached. The health endpoint reports the active MongoDB connection state.

The browser uses an `HttpOnly`, `SameSite=Lax` session cookie; JavaScript cannot read or persist the JWT. Set `AUTH_COOKIE_SECURE=true` when serving the API over HTTPS. If the frontend and API are on different sites in production, use HTTPS and configure `AUTH_COOKIE_SAME_SITE=none` with `AUTH_COOKIE_SECURE=true`; configure the exact frontend origin in `FRONTEND_URL`.

The Vite development server proxies `/api` to `http://localhost:5000`. Copy `frontend/.env.example` to `frontend/.env` to override `VITE_API_PROXY_TARGET` or configure `VITE_API_BASE_URL` for a deployment. Do not put credentials or secrets in frontend environment variables.

### API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | API liveness and MongoDB connection status |
| `POST` | `/api/auth/register` | Register with `{ "name", "email", "password" }`; sets the auth cookie |
| `POST` | `/api/auth/login` | Login with `{ "email", "password" }`; sets the auth cookie |
| `POST` | `/api/auth/logout` | Clear the auth cookie |
| `GET` | `/api/users/me` | Protected profile; accepts the HttpOnly cookie or a Bearer token |
| `POST` | `/api/detection/message` | Protected rule-based message check; accepts `{ "message": "..." }` |
| `POST` | `/api/detection/url` | Protected URL check; accepts `{ "url": "https://example.com" }` |
| `POST` | `/api/detection/call` | Protected call-details check; accepts `{ "description": "...", "phoneNumber": "optional" }` |
| `GET` | `/api/detection/message/history?limit=5` | Protected message-scan summaries for the signed-in user |
| `GET` | `/api/detection/history?page=1&limit=20&scanType=URL&riskLevel=HIGH_RISK&search=shortened` | Protected, filtered, searchable, paginated history |
| `DELETE` | `/api/detection/history/:scanId` | Delete a scan belonging to the signed-in user |
| `POST` | `/api/reports` | Save a private scam report |
| `GET` | `/api/reports/my-reports` | List only the signed-in user's reports |
Authentication responses include `{ "message", "user" }`; the JWT is set only in an HttpOnly cookie and is not included in JSON. Passwords are bcrypt-hashed and never included in responses. Email addresses are normalized to lowercase. Registration and login validate inputs, duplicate accounts return `409`, and unauthorized requests return `401`.

Run API tests with:

```powershell
cd backend
npm test
```

Tests exercise the registration/login/logout/profile, detection, history, and report HTTP routes, cookie flags, password hashing, JWT verification, validation, duplicate registration, rate limiting, security headers, CORS credentials, and authorization using isolated in-memory model doubles. To verify Atlas connectivity and perform real database-backed registration or scan storage, configure a private `.env` and run the server; no Atlas credentials are included in this project.

For Postman, register at `POST http://localhost:5000/api/auth/register`, then call `GET http://localhost:5000/api/users/me`. Send the returned HttpOnly `digital_shield_session` cookie from Postman's cookie jar, or provide a Bearer JWT if using a separately provisioned API client.

## Message detection

The message detector applies transparent, weighted rules for digital-arrest claims, authority threats, OTP requests, account blocking, KYC prompts, urgent transfers, investment promises, prize claims, payment demands, and suspicious URLs. The URL detector checks for shortened links, deceptive brand-domain structures, IP-based addresses, unusual characters, and other URL patterns. The call-details detector looks for authority impersonation, digital-arrest threats, OTP or bank-detail requests, urgent money demands, and coercive language. Each result includes a bounded 0–100 score, a `SAFE`, `SUSPICIOUS`, or `HIGH_RISK` level, explanations, and safety recommendations.

Submitted messages, URLs, call descriptions, and phone numbers are used only during the authenticated scan request. MongoDB stores a character-count summary and structured findings, not the original text, URL, or phone number. The account-backed scan-history page returns those summaries and findings. Suspicious links are inspected as text and never opened. Call detection cannot listen to calls, identify callers, or verify phone ownership.

These heuristics are educational and indicative only. A `SAFE` result does not guarantee a message, link, or caller is safe; the service is not a threat-intelligence source or official investigation.

The `backend/test/messageDetection.test.js` tests required message examples, shortened and misleading URLs, IP and unusual URL patterns, suspicious and ordinary call descriptions, authenticated endpoints, summary-only persistence, and input validation. The `backend/test/phaseSix.test.js` tests history filters, pagination, user-scoped deletion, report validation, and private per-account report retrieval.

## Scan history and scam reports

The authenticated scan-history endpoint supports `MESSAGE`, `URL`, and `CALL` type filters, `SAFE`, `SUSPICIOUS`, and `HIGH_RISK` filters, a search over saved finding summaries, and page sizes from 1 to 50. Deletion matches both the scan ID and authenticated user ID. History never includes the original submitted content.

Scam reports accept types `MESSAGE`, `URL`, `CALL`, or `OTHER`; a description of 20–3,000 characters; an optional phone number; and optional evidence notes of up to 1,500 characters. Reports are private to the submitting account and can only be listed at `/api/reports/my-reports`. Report submissions to this project are not sent to police and do not automatically file an official cybercrime complaint. For official reporting in India, call **1930** if money was lost and use [cybercrime.gov.in](https://cybercrime.gov.in/).

The Help page provides the private report form and the account's report list. It warns users not to enter OTPs, PINs, passwords, full card numbers, or other secrets. Evidence files are not uploaded or stored by the form.

## Current behavior

- Message, URL, and call scan results are stored as private, per-account summaries in MongoDB. Submitted message text, URLs, call descriptions, and phone numbers are not retained in scan history. The dashboard and history page show account-backed results.
- Scam reports are private account records; they are not official complaints or public reports.
- Login, registration, session restore, and logout use the centralized frontend API service and same-origin `/api` proxy by default. Authentication cookies are not exposed to browser JavaScript.
- The protected profile endpoint is available at `/api/users/me`.

## Project structure

```text
backend/
  src/config/              Environment validation and MongoDB connection
  src/controllers/         Authentication, users, detection, and reports
  src/middleware/          Authentication and API error handling
  src/models/              User, scan history, and scam reports
  src/routes/               REST API route definitions
  src/services/detection/   Modular message, URL, and call rule engines
  src/utils/                Validation, async handling, and API errors
  test/                     API, privacy, security, and detection tests
frontend/
  src/components/           Shared navigation, forms, and results
  src/context/              Authentication state
  src/pages/                 Home, auth, scanners, history, awareness, help
  src/services/              Centralized credentialed API client
```

## Security and deployment preparation

Helmet security headers are enabled. The API has a configurable general request limit and a stricter sign-in/register limit. Defaults are 300 API requests and 10 authentication requests per IP address per 15 minutes. The default limiter uses in-memory counters for a single API instance; use a shared rate-limit store when deploying multiple API replicas. Behind a reverse proxy, set `TRUST_PROXY` to the exact trusted proxy hop count only when the proxy is configured to overwrite forwarded-IP headers.

Before deploying (not performed by this project):

1. Configure a production MongoDB Atlas database/user and restrict Atlas network access to the deployment environment. Keep the URI only in the backend's private environment, never in frontend variables.
2. Set a new random `JWT_SECRET` of at least 32 characters, `NODE_ENV=production`, `AUTH_COOKIE_SECURE=true`, and an exact `FRONTEND_URL`. Use HTTPS.
3. Configure `AUTH_COOKIE_SAME_SITE` for the frontend/API domain topology; cross-site cookies require `none` and `AUTH_COOKIE_SECURE=true`.
4. Configure `TRUST_PROXY` only when a trusted reverse proxy is present. Use a shared rate-limit store for multiple API replicas.
5. Build the client with `cd frontend; npm run build`, serve `frontend/dist` over HTTPS, and run the backend with `cd backend; npm start`. Route `/api` through the reverse proxy to the backend and preserve secure cookie behavior.
6. Confirm `GET /api/health` reports `"database": "connected"` and run registration, login, protected scan/history/report, and deletion checks against the production-like system before release.

No public deployment has been performed. MongoDB Atlas connectivity was not verified because this workspace does not contain a private `backend/.env`; API tests use in-memory model doubles and do not claim to verify Atlas.

## Sample scanner checks

Try these in the dashboard to see both warning and ordinary results:

| Checker | Sample input | Expected indicative result |
|---|---|---|
| Message | `The police have issued a digital arrest notice. Share your OTP and transfer money now.` | High Risk |
| Message | `Hi, are we still meeting for lunch tomorrow?` | Safe |
| Link | `https://bit.ly/claim-your-prize` | Suspicious |
| Link | `https://paypal.login-example.com/security` | Suspicious |
| Link | `https://example.com` | Safe |
| Call details | `The caller said they were from the police and threatened digital arrest.` | High Risk |
| Call details | `The caller requested my OTP.` | High Risk |
| Call details | `The caller demanded an immediate money transfer.` | High Risk |
| Call details | `The courier called to confirm delivery this afternoon.` | Safe |

These are illustrative tests, not guarantees about real-world messages, callers, or websites.

## India cyber-fraud reporting

If you suspect financial cyber fraud in India, contact your bank promptly, call **1930**, and report through the official [National Cyber Crime Reporting Portal](https://cybercrime.gov.in). Do not share an OTP or PIN with anyone.
