# Beneficiary Nominee Platform

A beneficiary nomination workspace for Mthunzi Funeral Services, built as a **Power Apps Code App** with React, TypeScript, and Vite. The application uses SharePoint as its system of record for schemes, principal officers, nominations, and beneficiaries.

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Configuration](#configuration)
- [Available Scripts](#available-scripts)
- [Deployment](#deployment)
- [Security and Operational Notes](#security-and-operational-notes)
- [Additional Documentation](#additional-documentation)

## Overview

The Beneficiary Nominee Platform supports the end-to-end validation and endorsement workflow for beneficiary nominations. Operational users review incoming nominations, correct data issues, move cleared records through endorsement stages, and manage scheme/user administration.

The app runs inside the Power Apps host and uses generated Power Apps connector services for SharePoint access. Data is read directly from SharePoint on startup and refreshed during navigation.

### Connected Data Source

The app is configured for the SharePoint site:

`https://uapgroup.sharepoint.com/sites/bnf`

| App Entity | SharePoint List | Generated Service | Purpose |
| --- | --- | --- | --- |
| Schemes | `schemes` | `SchemesService` | Fund/scheme records and status |
| Principal officers / users | `principalOfficers` | `PrincipalOfficersService` | User profiles, roles, scheme assignments |
| Nominations | `Nomination Members` | `NominationMembersService` | Member nomination records and workflow state |
| Beneficiaries | `Nomination Nominees` | `NominationNomineesService` | Nominee/beneficiary records linked to nominations |

Connection mappings are defined in [`power.config.json`](./power.config.json). Generated connector models/services live under [`src/generated`](./src/generated).

## Key Features

### Workspace

- **Dashboard** - KPI overview, validation queue summary, recent nominations, and activity.
- **Tasks** - Validation queue for Pension Administration/Administration users. Review findings, correct records, add comments, and explicitly move cleared nominations to Pending PO.
- **Pending PO** - Principal Officer endorsement queue for assigned schemes.
- **Pending PA** - Pension Administrator endorsement queue for assigned second endorsers.
- **Active Members** - Approved nominations/members.
- **Active Beneficiaries** - Beneficiaries linked to approved nominations.
- **Reports** - Filterable operational reports with CSV export and browser print/PDF output.
- **Audit** - Comment and audit trail view for nomination activity.

### Administration

- **User Management** - Administration-only management of `principalOfficers` records, workflow roles, status, and scheme assignments.
- **Scheme Management** - Administration-only management of `schemes`, including assigned Principal Officer and active/disabled status.

### Workflow Highlights

- Validation-first workflow: nominations remain in Tasks until `Errors = Clear` and are explicitly promoted.
- Two-stage endorsement: **Pending PO** (Principal Officer / First Endorser) then **Pending PA** (Pension Administrator / Second Endorser) then **Approved**.
- Rejection requires a reason and is recorded in comments; PA rejection returns the nomination to Pending PO.
- Role and scheme scoping controls what users can view and act on.
- SharePoint remains the source of truth; the UI normalizes legacy status values for display.

## Technology Stack

| Area | Technology |
| --- | --- |
| UI | React 19, TypeScript |
| Build tooling | Vite 7, `@vitejs/plugin-react` |
| Power Apps integration | `@microsoft/power-apps`, `@microsoft/power-apps-vite`, Power Apps CLI |
| Data/connectors | Generated SharePoint connector services in `src/generated` |
| PDF rendering | `pdfjs-dist` |
| Linting | ESLint 9, TypeScript ESLint, React Hooks/Refresh plugins |

## Project Structure

```text
.
├── .power/                  # Generated Power Apps connector schemas
├── public/                  # Static assets
├── src/
│   ├── auth/                # Identity, role resolution, permissions
│   ├── components/          # Shared UI components (layout, drawer, badges, etc.)
│   ├── data/                # Types, SharePoint adapter, data context/store, demo data
│   ├── generated/           # Generated Power Apps connector models/services
│   ├── lib/                 # Formatting, validation, scope, export, comments, PDF helpers
│   ├── pages/               # Route-level screens
│   ├── styles/              # Global/design-system styles
│   ├── App.tsx              # App shell, providers, route gating
│   ├── main.tsx             # React bootstrap
│   ├── navigation.ts        # Navigation metadata and role visibility
│   └── router.tsx           # Lightweight hash router
├── docs/                    # Project documentation
├── power.config.json        # Power Apps app/data-source configuration
├── package.json
└── vite.config.ts
```

## Getting Started

### Prerequisites

- **Node.js** - compatible with the project dependencies (modern LTS recommended).
- **npm** - used by the existing lockfile/scripts.
- **Power Apps Code Apps CLI / host access** - required for connector-backed local runs.
- **Microsoft 365 account** with access to the configured SharePoint `bnf` site.

### Installation

```bash
npm install
```

### Run Locally

Connector calls require the Power Apps host. Do not rely on plain `vite` for full functionality.

```bash
npm start
```

`npm start` runs `pa app run`. After startup, open the **Local Play URL** printed by the CLI and sign in with an account that can access the SharePoint site.

### Optional Local Development Settings

The auth provider supports development-only identity/preview settings:

| Variable | Purpose |
| --- | --- |
| `VITE_DEV_USER_EMAIL` | Fallback dev identity email when Power Apps host identity is unavailable. |
| `VITE_DEV_USER_NAME` | Optional display name for the dev identity fallback. |
| `VITE_ENABLE_ROLE_PREVIEW=true` | Enables role preview in development builds only. |

> Role preview is disabled in production builds. A failed role lookup always falls back to least-privilege Employee access.

## Configuration

### Power Apps Configuration

[`power.config.json`](./power.config.json) contains the Power Apps app metadata and SharePoint connection references, including:

- App ID, display name, environment, and build entry point.
- Local app URL (`http://localhost:3000`).
- SharePoint data source table mappings for schemes, principal officers, nomination members, and nomination nominees.

### SharePoint / Connector Notes

- SharePoint is the source of truth; the app does not maintain a local persistent cache.
- Generated services/models under `src/generated` should be regenerated when connector schema changes.
- Some nomination fields (`Errors`, `Comments`, and certain endorser email fields) are handled through typed record intersections because generated models may lag schema changes.

## Available Scripts

| Command | Description |
| --- | --- |
| `npm install` | Install dependencies. |
| `npm start` | Run the app through Power Apps local play (`pa app run`). |
| `npm run dev` | Start Vite dev server (limited without Power Apps host connectors). |
| `npm run build` | Type-check (`tsc -b`) and create a production build. |
| `npm run lint` | Run ESLint across the project. |
| `npm run preview` | Preview the Vite production build. |
| `npm run deploy` | Build and push the app to Power Apps (`npm run build && pa app push`). |

## Deployment

1. Confirm `power.config.json` points to the correct environment, app, and SharePoint data sources.
2. Ensure the target SharePoint lists/columns match the expected schema.
3. Build and deploy:

   ```bash
   npm run deploy
   ```

4. Validate sign-in, role resolution, SharePoint reads/writes, and workflow transitions in the target Power Apps environment.

## Security and Operational Notes

- **Client-side guards are not authorization.** Route and button guards improve usability, but SharePoint/Power Platform permissions and trusted server-side flows must enforce write security.
- **Role resolution fails closed.** Missing, unknown, disabled, duplicate, or unreadable role assignments result in read-only Employee behavior or an error state as appropriate.
- **No local snapshot cache.** Data is reloaded from SharePoint on startup and page navigation; PDFs are fetched when opened.
- **Auditability.** The app appends comments for key actions and relies on SharePoint version/history capabilities for durable auditing.
- **Legacy status normalization.** Legacy endorsement/error values are normalized for UI behavior; raw source values remain visible where useful.

## Additional Documentation

- [Developer Guide](./docs/DEVELOPER_GUIDE.md) - architecture, data flow, modules, and development workflow.
- [User Guide](./docs/USER_GUIDE.md) - end-user workflows, roles, and common tasks.
- [Technical Reference](./docs/TECHNICAL_REFERENCE.md) - data model, statuses, permissions, and implementation reference.
- [Design System](./DESIGN_SYSTEM.md) - UI tokens and design conventions.
- [UI/UX Guide](./UI_UX_GUIDE.md) - UX guidance for the product.