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

The public site is a hash-routed single-page application (SPA) served by Express. Product, industry, and project catalog data, leads, applications, resumes, and jobs are all stored in MongoDB. Email notifications are delivered through SMTP on a best-effort basis; submissions are always retained in the admin portal even when email delivery fails. The application writes no business data to the local filesystem.

The repository runs two Node.js applications against the same MongoDB database:

- **Public website** (`server.js`) — marketing SPA, content APIs, lead capture, careers, and resume intake.
- **Admin portal** (`backend/admin-server.js`) — password-protected dashboard bound to `127.0.0.1`, with enquiry, application, and job management.

## Features

### Public website

- **Corporate SPA** with Home, Products, Catalogs, About, International, Projects, Careers, Support, Contact, and Legal views.
- **Interactive 3D Product Studio** built with Three.js, with a product-photo fallback when WebGL is unavailable.
- **Technical catalog viewer** for all six product lines, intentionally view-only with download, print, and source-view shortcuts disabled.
- **Product and industry sections** covering gas generators, gas engines, dual-fuel systems, composite dispensing units, dispensers, and mobile refuelling units.
- **Project case studies** with multi-image galleries, client details, and project highlights.
- **Lead capture** for quotes, contact enquiries, distributor/dealership applications, and international business enquiries.
- **Careers** with live job listings, resume upload, and a general “Future Opportunities” CV submission option. Resumes are stored in MongoDB with the application record.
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
| Assets | Static brand imagery under `public/`; resumes and all records stored in MongoDB |

## Project Structure

```text
Chroma-Ator-Website/
├── server.js                    # Public Express server and public API
├── backend/
│   ├── admin-server.js          # Local-only admin API and dashboard server
│   ├── admin/
│   │   └── index.html           # Admin SPA
│   ├── lib/
│   │   ├── passwords.js         # scrypt hashing and token helpers
│   │   └── validation.js        # Shared input validation
│   └── db/
│       ├── connection.js        # MongoDB connection
│       ├── content.js           # Seed source for catalog content
│       ├── content-seed.js      # Additive, idempotent content seeding
│       ├── models.js            # Enquiry, Application, Job, Admin, Product, Industry, Project
│       ├── seed.js              # Safe, non-destructive database bootstrap
│       └── set-admin-password.js # Safe admin password rotation
├── public/
│   ├── index.html               # Public app shell
│   ├── app.js                   # SPA router, views, modals, form handlers
│   ├── styles.css               # Main site styles
│   ├── theme-dark.css           # Dark-theme overrides
│   ├── emergent_theme.css       # Base theme styles
│   ├── theme.js                 # Theme switching
│   ├── globe.js                 # International presence globe
│   ├── images/                  # Site imagery and project galleries
│   ├── js/3d/                   # Three.js product models and viewer
│   └── vendor/                  # Local Three.js and Lucide builds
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
| `APPLICATION_EMAIL` | No | `parushi@chroma-ator.com` | Recipient for job applications. |

> **Never commit `.env`.** It is already listed in `.gitignore`. Restart both servers after changing environment values.

### 3. Seed the database (optional)

With MongoDB running and `MONGODB_URI` configured:

```bash
npm run seed
```

The seed is safe to rerun. It inserts product, industry, and project content only when it is missing, and creates an admin account only when none exists. It **never deletes** enquiries, applications, resumes, jobs, or existing admin accounts. The public server also performs the additive content seed at startup, so a fresh deployment becomes browsable without a manual step.

Set `ADMIN_PASSWORD` to at least 12 characters to choose the initial password. If it is omitted, a strong password is generated and printed once in the terminal. Store it in a password manager and change it after signing in. If an admin account already exists, use `npm run admin:password` to rotate its password instead.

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
| `npm run seed` | Additive, non-destructive database bootstrap: catalog content and, if needed, the admin account. |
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

`POST /api/applications` accepts `multipart/form-data` with `fullName`, `email`, `phone`, optional `jobId`, `jobTitle`, `experience`, `currentCompany`, `coverNote`, and a `resume` file. Resumes must be valid PDF, DOC, or DOCX files whose contents match the extension, and are limited to **5 MB**. The file is stored inside the MongoDB application document; nothing is written to disk.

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

### Everything lives in MongoDB

There is no runtime `data/` or `uploads/` directory. Enquiries, job applications (including resume bytes), jobs, admin accounts, products, industries, and projects are all stored in MongoDB and are read back from MongoDB by both servers and the admin portal. The application never persists business data to the local filesystem, which keeps deployments ephemeral and horizontally scalable.

### Product, industry, and project data

Catalog content has a single source of truth: MongoDB.

- On startup, the public server performs an additive seed from `backend/db/content.js` if any product, industry, or project is missing.
- `npm run seed` runs the same additive seed explicitly.
- The seed matches documents by `slug` (projects by `key`) and only inserts missing records. Existing documents, including edits made directly in the database, are never overwritten.
- The browser fetches `/api/products`, `/api/industries`, and `/api/projects`; there is no duplicated client-side catalog file.

To change catalog copy, edit the documents in MongoDB (or update `backend/db/content.js` and insert the new records). Site imagery still lives in `public/images/` and is referenced by URL.

Project galleries support an `images` array; the first image is used as the card/cover image. The home page features the first four projects in `order`, so adjust `order` values to control the sequence.

### Database models

MongoDB collections are defined in `backend/db/models.js`:

- `enquiries` — quotes, contact messages, distributor enquiries, service requests, and international enquiries.
- `applications` — job applications plus resume metadata and resume bytes (`resumeData` is excluded from list queries by default).
- `jobs` — public job openings.
- `admins` — admin profile, scrypt password hash, and keyed session-token hashes.
- `products`, `industries`, `projects` — public catalog content served by the read-only public APIs.

Resume bytes are embedded in the application document. Resumes larger than 5 MB are rejected, staying well below MongoDB's 16 MB document limit. Back up MongoDB as a single unit; there is no separate upload volume to manage.

### Resumes from before the migration

Earlier builds wrote resumes to a local `uploads/` directory. That directory is no longer created or read, and its contents were never part of the repository. Applications created before the migration therefore have no retrievable resume: the admin portal shows a resume button only when `hasResume` is set, and the download endpoint returns `404` otherwise. New applications store the file bytes in MongoDB, so this applies only to historical records. Old resume files cannot be reconstructed from the database.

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
- **Upload hardening** — resumes are validated by both extension and file signature, capped at 5 MB, stored in MongoDB, and streamed only through the authenticated admin endpoint. No upload is ever written to disk or served statically.
- **Input hardening** — request sizes, field lengths, email/phone formats, statuses, and MongoDB object IDs are validated before use.
- **XSS hardening** — admin-rendered customer data and public job listings are HTML-escaped before insertion into the page.
- **Secret handling** — `.env` is ignored; `ADMIN_SECRET` must be at least 32 characters.

There is no upload volume to back up. Restrict MongoDB network access to the application host and protect its backups, because they now contain resumes as well as enquiry data.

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

> **Match the SMTP provider to the mailbox that owns the domain.** For this deployment the `chroma-ator.com` mailboxes are hosted on Microsoft 365, so the reliable choice for `SMTP_FROM=contact@chroma-ator.com` is `smtp.office365.com` on port `587` (with SMTP AUTH enabled for the mailbox). A personal Gmail account can only send as `contact@chroma-ator.com` after that address is verified under “Send mail as”, and Google may still rewrite the sender. If notification mail must go through Gmail, set `SMTP_FROM` to the Gmail address and accept that replies route to that inbox, or use a transactional relay with the domain verified.

Notifications are best-effort. If SMTP delivery fails, the submission remains available in the admin portal, the API returns `notificationSent: false`, the website tells the visitor to contact the routed team, and the server logs the failure.

## Deployment Notes

The project has no frontend build step. Express serves the files in `public/` directly.

1. Install production dependencies with `npm ci --omit=dev`.
2. Set `NODE_ENV=production` and configure all environment variables through your hosting provider or a production `.env` file.
3. Use a managed MongoDB instance with TLS, a dedicated database user, and an IP allowlist limited to the application host.
4. Run the public site behind an HTTPS reverse proxy (Nginx, Caddy, or a platform equivalent). Set `TRUST_PROXY=1` only when that proxy is trusted.
5. Run the admin portal separately on the same host and keep it bound to loopback; do not expose port `5001` publicly. Use an SSH tunnel or VPN for remote access.
6. Generate a unique `ADMIN_SECRET` of at least 32 characters and set a strong initial admin password. Rotate both if they have ever been shared or committed.
7. Back up MongoDB on a schedule; it contains enquiries, applications, resumes, and catalog content.
8. Use a process manager or platform service to keep both Node.js processes running. Both servers handle `SIGTERM`/`SIGINT` and close MongoDB cleanly.
9. Confirm the public site sends HTTPS, `Content-Security-Policy`, `X-Content-Type-Options`, and `X-Frame-Options` headers after deployment.

`npm run seed` is safe to rerun in production: it only inserts missing catalog content and never deletes or overwrites records.

## Deploy to Render

The repository includes a `render.yaml` blueprint for the public website. The admin portal is not deployed by default; run it on a trusted machine and connect to the same database (see step 9).

### 1. Prepare MongoDB Atlas

Render connects from public egress IPs that change, so the Atlas allowlist must include them.

1. Sign in to [MongoDB Atlas](https://cloud.mongodb.com) and open your project.
2. Go to **Network Access** → **Add IP Address**.
3. Add `0.0.0.0/0` (allow from anywhere) for the simplest setup, or add the [Render outbound IP ranges](https://render.com/docs/static-outbound-ip-addresses) for your service's region. Render's free plan uses shared egress addresses, so `0.0.0.0/0` is usually required.
4. Confirm the database user in **Database Access** has read/write access to the `chroma-ator` database.
5. Copy the connection string from **Database** → **Connect** → **Drivers**. It looks like `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/chroma-ator`.

> A connection error in the Render logs that mentions "IP that isn't whitelisted" means step 3 is incomplete. Fix the allowlist, then choose **Manual Deploy → Deploy latest commit** to restart.

### 2. Push the repository

Render deploys from a Git remote. Make sure the latest commits are on the branch Render will track (usually `main`):

```bash
git push origin main
```

### 3. Create the web service

1. In the [Render dashboard](https://dashboard.render.com), choose **New +** → **Web Service**.
2. Connect the GitHub (or GitLab) repository that contains this project.
3. Fill in:
   - **Name:** `chroma-ator-website`
   - **Region:** the region closest to your customers (for example Singapore or Frankfurt)
   - **Branch:** `main`
   - **Runtime:** Node
   - **Build Command:** `npm ci`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
   - **Instance Type:** Free (upgrade to a paid instance for SMTP, see step 7)
4. Choose **Create Web Service**.

Alternatively, use the blueprint: **New +** → **Blueprint**, select the repository, and Render reads `render.yaml` automatically.

### 4. Add environment variables

In **Environment** → **Add Environment Variable**, add at least:

| Key | Value |
| --- | --- |
| `MONGODB_URI` | Atlas connection string from step 1 |
| `SMTP_HOST` | `smtp.office365.com` (or your provider) |
| `SMTP_PORT` | `587` |
| `SMTP_SECURE` | `false` |
| `SMTP_USER` | Mailbox login |
| `SMTP_PASS` | Mailbox password or app password |
| `SMTP_FROM` | `contact@chroma-ator.com` |
| `SALES_EMAIL` | `sales@chroma-ator.com` |
| `SERVICE_EMAIL` | `services@chroma-ator.com` |
| `INTERNATIONAL_EMAIL` | `parushi@chroma-ator.com` |
| `APPLICATION_EMAIL` | `sales@chroma-ator.com` |

`PORT` is injected by Render; do not set it. `TRUST_PROXY=1` is already in `render.yaml` for Render's load balancer. Save the variables; Render redeploys automatically.

### 5. Verify the deployment

1. Open the service URL and confirm the home page, products, projects, careers, and contact pages load.
2. Open `https://<your-service>.onrender.com/api/health`. It should return `{"success":true,"status":"ok","database":"connected"}`.
3. Submit a test enquiry and confirm it appears in the admin portal and that notification email is delivered.
4. Check **Logs** for `MongoDB connected`, `Content seeded`, and the mail routing summary.

### 6. Custom domain and HTTPS

1. In the service, open **Settings** → **Custom Domains** → **Add Custom Domain** and enter `chroma-ator.com` (and `www` if required).
2. Create the DNS records Render shows at your domain registrar.
3. Keep **Automatic HTTPS** enabled; Render issues and renews the certificate.
4. Add the Render domain to `Content-Security-Policy` only if you add third-party embeds; the current policy already allows the fonts and Tailwind CDN.

### 7. Outgoing email on Render

Render blocks outbound SMTP ports `25`, `465`, and `587` on the free plan (`25` is blocked on every plan). Symptoms are saved enquiries with `notificationSent: false` and a timeout in the logs.

- Recommended: upgrade the service to a paid instance, then use `smtp.office365.com:587`.
- Alternative: use an SMTP relay that accepts port `2525` and set `SMTP_PORT=2525`.
- The submission is always stored in MongoDB even when email fails, so no enquiry is lost.

### 8. Free-plan behaviour

Free web services sleep after inactivity and take about a minute to wake. They also restart on every deploy. The app handles `SIGTERM` and closes MongoDB cleanly, so requests in flight finish before the process exits.

### 9. Admin portal (optional)

The admin portal is deliberately loopback-only by default. To use it while the public site is on Render:

1. Run it locally against the same Atlas database: set `MONGODB_URI` in your local `.env` and run `npm run start:admin`.
2. Open `http://127.0.0.1:5001` and sign in.
3. If you must host it, deploy a second Render service with start command `npm run start:admin` and set `ADMIN_HOST=0.0.0.0`. On Render the admin server detects the platform and listens on `$PORT`. Protect it with a strong `ADMIN_PASSWORD`, a unique `ADMIN_SECRET` of 32+ characters, and HTTPS; consider restricting access with Render's IP allowlist.

### If old data was previously committed

Earlier versions of this repository tracked `data/db.json` and a `db.js` seed script containing an admin password and sample customer data. Removing them from the working tree is not enough if that history was published:

1. Rotate the admin password with `npm run admin:password` and invalidate all sessions.
2. Treat any customer names, emails, or phone numbers from that file as exposed.
3. Remove the files from Git history before publishing, for example with `git filter-repo` or the BFG Repo-Cleaner.
4. Force-push the rewritten history only after coordinating with anyone who has cloned the repository.

## Troubleshooting

| Problem | Check |
| --- | --- |
| `MongoDB connection failed` | Confirm MongoDB is running, `MONGODB_URI` is correct, and Atlas network access/IP allowlists include your host. |
| Admin server exits immediately | `ADMIN_SECRET` is missing or shorter than 32 characters. Generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. |
| Admin sign-in is rate-limited | Five failed attempts per 15 minutes are allowed per IP. Wait for the window to reset or restart the admin server. |
| Admin session expires quickly | Adjust `ADMIN_SESSION_HOURS`; changing `ADMIN_SECRET` invalidates all sessions immediately. |
| Emails are not delivered | Verify SMTP host, port, credentials, and TLS mode. The submission is still saved in the admin portal. |
| Provider rejects the sender or mail lands in spam | `SMTP_FROM` is not authorised by the SMTP account. Use the provider that hosts the domain's mailboxes (Microsoft 365 for `chroma-ator.com`), or verify the From address, and publish SPF, DKIM, and DMARC. |
| `EADDRINUSE` | Another process is using `PORT` or `ADMIN_PORT`; change the value in `.env`. |
| 3D studio does not render | The product photo fallback is shown when WebGL is unavailable. Check browser hardware acceleration and console errors. |
| Jobs do not appear on the careers page | Only jobs with `status: "open"` are returned by `GET /api/jobs`. Manage statuses in the admin portal. |
| Product, industry, or project sections are empty | Check the server log for content-seed errors, confirm `MONGODB_URI` points at the right database, and run `npm run seed`. |
| Resume download returns 404 | The application has no stored resume. Records created before database storage was enabled had files in the removed `uploads/` directory and cannot be recovered from MongoDB. |

## License

The source code is released under the **ISC License**, as declared in `package.json`.

The Chroma-Ator name, logo, product imagery, project photography, and other brand assets remain the property of Chroma-Ator and are not covered by that license.

## Contact

- **Sales and general enquiries:** [sales@chroma-ator.com](mailto:sales@chroma-ator.com)
- **International business:** [parushi@chroma-ator.com](mailto:parushi@chroma-ator.com)
- **Website:** [chroma-ator.com](https://chroma-ator.com)
