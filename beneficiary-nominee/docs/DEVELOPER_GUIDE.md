# Developer Guide

This guide describes the architecture, code organization, data flow, and development workflow for the Beneficiary Nominee Platform.

## 1. Architecture Overview

The application is a **React + TypeScript** single-page app built with **Vite** and packaged as a **Power Apps Code App**. It uses:

- **Power Apps host** for runtime identity and connector access.
- **SharePoint** as the primary data store.
- **Generated connector services/models** in `src/generated` for typed SharePoint operations.
- **React Context** for auth and data state.
- **Hash-based routing** for simple in-app navigation.

### High-Level Flow

```text
Power Apps Host / Browser
        │
        ▼
    main.tsx
        │
        ▼
     App.tsx
  ┌─────┴─────┐
  │ Providers │  ToastProvider → AuthProvider → DataProvider
  └─────┬─────┘
        ▼
     AuthGate
        │
        ▼
      Shell / Layout
        │
        ▼
   Route Page Component
        │
        ▼
  useAuth() / useData()
        │
        ▼
 SharePoint adapter (src/data/sharepoint.ts)
        │
        ▼
 Generated connector services (src/generated/services/*)
        │
        ▼
 SharePoint lists on bnf site
```

## 2. Folder Structure

```text
src/
├── auth/                 # Authentication and authorization
│   ├── AuthProvider.tsx  # Resolves host identity and SharePoint role
│   ├── auth-context.ts   # Auth context and hook
│   └── roles.ts          # Role model, permissions, labels
├── components/           # Reusable UI components
│   ├── AccessDenied.tsx
│   ├── Badges.tsx
│   ├── Drawer.tsx
│   ├── Icon.tsx
│   ├── Layout.tsx
│   ├── Pagination.tsx
│   ├── PdfPreview.tsx
│   ├── RoleMenu.tsx
│   ├── SearchableSelect.tsx
│   ├── Toast.tsx
│   └── toast-context.ts
├── data/                 # Domain types and data access
│   ├── context.ts        # DataContext contract
│   ├── demo.ts           # Demo snapshot data
│   ├── sharepoint.ts     # SharePoint adapter/mapping/read-write operations
│   ├── store.tsx         # DataProvider, business mutations, refresh logic
│   └── types.ts          # Domain types
├── generated/            # Power Apps generated connectors/models/services
├── lib/                  # Pure helpers and business utilities
│   ├── comments.ts       # Comment append/parse helpers
│   ├── export.ts         # CSV download and print helpers
│   ├── format.ts         # Date/initials formatting
│   ├── nominations.ts    # Nomination/scheme helper logic
│   ├── pagination.ts     # Pagination hook/utilities
│   ├── pdf.ts            # PDF data URI helpers
│   ├── scope.ts          # Role/scheme scoping rules
│   └── validation.ts     # Error-status normalization and validation helpers
├── pages/                # Route screens
│   ├── Audit.tsx
│   ├── Beneficiaries.tsx
│   ├── BeneficiaryNominations.tsx
│   ├── Dashboard.tsx
│   ├── Reports.tsx
│   ├── SchemeManagement.tsx
│   ├── Tasks.tsx
│   └── UserManagement.tsx
├── styles/               # CSS
├── App.tsx               # App composition and route gating
├── main.tsx              # Entry point
├── navigation.ts         # Nav items, sections, role visibility
└── router.tsx            # Hash router
```

## 3. Application Bootstrap

### Entry Point

- [`src/main.tsx`](../src/main.tsx) mounts the React app and imports global styles.
- [`src/App.tsx`](../src/App.tsx) composes providers:
  1. `ToastProvider`
  2. `AuthProvider`
  3. `DataProvider`
  4. `AuthGate`
  5. `Shell`

### Auth Gate

`AuthGate` blocks the workspace until auth is ready. It shows:

- Loading state while identity/role resolution is in progress.
- Error state with retry when identity cannot be verified.

### Shell and Route Gating

`Shell`:

- Reads current hash route via `useRoute()`.
- Redirects legacy paths.
- Reloads SharePoint data on path changes (`refresh()`), but not query-string-only changes.
- Checks route access against nav role metadata and demo-mode restrictions.
- Renders `AccessDenied` when the current role cannot access a route.

## 4. Routing and Navigation

### Router

[`src/router.tsx`](../src/router.tsx) is a minimal hash router:

- Route format: `#/path?query=value`
- `useRoute()` listens to `hashchange`.
- `navigate()` updates `window.location.hash`.

### Navigation

[`src/navigation.ts`](../src/navigation.ts) defines nav items with:

- `path`, `label`, `subtitle`, `icon`
- `section` (`Workspace` or `Administration`)
- `roles` allowed to see/access the route

`navItemsForRole()` and `findNavItem()` are used by layout and route guard logic.

### Legacy Redirects

`App.tsx` redirects old routes such as `/policies`, `/nominees`, `/nominations/new`, `/activity`, and `/access`.

## 5. Authentication and Authorization

### Identity Resolution

[`src/auth/AuthProvider.tsx`](../src/auth/AuthProvider.tsx) resolves identity through `@microsoft/power-apps/app` `getContext()`.

- Primary identity: Power Apps host user principal name/full name/object ID.
- Dev fallback: `VITE_DEV_USER_EMAIL` and `VITE_DEV_USER_NAME` when host identity is unavailable.
- If identity cannot be resolved, auth enters an error state.

### Role Resolution

Roles are resolved from active `principalOfficers` SharePoint records by matching email.

Rules:

- Exactly one active matching record: use normalized SharePoint role.
- Multiple active matches: fail closed to `Employee` with warning.
- Disabled match only: `Employee` with warning.
- No match: `Employee` with warning.
- Role lookup failure: `Employee` with retryable warning; no elevated role granted.
- Demo seed mode (`#...?demo=seed`) may elevate an unmatched Employee to Adminstration for local demo behavior.

### Permission Model

[`src/auth/roles.ts`](../src/auth/roles.ts) defines:

- Roles: `Employee`, `Principal Officer`, `Pension Adminstration`, `Adminstration`.
- Assignable roles exclude `Employee`.
- Permissions such as `dashboard:view`, `tasks:manage`, `nominations:approve:po`, `nominations:approve:pa`, `nominations:reject`, `users:manage`, `schemes:manage`.
- `hasPermission()` is used by UI and data mutations.

> **Important:** UI checks are usability guards only. Server-side/SharePoint/Power Platform authorization must enforce real security.

## 6. Data Layer

### Domain Types

[`src/data/types.ts`](../src/data/types.ts) defines app-level types: `Nomination`, `Beneficiary`, `Scheme`, `SystemUser`, `ActivityItem`, drafts, corrections, and status unions.

### Data Context

[`src/data/context.ts`](../src/data/context.ts) exposes the `DataContextValue` contract used by pages/components through `useData()`.

### DataProvider / Store

[`src/data/store.tsx`](../src/data/store.tsx) is the main business layer. It:

- Loads SharePoint snapshot data (`fetchSharePointSnapshot`).
- Maps raw records to domain models.
- Maintains loading/refresh/error state.
- Derives session + historical activity.
- Implements mutations with permission checks and business rules.
- Refreshes local state after successful writes.

Key mutation behaviors:

- **Approve/reject** - validates stage, permissions, assigned endorser, clear-error gate, and writes decision.
- **Validate nomination** - updates `Errors`, comments, and optionally promotes Tasks -> Pending PO.
- **Add comment/corrections** - Tasks-only operational edits with audit comments.
- **User/scheme management** - Admin-only CRUD/status toggles with safeguards (e.g., keep at least one active Adminstration account).

### SharePoint Adapter

[`src/data/sharepoint.ts`](../src/data/sharepoint.ts) centralizes SharePoint access and mapping.

Responsibilities:

- Fetches snapshot records from generated services.
- Maps SharePoint records to app domain types.
- Normalizes legacy/variant status and role values.
- Handles nomination field compatibility (`Errors`, `Comments`, endorser email field variants).
- Writes decisions, validation updates, corrections, user/scheme updates.
- Fetches nomination PDF data URIs.

The adapter uses generated services from `src/generated/services/*` and model types from `src/generated/models/*`.

## 7. Key Modules

| Module | Responsibility |
| --- | --- |
| `src/auth/roles.ts` | Role order, assignable roles, permission matrix. |
| `src/auth/AuthProvider.tsx` | Identity + role resolution, fail-closed behavior. |
| `src/data/store.tsx` | Mutation orchestration, business rules, optimistic/local state updates. |
| `src/data/sharepoint.ts` | SharePoint I/O, normalization, field mapping. |
| `src/lib/scope.ts` | Filters nominations/beneficiaries by role and scheme assignment. |
| `src/lib/validation.ts` | Normalizes error status; computes task/clear rules. |
| `src/lib/nominations.ts` | Nomination helpers (scheme labels, task detection, stage labels). |
| `src/lib/comments.ts` | Append-only comment formatting. |
| `src/lib/export.ts` | CSV export and print report. |
| `src/lib/pdf.ts` | PDF data URI validation/decoding. |

## 8. Pages and Responsibilities

| Route | Page | Primary responsibility |
| --- | --- | --- |
| `/` | `Dashboard.tsx` | KPIs, queue summary, recent nominations/activity. |
| `/tasks` | `Tasks.tsx` | Validation queue, corrections, comments, promote to Pending PO. |
| `/pending-po`, `/pending-pa`, `/nominations` | `BeneficiaryNominations.tsx` | Endorsement queues and approved members views. |
| `/beneficiaries` | `Beneficiaries.tsx` | Approved beneficiary register. |
| `/reports` | `Reports.tsx` | Filtered reports and exports. |
| `/audit` | `Audit.tsx` | Audit/comment trail view. |
| `/users` | `UserManagement.tsx` | Admin user/role/scheme assignment management. |
| `/schemes` | `SchemeManagement.tsx` | Admin scheme management. |

## 9. Styling and UI Conventions

- Global styles are in `src/index.css` and `src/styles/ui.css`.
- Design tokens and visual patterns are documented in [`DESIGN_SYSTEM.md`](../DESIGN_SYSTEM.md).
- Shared UI primitives live in `src/components`.
- Keep new UI consistent with existing card/table/form/toast/drawer patterns.

## 10. Generated Code

`src/generated/` and `.power/` contain generated Power Apps connector artifacts.

Guidelines:

- Do not hand-edit generated files unless there is a strong reason and regeneration impact is understood.
- If SharePoint schema changes, regenerate connector services/models and update adapter mappings.
- `sharepoint.ts` contains compatibility handling for fields missing from generated models; review this when regenerating.

## 11. Development Workflow

### Install and Run

```bash
npm install
npm start
```

Use the Local Play URL from `pa app run` for connector-enabled testing.

### Quality Checks

```bash
npm run lint
npm run build
```

### Common Development Tasks

- **Add a page:** create page in `src/pages`, add route in `App.tsx`, add nav item in `navigation.ts`, confirm role access.
- **Add a data mutation:** add method in `DataContextValue`, implement in `store.tsx`, add/extend SharePoint adapter function, enforce permissions and audit comments.
- **Add a SharePoint field:** update generated models/services if needed, map in `sharepoint.ts`, expose in `types.ts`, update UI and validation.
- **Change workflow rules:** update `store.tsx`, `validation.ts`, `scope.ts`, and relevant pages/tests/docs.

## 12. Contribution Guidelines

- Follow existing TypeScript, React, and file organization patterns.
- Prefer small, focused modules; keep data access in `sharepoint.ts` and business rules in `store.tsx`/`lib`.
- Preserve auditability: significant workflow actions should append comments.
- Do not weaken role/permission checks. UI guards are not sufficient.
- Avoid editing generated connector files by hand when regeneration is the right fix.
- Run `npm run lint` and `npm run build` before submitting changes.
- Update documentation when routes, roles, workflow, or data schema behavior changes.

## 13. Troubleshooting

| Symptom | Likely Cause | Action |
| --- | --- | --- |
| "Could not read the SharePoint lists" | App opened outside Power Apps host or connector/auth issue | Use Local Play URL from `pa app run`; verify SharePoint access. |
| User sees Employee/read-only access | No active matching `principalOfficers` record, disabled/duplicate record, or role lookup failure | Verify `principalOfficers` record, status, and role; retry. |
| Nomination cannot move to Pending PO | `Errors` not `Clear`, or no active Principal Officer for scheme | Clear validation errors and assign active PO to scheme. |
| Endorsement action rejected | Wrong stage, wrong assigned endorser, or insufficient role | Check nomination status, assigned endorser emails, and role permissions. |
| SharePoint field save error | Schema mismatch or generated model drift | Confirm column exists/options match; regenerate connectors if needed. |