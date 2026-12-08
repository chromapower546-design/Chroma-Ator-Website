# Chroma-Ator Website

<p align="center">
  <img src="public/chroma-ator-logo.png" alt="Chroma-Ator" width="260" />
</p>

<p align="center">
  Corporate website and enquiry platform for <strong>Chroma-Ator</strong> — gas generators, gas engines, dual-fuel systems, and CNG dispensing equipment.
</p>

<p align="center">
  <img alt="Node.js 20.19+" src="https://img.shields.io/badge/Node.js-20.19%2B-339933?logo=node.js&logoColor=white" />
  <img alt="Express 5" src="https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white" />
  <img alt="MongoDB" src="https://img.shields.io/badge/MongoDB-Mongoose%209-47A248?logo=mongodb&logoColor=white" />
  <img alt="License: ISC" src="https://img.shields.io/badge/License-ISC-blue" />
</p>

---

## Overview

Chroma-Ator is an Indian engineering and manufacturing company specialising in gas-based power generation and gas-energy infrastructure. This repository contains the public company website and a private, local-only admin portal for managing enquiries, job applications, and job openings.

The public site is a hash-routed single-page application (SPA) served by Express. Product, industry, and project catalog data is maintained in JavaScript modules, while leads, applications, and jobs are stored in MongoDB. Email notifications are delivered through SMTP on a best-effort basis; submissions are always retained in the admin portal even when email delivery fails.

The repository runs two Node.js applications against the same MongoDB database:

- **Public website** (`server.js`) — marketing SPA, product data APIs, lead capture, careers, and resume uploads.
- **Admin portal** (`backend/admin-server.js`) — password-protected dashboard bound to `127.0.0.1`, with enquiry, application, and job management.

## Features

### Public website

- **Corporate SPA** with Home, Products, Catalogs, About, International, Projects, Careers, Support, Contact, and Legal views.
- **Interactive 3D Product Studio** built with Three.js, with a product-photo fallback when WebGL is unavailable.
- **Technical catalog viewer** for all six product lines, intentionally view-only with download, print, and source-view shortcuts disabled.
- **Product and industry sections** covering gas generators, gas engines, dual-fuel systems, composite dispensing units, dispensers, and mobile refuelling units.
- **Project case studies** with multi-image galleries, client details, and project highlights.
- **Lead capture** for quotes, contact enquiries, distributor/dealership applications, and international business enquiries.
- **Careers** with live job listings, resume upload, and a general “Future Opportunities” CV submission option.
- **International business** section with market, partnership, and product-enquiry content.
- **Light/dark theme** persisted in `localStorage`.
- **Responsive layout** and an on-page international presence globe.

### Admin portal

- Dashboard statistics for total enquiries, pending quotes, applications, and active jobs.
- Enquiry management with status filters (`new`, `quoted`, `closed`) and internal notes.
- Job application review with status updates and authenticated resume downloads.
- Job-opening CRUD for the public careers page.
- Password change and token-based session management.
- Network-bound to `127.0.0.1` so it is not publicly reachable by default.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | HTML5, vanilla JavaScript SPA, Tailwind CSS (CDN), custom CSS, Three.js, Lucide icons |
| Public server | Node.js, Express 5, Multer, Nodemailer, Helmet, express-rate-limit, dotenv |
| Database | MongoDB with Mongoose 9 |
| Admin portal | Express, vanilla JavaScript dashboard, token authentication |
| Assets | Static files under `public/`; resume uploads stored privately in `uploads/` |

## Project Structure

```text
Chroma-Ator-Website/
├── server.js                    # Public Express server and public API
├── products-data.js             # Server-side products, industries, and projects
├── backend/
│   ├── admin-server.js          # Local-only admin API and dashboard server
│   ├── admin/
│   │   └── index.html           # Admin SPA
│   ├── lib/
│   │   ├── passwords.js         # scrypt hashing and token helpers
│   │   └── validation.js        # Shared input validation
│   └── db/
│       ├── connection.js        # MongoDB connection
│       ├── models.js            # Enquiry, Application, Job, Admin models
│       ├── seed.js              # One-time seed with hashed admin account
│       └── set-admin-password.js # Safe admin password rotation
├── public/
│   ├── index.html               # Public app shell
│   ├── app.js                   # SPA router, views, modals, form handlers
│   ├── products-client.js       # Browser-side product, industry, project data
│   ├── styles.css               # Main site styles
│   ├── theme-dark.css           # Dark-theme overrides
│   ├── emergent_theme.css       # Base theme styles
│   ├── theme.js                 # Theme switching
│   ├── globe.js                 # International presence globe
│   ├── images/                  # Site imagery and project galleries
│   ├── js/3d/                   # Three.js product models and viewer
│   └── vendor/                  # Local Three.js and Lucide builds
├── data/
│   ├── db.example.json          # Safe, empty seed template (tracked)
│   └── db.json                  # Optional local seed data (ignored by git)
├── uploads/                     # Runtime resume uploads (ignored by git)
├── .env.example                 # Environment variable template
├── package.json
└── README.md
```

## Getting Started

### Prerequisites

- **Node.js 20.19 or newer** (required by the installed Mongoose version; Node 20 LTS or newer is recommended)
- **npm**
- **MongoDB** — a local instance or a MongoDB Atlas cluster
- **SMTP credentials** — optional, but required for email notifications

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy the template and edit the values:

```bash
# Windows
copy .env.example .env

# macOS / Linux
cp .env.example .env
```

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `MONGODB_URI` | Yes | `mongodb://127.0.0.1:27017/chroma-ator` | MongoDB connection string. Use an Atlas URI for hosted deployments. |
| `PORT` | No | `5000` | Port for the public website. |
| `TRUST_PROXY` | No | `0` | Set to `1` only when running behind a trusted reverse proxy/load balancer so rate limits see real client IPs. |
| `ADMIN_PORT` | No | `5001` | Port for the admin portal. |
| `ADMIN_SECRET` | Yes, for admin | — | Strong secret of at least 32 characters. It also signs admin session tokens. |
| `ADMIN_SESSION_HOURS` | No | `12` | Admin session lifetime, from 1 to 168 hours. |
| `ADMIN_EMAIL` | Optional | `admin@chroma-ator.com` | Email stored on the admin account when seeding or rotating the password. |
| `ADMIN_PASSWORD` | Optional | Generated | Used only by `npm run seed` and `npm run admin:password`. Minimum 12 characters. |
| `SMTP_HOST` | Optional | — | SMTP server hostname. |
| `SMTP_PORT` | Optional | `587` | SMTP port; `587` for STARTTLS, `465` for implicit TLS. |
| `SMTP_SECURE` | Optional | Auto | Set to `true` for implicit TLS. Port `465` enables it automatically when omitted. |
| `SMTP_USER` / `SMTP_PASS` | Optional | — | SMTP credentials. Usually the `contact@chroma-ator.com` mailbox. |
| `SMTP_FROM` | No | `contact@chroma-ator.com` | Sender address for every outgoing email. The SMTP provider must authorise it. |
| `SALES_EMAIL` | No | `sales@chroma-ator.com` | Recipient for quote, product, contact, and distributor enquiries. |
| `INTERNATIONAL_EMAIL` | No | `parushi@chroma-ator.com` | Recipient for international enquiries. |
| `SERVICE_EMAIL` | No | `services@chroma-ator.com` | Recipient for service and technical support requests. |
| `APPLICATION_EMAIL` | No | `SALES_EMAIL` | Recipient for job applications. |

> **Never commit `.env`.** It is already listed in `.gitignore`. Restart both servers after changing environment values.

### 3. Seed the database (first run only)

With MongoDB running and `MONGODB_URI` configured:

```bash
npm run seed
```

This imports `data/db.json` when it exists, otherwise the tracked `data/db.example.json` template. The seed script always creates a fresh admin account using a **scrypt password hash**; it never reuses a password from the seed file.

Set `ADMIN_PASSWORD` to at least 12 characters to choose the initial password. If it is omitted, a strong password is generated and printed once in the terminal. Store it in a password manager and change it after signing in.

The seed script replaces the admin account and repopulates any enquiries, applications, and jobs present in the seed file. Run it only for initial setup or when you intentionally want to reset that data.

### 4. Start the applications

Run each server in a separate terminal:

```bash
# Public website
npm start
```

```bash
# Admin portal
npm run start:admin
```

| Application | URL | Notes |
| --- | --- | --- |
| Public website | <http://localhost:5000> | Serves the SPA, static assets, and public API. |
| Admin portal | <http://localhost:5001> | Bound to `127.0.0.1`; sign in with the password set or generated during seeding. |

Both applications must use the same `MONGODB_URI` to share enquiries, applications, and jobs.

## Available Scripts

| Command | Description |
| --- | --- |
| `npm start` | Start the public website. |
| `npm run dev` | Alias for starting the public website. |
| `npm run start:admin` | Start the admin portal on `127.0.0.1:5001`. |
| `npm run dev:admin` | Alias for starting the admin portal. |
| `npm run seed` | Import the local seed data and create a hashed admin account. |
| `npm run admin:password` | Rotate the admin password without touching other data. |
| `npm test` | Placeholder; no automated test suite is configured yet. |

## API Reference

### Public API

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check with database connection state. |
| `GET` | `/api/products` | List all products. |
| `GET` | `/api/products/:slug` | Fetch one product by slug. |
| `GET` | `/api/industries` | List all industries. |
| `GET` | `/api/projects` | List all project case studies. |
| `POST` | `/api/enquiries` | Create a quote, contact, distributor, international, or service enquiry. |
| `GET` | `/api/jobs` | List open job openings. |
| `POST` | `/api/applications` | Submit a job application with an optional resume. |

`POST /api/enquiries` accepts JSON. `name`, `email`, and `phone` are required; `type` defaults to `quote` and may be `quote`, `contact`, `distributor`, `international`, or `service`.

`POST /api/applications` accepts `multipart/form-data` with `fullName`, `email`, `phone`, optional `jobId`, `jobTitle`, `experience`, `currentCompany`, `coverNote`, and a `resume` file. Resume uploads must be PDF, DOC, or DOCX and are limited to **5 MB**.

Successful submissions return a reference ID, a `notificationSent` flag, and the routed `contactEmail`. When SMTP is unavailable or misconfigured, the record is still saved and the UI asks the visitor to contact the relevant team.

### Admin API

The admin API is only available from the admin server and requires an `x-admin-token` header. Tokens are issued by the login endpoint, expire after `ADMIN_SESSION_HOURS` (default 12), and are stored as keyed hashes rather than raw values.

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/auth/login` | Authenticate with the admin password. |
| `POST` | `/api/auth/logout` | Invalidate the current token. |
| `GET` | `/api/auth/me` | Return the current admin profile. |
| `GET` | `/api/admin/stats` | Dashboard statistics. |
| `GET` | `/api/admin/enquiries` | List all enquiries. |
| `PATCH` / `DELETE` | `/api/admin/enquiries/:id` | Update an enquiry or delete it. |
| `GET` | `/api/admin/applications` | List all job applications. |
| `PATCH` | `/api/admin/applications/:id` | Update an application status. |
| `GET` | `/api/admin/applications/:id/resume` | Download an application resume. |
| `GET` / `POST` | `/api/admin/jobs` | List or create job openings. |
| `PUT` / `DELETE` | `/api/admin/jobs/:id` | Update or delete a job opening. |
| `POST` | `/api/admin/change-password` | Change the admin password and invalidate sessions. |

## Data and Content Management

### Why `data/` is ignored

`data/` is for local seed input, not application data. Live enquiries, applications, jobs, and the admin account are stored in MongoDB.

Only `data/db.example.json` is tracked. It contains an empty, safe template. A local `data/db.json` is optional, ignored by git, and may contain imports or test records; never commit it. Likewise, `uploads/` contains candidate resumes and is ignored by git.

If a previous version of this repository committed `data/db.json` or `db.js`, treat any credentials or personal data in those files as exposed. Rotate the admin password, invalidate sessions, and remove them from Git history before publishing the repository.

### Product, industry, and project data

Catalog content is maintained in two places:

- `products-data.js` — used by the Express API.
- `public/products-client.js` — used by the browser for immediate rendering.

**Keep both files in sync when updating products, industries, or projects.**

Project galleries support an `images` array; the first image is used as the card/cover image. The home page features the first four entries in the project array, so reorder projects carefully. Site imagery lives in `public/images/`, and product/catalog content is rendered from the product records in the client data file.

### Database models

MongoDB collections are defined in `backend/db/models.js`:

- `enquiries` — quotes, contact messages, distributor enquiries, and international enquiries.
- `applications` — job applications and resume metadata.
- `jobs` — public job openings.
- `admins` — admin profile, scrypt password hash, and keyed session-token hashes.

Uploaded resumes are stored in `uploads/` using randomized filenames. The directory is created automatically and should be backed up and persisted in production deployments.

### Admin portal access

Start the admin server with `npm run start:admin`. It listens only on `127.0.0.1`, so it is not reachable from other machines by default. For remote administration, use an SSH tunnel or VPN rather than exposing the admin port publicly:

```bash
ssh -L 5001:127.0.0.1:5001 user@your-server
```

Then open <http://localhost:5001> locally.

Admin passwords are stored as scrypt hashes. Legacy plaintext passwords are rejected; run `npm run admin:password` once to replace them with a hashed password. Session tokens expire after `ADMIN_SESSION_HOURS`, are stored as keyed hashes, and are invalidated when the password is changed or `ADMIN_SECRET` is rotated.

To rotate the password without touching enquiries, applications, or jobs:

```bash
npm run admin:password
```

Set `ADMIN_PASSWORD` to choose a password, or omit it to generate and print a strong one. All sessions are invalidated.

## Security

The deployment posture is deliberately conservative:

- **Admin isolation** — the admin server binds to `127.0.0.1` and is never part of the public site process.
- **Password hashing** — scrypt with random salts; legacy plaintext passwords are rejected until rotated with `npm run admin:password`.
- **Session protection** — HMAC-hashed tokens, 12-hour default expiry, five-session limit, header-only authentication, and immediate invalidation on logout or password change.
- **Brute-force protection** — login is limited to 5 failed attempts per 15 minutes per IP; public submissions are limited to 10 per 15 minutes per IP.
- **Security headers** — Helmet with an explicit CSP, frame denial, MIME sniffing protection, and a strict referrer policy.
- **CORS removed** — the public site and API are same-origin; no wildcard cross-origin access is enabled.
- **Upload hardening** — resumes must be PDF, DOC, or DOCX, are capped at 5 MB, use random filenames, and are downloaded only through the authenticated admin endpoint. `uploads/` is not statically served.
- **Input hardening** — request sizes, field lengths, email/phone formats, statuses, and MongoDB object IDs are validated before use.
- **XSS hardening** — admin-rendered customer data and public job listings are HTML-escaped before insertion into the page.
- **Secret handling** — `.env`, `data/`, and `uploads/` are ignored; `ADMIN_SECRET` must be at least 32 characters.

Keep `uploads/` backed up and private, and restrict MongoDB network access to the application host.

## SMTP Notifications

Every outgoing email uses one sender: `SMTP_FROM`, which defaults to `contact@chroma-ator.com`. Recipients are selected by request type:

| Request | Recipient variable | Default |
| --- | --- | --- |
| Quote, product, general contact, distributor | `SALES_EMAIL` | `sales@chroma-ator.com` |
| International enquiry | `INTERNATIONAL_EMAIL` | `parushi@chroma-ator.com` |
| Service and technical support | `SERVICE_EMAIL` | `services@chroma-ator.com` |
| Job application | `APPLICATION_EMAIL` | `SALES_EMAIL` |

Nothing is hardcoded; changing an environment variable changes the destination.

### Configure SMTP

1. Create the sending mailbox `contact@chroma-ator.com` at your email provider and enable SMTP access for it.
2. Collect the SMTP host, port, username, and password (or app password) from the provider.
3. Set the following in `.env`:

```env
SMTP_HOST=smtp.your-provider.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=contact@chroma-ator.com
SMTP_PASS=your-app-password
SMTP_FROM=contact@chroma-ator.com

SALES_EMAIL=sales@chroma-ator.com
INTERNATIONAL_EMAIL=parushi@chroma-ator.com
SERVICE_EMAIL=services@chroma-ator.com
APPLICATION_EMAIL=sales@chroma-ator.com
```

4. Publish SPF, DKIM, and DMARC records for `chroma-ator.com`. Use the values your provider gives you. A typical SPF record is `v=spf1 include:_spf.google.com ~all`, but keep only one SPF record per domain and merge providers into it. DKIM is usually a provider-generated TXT or CNAME record. A starter DMARC record is `v=DMARC1; p=none; rua=mailto:contact@chroma-ator.com`.
5. Restart the public server so it reloads `.env`.
6. Submit one request of each type and confirm the destination inbox and the server log.

Common provider settings:

- **Google Workspace:** `smtp.gmail.com`, port `465` with `SMTP_SECURE=true` or port `587` with `SMTP_SECURE=false`. Requires 2-Step Verification and an app password. Google Workspace SMTP relay uses `smtp-relay.gmail.com`.
- **Microsoft 365:** `smtp.office365.com`, port `587`, `SMTP_SECURE=false`. SMTP AUTH may need to be enabled for the mailbox or an app password created.
- **cPanel / hosting mail:** usually `mail.chroma-ator.com`, port `465` with `SMTP_SECURE=true` or port `587` with `SMTP_SECURE=false`.
- **Transactional relay (SendGrid, Mailgun, Amazon SES, Postmark):** verify `chroma-ator.com` in the provider, then use its SMTP host, port, and credentials. This is the most reliable option for a website contact form.

Most providers require `SMTP_USER` to match `SMTP_FROM`, or require the domain to be verified before you can send as `contact@chroma-ator.com`. If the provider rejects the sender, the submission is still saved in the admin portal and `notificationSent` is `false`.

Notifications are best-effort. If SMTP delivery fails, the submission remains available in the admin portal, the API returns `notificationSent: false`, the website tells the visitor to contact the routed team, and the server logs the failure.

## Deployment Notes

The project has no frontend build step. Express serves the files in `public/` directly.

1. Install production dependencies with `npm ci --omit=dev`.
2. Set `NODE_ENV=production` and configure all environment variables through your hosting provider or a production `.env` file.
3. Use a managed MongoDB instance with TLS, a dedicated database user, and an IP allowlist limited to the application host.
4. Run the public site behind an HTTPS reverse proxy (Nginx, Caddy, or a platform equivalent). Set `TRUST_PROXY=1` only when that proxy is trusted.
5. Run the admin portal separately on the same host and keep it bound to loopback; do not expose port `5001` publicly. Use an SSH tunnel or VPN for remote access.
6. Generate a unique `ADMIN_SECRET` of at least 32 characters and set a strong initial admin password. Rotate both if they have ever been shared or committed.
7. Persist and back up the `uploads/` directory if applications with resumes are accepted. Do not place it under `public/`.
8. Use a process manager or platform service to keep both Node.js processes running.
9. Confirm the public site sends HTTPS, `Content-Security-Policy`, `X-Content-Type-Options`, and `X-Frame-Options` headers after deployment.

To reset the database during development, rerun `npm run seed` with the appropriate `MONGODB_URI`. Do not run the seed script against production data unless you intend to replace the seeded collections.

### If `data/db.json` was previously committed

Earlier versions of this repository tracked `data/db.json` and a `db.js` seed script. Both contained an admin password and sample customer data. Removing them from the working tree is not enough:

1. Rotate the admin password with `npm run admin:password` and invalidate all sessions.
2. Treat any customer names, emails, or phone numbers from that file as exposed.
3. Remove the file from Git history before publishing, for example with `git filter-repo` or the BFG Repo-Cleaner.
4. Force-push the rewritten history only after coordinating with anyone who has cloned the repository.

## Troubleshooting

| Problem | Check |
| --- | --- |
| `MongoDB connection failed` | Confirm MongoDB is running, `MONGODB_URI` is correct, and Atlas network access/IP allowlists include your host. |
| Admin server exits immediately | `ADMIN_SECRET` is missing or shorter than 32 characters. Generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. |
| Admin sign-in is rate-limited | Five failed attempts per 15 minutes are allowed per IP. Wait for the window to reset or restart the admin server. |
| Admin session expires quickly | Adjust `ADMIN_SESSION_HOURS`; changing `ADMIN_SECRET` invalidates all sessions immediately. |
| Emails are not delivered | Verify SMTP host, port, credentials, and TLS mode. The submission is still saved in the admin portal. |
| `EADDRINUSE` | Another process is using `PORT` or `ADMIN_PORT`; change the value in `.env`. |
| 3D studio does not render | The product photo fallback is shown when WebGL is unavailable. Check browser hardware acceleration and console errors. |
| Jobs do not appear on the careers page | Only jobs with `status: "open"` are returned by `GET /api/jobs`. Manage statuses in the admin portal. |

## License

The source code is released under the **ISC License**, as declared in `package.json`.

The Chroma-Ator name, logo, product imagery, project photography, and other brand assets remain the property of Chroma-Ator and are not covered by that license.

## Contact

- **Sales and general enquiries:** [sales@chroma-ator.com](mailto:sales@chroma-ator.com)
- **International business:** [parushi@chroma-ator.com](mailto:parushi@chroma-ator.com)
- **Website:** [chroma-ator.com](https://chroma-ator.com)
