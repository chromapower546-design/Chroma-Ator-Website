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
| Public server | Node.js, Express 5, Multer, Nodemailer, CORS, dotenv |
| Database | MongoDB with Mongoose 9 |
| Admin portal | Express, vanilla JavaScript dashboard, token authentication |
| Assets | Static files under `public/`, uploaded resumes under `uploads/` |

## Project Structure

```text
Chroma-Ator-Website/
├── server.js                    # Public Express server and public API
├── products-data.js             # Server-side products, industries, and projects
├── backend/
│   ├── admin-server.js          # Local-only admin API and dashboard server
│   ├── admin/
│   │   └── index.html           # Admin SPA
│   └── db/
│       ├── connection.js        # MongoDB connection
│       ├── models.js            # Enquiry, Application, Job, Admin models
│       └── seed.js              # One-time seed from data/db.json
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
│   └── db.json                  # Bootstrap data used by the seed script
├── uploads/                     # Runtime resume uploads (created automatically)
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
| `ADMIN_PORT` | No | `5001` | Port for the admin portal. |
| `ADMIN_SECRET` | Yes, for admin | — | Strong secret for the admin server. The server refuses to start without it. |
| `SMTP_HOST` | Optional | — | SMTP server hostname. |
| `SMTP_PORT` | Optional | `587` | SMTP port; `587` for STARTTLS, `465` for implicit TLS. |
| `SMTP_SECURE` | Optional | Auto | Set to `true` for implicit TLS. Port `465` enables it automatically when omitted. |
| `SMTP_USER` / `SMTP_PASS` | Optional | — | SMTP credentials. Omit both for an unauthenticated relay. |
| `SMTP_FROM` | Optional | `SMTP_USER` or `sales@chroma-ator.com` | Sender address accepted by the SMTP provider. |
| `NOTIFY_EMAIL` | No | `sales@chroma-ator.com` | Recipient for quote, contact, and application notifications. |

> **Never commit `.env`.** It is already listed in `.gitignore`. Restart both servers after changing environment values.

### 3. Seed the database (first run only)

With MongoDB running and `MONGODB_URI` configured:

```bash
npm run seed
```

This imports `data/db.json` into MongoDB and creates the bootstrap admin account. The seed script replaces the admin account and repopulates the enquiries, applications, and jobs collections from the seed file, so run it only for initial setup or when you intentionally want to reset that data.

The bootstrap admin password is stored in `data/db.json`. Change it immediately after the first login through the admin portal.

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
| Admin portal | <http://localhost:5001> | Bound to `127.0.0.1`; use the password from `data/db.json` for the first login. |

Both applications must use the same `MONGODB_URI` to share enquiries, applications, and jobs.

## Available Scripts

| Command | Description |
| --- | --- |
| `npm start` | Start the public website. |
| `npm run dev` | Alias for starting the public website. |
| `npm run start:admin` | Start the admin portal on `127.0.0.1:5001`. |
| `npm run dev:admin` | Alias for starting the admin portal. |
| `npm run seed` | Import `data/db.json` into MongoDB. |
| `npm test` | Placeholder; no automated test suite is configured yet. |

## API Reference

### Public API

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/products` | List all products. |
| `GET` | `/api/products/:slug` | Fetch one product by slug. |
| `GET` | `/api/industries` | List all industries. |
| `GET` | `/api/projects` | List all project case studies. |
| `POST` | `/api/enquiries` | Create a quote, contact, distributor, or international enquiry. |
| `GET` | `/api/jobs` | List open job openings. |
| `POST` | `/api/applications` | Submit a job application with an optional resume. |

`POST /api/enquiries` accepts JSON. `name`, `email`, and `phone` are required; `type` defaults to `quote` and may be `quote`, `contact`, `distributor`, or `international`.

`POST /api/applications` accepts `multipart/form-data` with `fullName`, `email`, `phone`, optional `jobId`, `jobTitle`, `experience`, `currentCompany`, `coverNote`, and a `resume` file. Resume uploads are limited to **5 MB**.

Successful submissions return a reference ID and a `notificationSent` flag. When SMTP is unavailable or misconfigured, the record is still saved and the UI asks the visitor to contact sales directly.

### Admin API

The admin API is only available from the admin server and requires an `x-admin-token` header or a `token` query parameter. Tokens are issued by the login endpoint.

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
- `admins` — admin profile, password, and active session tokens.

Uploaded resumes are stored in `uploads/` using randomized filenames. The directory is created automatically and should be backed up and persisted in production deployments.

### Admin portal access

Start the admin server with `npm run start:admin`. It listens only on `127.0.0.1`, so it is not reachable from other machines by default. For remote administration, use an SSH tunnel or VPN rather than exposing the admin port publicly:

```bash
ssh -L 5001:127.0.0.1:5001 user@your-server
```

Then open <http://localhost:5001> locally.

## SMTP Notifications

Quote requests, contact messages, and job applications are saved in the admin portal and trigger an email notification to `NOTIFY_EMAIL` (default: `sales@chroma-ator.com`). Job application emails include the uploaded resume when one is provided.

Notifications are best-effort. If SMTP delivery fails, the submission remains available in the admin portal, the API returns `notificationSent: false`, the website tells the visitor to contact sales directly, and the server logs the failure.

Common SMTP settings:

- Port `587` with STARTTLS: `SMTP_PORT=587`, `SMTP_SECURE=false`.
- Port `465` with implicit TLS: `SMTP_PORT=465`, `SMTP_SECURE=true`.
- If your provider requires authentication, set both `SMTP_USER` and `SMTP_PASS`.
- Use an app-specific password where your email provider requires one.

Restart the servers after changing `.env`.

## Deployment Notes

The project has no frontend build step. Express serves the files in `public/` directly.

1. Install production dependencies with `npm ci --omit=dev`.
2. Set all environment variables through your hosting provider or a production `.env` file.
3. Use a managed MongoDB instance and restrict network access to the application.
4. Run the public site behind an HTTPS reverse proxy (Nginx, Caddy, or a platform equivalent).
5. Run the admin portal separately and keep it bound to loopback; do not expose port `5001` publicly.
6. Persist and back up the `uploads/` directory if applications with resumes are accepted.
7. Use a process manager or platform service to keep both Node.js processes running.

To reset the database during development, rerun `npm run seed` with the appropriate `MONGODB_URI`. Do not run the seed script against production data unless you intend to replace the seeded collections.

## Troubleshooting

| Problem | Check |
| --- | --- |
| `MongoDB connection failed` | Confirm MongoDB is running, `MONGODB_URI` is correct, and Atlas network access/IP allowlists include your host. |
| Admin server exits immediately | `ADMIN_SECRET` is missing. Add a strong value to `.env`. |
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
