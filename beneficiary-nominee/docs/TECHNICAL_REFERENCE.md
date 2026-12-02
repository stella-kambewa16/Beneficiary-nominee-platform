# Technical Reference

This document provides a technical reference for the Beneficiary Nominee Platform, including data models, SharePoint mappings, workflow rules, permissions, and key implementation details.

## 1. Runtime and Integration

| Item | Value |
| --- | --- |
| App type | Power Apps Code App |
| Frontend | React 19 + TypeScript + Vite |
| Router | Custom hash router (`src/router.tsx`) |
| Data source | SharePoint (`https://uapgroup.sharepoint.com/sites/bnf`) |
| Connector layer | Generated services/models in `src/generated` |
| Config file | `power.config.json` |

### SharePoint Connection Mapping

Defined in `power.config.json`:

| Logical Source | SharePoint Table Name | Generated Service |
| --- | --- | --- |
| `schemes` | `0347d8cd-dc91-4438-80d6-af07ef478be2` | `SchemesService` |
| `principalofficers` | `f96c81db-00c6-476e-bdb9-6cd5183de131` | `PrincipalOfficersService` |
| `nominationmembers` | `5bf909ce-55d4-4979-83a8-1d508c08d1bb` | `NominationMembersService` |
| `nominationnominees` | `27fc663a-d022-4034-aedb-793831319bdd` | `NominationNomineesService` |

> The README previously referenced an Office 365 Outlook workflow email connector. The current `power.config.json` and `src` implementation include SharePoint connector mappings; verify any Outlook/email integration before documenting it as active behavior.

## 2. Domain Model

Defined primarily in [`src/data/types.ts`](../src/data/types.ts).

### Core Types

#### `NominationStatus`

```ts
'Submitted' | 'Tasks' | 'Pending PO' | 'Pending PA' | 'Approved' | 'Rejected'
```

#### `NominationErrorStatus`

```ts
'Missing Scheme' | 'Missing Principal Officer' | 'Missing Information' | 'Clear'
```

#### `UserRole`

```ts
'Employee' | 'Principal Officer' | 'Pension Adminstration' | 'Adminstration'
```

#### `Scheme`

| Field | Type | Notes |
| --- | --- | --- |
| `id` | `string` | SharePoint item ID |
| `name` | `string` | Display name |
| `title` | `string` | SharePoint title |
| `schemeName` | `string` | SharePoint scheme name |
| `status` | `SchemeStatus` | `Active` / `Disabled` |
| `sourceStatus` | `string` | Raw SharePoint status |
| `createdDate` | `string` | Created date |

#### `SystemUser`

| Field | Type | Notes |
| --- | --- | --- |
| `id` | `string` | SharePoint item ID |
| `name`, `email`, `phone` | `string` | Identity/contact fields |
| `role` | `UserRole` | Highest-privilege role for compatibility |
| `roles` | `UserRole[]` | All assigned workflow roles |
| `status` | `UserStatus` | `Active` / `Disabled` |
| `schemeId` / `schemeIds` | `string \| null` / `string[]` | Assigned scheme(s) |
| `schemeCode` / `schemeName` | `string` | Raw/derived scheme assignment fields |

#### `Nomination`

Key fields include: `id`, `referenceNumber`, member details (`memberNumber`, `memberName`, `memberDob`, contact fields), scheme/fund fields, `status`, `sourceStatus`, `errorStatus`, `sourceErrors`, `comments`, `warnings`, `pdfDataUri`, totals/counts, endorsement names/emails, and timestamps.

#### `Beneficiary`

Key fields include: `id`, `title`, `memberNumber`, `memberItemId`, `rowNumber`, `dateOfBirth`, `relationship`, `identityNumber`, `benefitCurrentPct`, `benefitRevisedPct`, `fundName`, `refNumber`.

## 3. SharePoint Field Mapping

The adapter in [`src/data/sharepoint.ts`](../src/data/sharepoint.ts) maps SharePoint records to domain types.

### Schemes (`schemes`)

| Domain | SharePoint / Notes |
| --- | --- |
| `id` | Item ID |
| `title` / `schemeName` / `name` | `Title`, `schemeName`; app normalizes display name |
| `status` | Derived from `scheme-status`; blank/legacy treated as Active where applicable |
| `createdDate` | `Created` |

### Principal Officers (`principalOfficers`)

| Domain | SharePoint / Notes |
| --- | --- |
| `name` | `fullname` / title fallback |
| `email` | `email` |
| `phone` | `contactno` |
| `roles` / `role` | `PrincipalOfficersRole`; supports multi-role normalization |
| `status` | `status` text column normalized to Active/Disabled |
| `schemeIds` | Derived from `schemecode`/`schemename` assignments; multiple values may be semicolon-delimited |
| addresses | `physicaladdress`, `postaladdress` (present in list; mapped as needed) |

### Nomination Members (`Nomination Members`)

| Domain | SharePoint / Notes |
| --- | --- |
| `referenceNumber` | `refNumber` |
| member fields | `MemberNumber`, `Title`/member name, `DateOfBirth`, `BranchCode`, `CostCentre`, `EmailAddress`, phone fields |
| scheme/fund | `FundName` and scheme resolution |
| status | `endorseStatus` normalized to app statuses |
| validation | `Errors` (compatibility handling) |
| audit | `Comments` (compatibility handling), `Warnings` legacy mirror |
| endorsement | `1stEndorserName`, `1stEndorserEmail`/variant fields, `2ndEndorseName`, `2ndEndorseEmail` |
| PDF/source | `PdfDataUri`, source file fields |
| totals | `NomineeCount`, `TotalCurrentPct`, `TotalRevisedPct` |

### Nomination Nominees (`Nomination Nominees`)

| Domain | SharePoint / Notes |
| --- | --- |
| `title` | Nominee name/title |
| link to nomination | `refNumber`; fallback via `Member#Id` lookup to Nomination Members ID |
| beneficiary fields | `MemberNumber`, `RowNumber`, `DateOfBirth`, `Relationship`, `IdentityNumber`, `BenefitCurrentPct`, `BenefitRevisedPct`, `FundName` |

## 4. Workflow and Status Rules

### Status Flow

```text
New / blank / Submitted
        │
        ▼
      Tasks  ◄──────────────┐
        │  (Errors must be  │
        │   Clear, then     │
        │   explicit move)  │
        ▼                   │
    Pending PO ──reject─────┘ (if returned to Tasks by validation rules)
        │
        ├──endorse──► Pending PA ──approve──► Approved
        │                 │
        └──reject──► Rejected        └──PA reject──► Pending PO
```

### Validation Rules

- `Errors` is normalized by `normalizeNominationErrorStatus()`.
- Recognized values: `Missing Scheme`, `Missing Principal Officer`, `Missing Information`, `Clear`.
- Nominations with non-clear errors are treated as Tasks/validation-blocked.
- `validateNomination()` in `store.tsx`:
  - can update error state and comments;
  - can promote to `Pending PO` only when `Errors = Clear`, nomination is in Tasks queue, and an active Principal Officer is assigned for the scheme.
  - if a pending nomination is set to non-clear, it returns to `Tasks`.

### Endorsement Rules

- **PO stage**: nomination must be `Pending PO`, `Errors = Clear`, actor must have PO-stage permission, and actor must be assigned first endorser (or Admin override as implemented).
- **PA stage**: nomination must be `Pending PA`, `Errors = Clear`, actor must have PA-stage permission, and actor must be assigned second endorser (or Admin override).
- **Reject**: reason required; writes audit comment; PA rejection returns to `Pending PO`, PO rejection sets `Rejected`.
- Decision writes update status, endorser fields, comments, and legacy warning on rejection.

## 5. Permissions and Role Matrix

Defined in [`src/auth/roles.ts`](../src/auth/roles.ts).

| Permission | Employee | Principal Officer | Pension Adminstration | Adminstration |
| --- | ---: | ---: | ---: | ---: |
| `dashboard:view` | Yes | Yes | Yes | Yes |
| `nominations:view` | No | Yes | Yes | Yes |
| `beneficiaries:view` | No | Yes | Yes | Yes |
| `reports:view` | No | Yes | Yes | Yes |
| `tasks:manage` | No | No | Yes | Yes |
| `nominations:approve:po` | No | Yes | Yes | Yes |
| `nominations:approve:pa` | No | No | Yes | Yes |
| `nominations:reject` | No | Yes | Yes | Yes |
| `users:manage` | No | No | No | Yes |
| `schemes:manage` | No | No | No | Yes |

### Route Visibility

| Route | Roles |
| --- | --- |
| `/` | Everyone |
| `/tasks` | Pension Adminstration, Adminstration |
| `/pending-po` | Principal Officer, Pension Adminstration, Adminstration |
| `/pending-pa` | Pension Adminstration, Adminstration |
| `/nominations`, `/beneficiaries`, `/reports`, `/audit` | Principal Officer, Pension Adminstration, Adminstration |
| `/users`, `/schemes` | Adminstration |

## 6. Scoping Rules

Implemented in [`src/lib/scope.ts`](../src/lib/scope.ts).

- **Employee**: no nomination/beneficiary scope.
- **Principal Officer**: nominations for assigned schemes; Pending PO items constrained to assigned endorser where applicable.
- **Pension Adminstration**: sees Tasks/Submitted; sees Pending PA assigned by second endorser email; sees scheme-assigned nominations with PO-stage constraints; can access relevant assigned records.
- **Adminstration**: full nomination scope.
- Beneficiary scope is derived from visible nominations by `refNumber` or `memberItemId`.

## 7. Data Store Actions

`DataContextValue` exposes these operations:

| Action | Purpose | Key Guard |
| --- | --- | --- |
| `refresh` | Re-read SharePoint snapshot | N/A |
| `approveNomination` | Endorse/approve by stage | Stage permission, assigned endorser, clear errors |
| `rejectNomination` | Reject/return with reason | Stage permission, reason required, clear errors |
| `validateNomination` | Set Errors, comments, optional promote | `tasks:manage` |
| `addNominationComment` | Append task comment | `tasks:manage`, task edit access |
| `updateNominationDetails` | Correct nomination fields | Task edit access |
| `updateBeneficiaryDetails` | Correct beneficiary fields | Task edit access |
| `createUser/updateUser/toggleUserStatus` | Manage principal officers | `users:manage` |
| `createScheme/updateScheme/toggleSchemeStatus` | Manage schemes | `schemes:manage` |
| `getBeneficiariesForNomination` | Resolve linked beneficiaries | N/A |

## 8. Component/Page Reference

### Pages

| File | Description |
| --- | --- |
| `src/pages/Dashboard.tsx` | Operational dashboard and queue summary. |
| `src/pages/Tasks.tsx` | Validation/correction workflow. |
| `src/pages/BeneficiaryNominations.tsx` | Pending PO, Pending PA, and approved nominations views. |
| `src/pages/Beneficiaries.tsx` | Approved beneficiaries register. |
| `src/pages/Reports.tsx` | Reporting and exports. |
| `src/pages/Audit.tsx` | Audit/comment trail. |
| `src/pages/UserManagement.tsx` | Admin user management. |
| `src/pages/SchemeManagement.tsx` | Admin scheme management. |

### Shared Components

| File | Description |
| --- | --- |
| `Layout.tsx` | App shell, sidebar, responsive layout. |
| `Drawer.tsx` | Detail/edit drawer UI. |
| `Badges.tsx` | Status/error/role badges. |
| `Toast.tsx` / `toast-context.ts` | Notification system. |
| `AccessDenied.tsx` | Unauthorized route state. |
| `PdfPreview.tsx` | PDF rendering/preview. |
| `Pagination.tsx` | Table/list pagination controls. |
| `SearchableSelect.tsx` | Searchable selection input. |
| `RoleMenu.tsx` | Role/identity UI control. |
| `Icon.tsx` | Icon registry/component. |

## 9. Configuration Reference

### Environment Variables

| Variable | Scope | Description |
| --- | --- | --- |
| `VITE_DEV_USER_EMAIL` | Dev fallback | Email used when host identity is unavailable. |
| `VITE_DEV_USER_NAME` | Dev fallback | Display name for dev fallback identity. |
| `VITE_ENABLE_ROLE_PREVIEW` | Dev only | Enables role preview when set to `true` in dev build. |

### Scripts

| Script | Command | Purpose |
| --- | --- | --- |
| `dev` | `vite` | Vite dev server. |
| `start` | `pa app run` | Power Apps local play. |
| `build` | `tsc -b && vite build` | Type-check and build. |
| `lint` | `eslint .` | Lint codebase. |
| `preview` | `vite preview` | Preview production build. |
| `deploy` | `npm run build && pa app push` | Build and deploy to Power Apps. |

## 10. Known Constraints and Implementation Notes

- **No persistent local cache.** Data reloads from SharePoint on startup and path navigation.
- **Generated model drift.** Some nomination fields are accessed via compatibility patches because generated models may not include them.
- **Client-side authorization is not sufficient.** Enforce security in SharePoint/Power Platform/server-side flows.
- **Legacy status values.** `endorseStatus` is normalized on read; raw values should remain inspectable for diagnostics.
- **Duplicate active officer records fail closed.** Auth resolves to Employee and warns.
- **Email workflow claim.** Verify Outlook/email integration separately; current repo config shows SharePoint connector mappings only.