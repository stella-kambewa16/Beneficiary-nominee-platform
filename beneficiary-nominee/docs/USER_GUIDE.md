# User Guide

This guide explains how to use the Beneficiary Nominee Platform for day-to-day nomination validation, endorsement, reporting, and administration.

## 1. Getting Access

### Sign-In

- Open the app through the **Power Apps Local Play URL** (local development) or the deployed Power Apps app.
- Sign in with your Microsoft 365 account.
- The app resolves your workflow role from the `principalOfficers` SharePoint list.

### Role-Based Access

Your role determines which screens and actions are available.

| Role | Typical Access |
| --- | --- |
| **Employee** | Read-only fallback access; limited visibility. |
| **Principal Officer** | Dashboard, assigned nominations, beneficiaries, reports, audit; can endorse/reject Pending PO items assigned to them. |
| **Pension Adminstration** | Dashboard, Tasks, Pending PO/PA, approved records, reports, audit; validates/corrects Tasks and acts on assigned Pending PA items. |
| **Adminstration** | Full operational access plus User Management and Scheme Management. |

> If your account has no active workflow role, the app applies read-only Employee access. Contact an administrator to be assigned the correct role.

## 2. Navigation

The sidebar is grouped into two sections:

### Workspace

- **Dashboard** - Overview of KPIs, validation queue, recent nominations, and activity.
- **Tasks** - Nominations requiring validation/correction before endorsement.
- **Pending PO** - Nominations awaiting Principal Officer endorsement.
- **Pending PA** - Nominations awaiting Pension Administrator endorsement.
- **Active Members** - Approved nominations.
- **Active Beneficiaries** - Beneficiaries linked to approved nominations.
- **Reports** - Filterable reports and exports.
- **Audit** - Comment/audit trail view.

### Administration (Adminstration only)

- **User Management** - Manage users, roles, status, and scheme assignments.
- **Scheme Management** - Manage schemes and scheme status.

## 3. Dashboard

The Dashboard provides a quick operational view:

- **KPI cards** for nominations, validation, approvals, beneficiaries, active members, allocation, schemes, and principal officers.
- **Validation queue summary** showing open task volume, error breakdown, age indicators, and shortcut to Tasks.
- **Recent nominations and activity** for quick follow-up.
- **Blank Beneficiary Nomination Form** download, where available.

Use the Dashboard to identify backlog, validation issues, and items requiring attention.

## 4. Tasks (Validation Queue)

**Who can use it:** Pension Adminstration and Adminstration.

Tasks contains nominations that are new, submitted, returned, or have unresolved validation errors.

### What You Can Do

- Review nomination details and linked beneficiaries.
- Correct scheme/member/beneficiary information.
- Add validation comments.
- Set/update the SharePoint `Errors` value.
- Move a cleared nomination to **Pending PO**.

### Validation Rules

- `Errors` can be: `Missing Scheme`, `Missing Principal Officer`, `Missing Information`, or `Clear`.
- Saving `Errors = Clear` does **not** automatically move the nomination.
- Use **Move to Pending PO** only when the record is ready for endorsement.
- A nomination cannot be endorsed unless `Errors = Clear`.

### Typical Task Workflow

1. Open the nomination from Tasks.
2. Review validation findings and source details.
3. Correct missing or incorrect information.
4. Add a comment describing the change.
5. Set `Errors` to `Clear` when resolved.
6. Click **Move to Pending PO**.

## 5. Pending PO (Principal Officer Endorsement)

**Who can use it:** Principal Officer, Pension Adminstration, Adminstration (subject to assignment/rules).

Pending PO contains nominations that passed validation and are waiting for first endorsement.

### What You Can Do

- Review nomination and beneficiary details.
- Endorse the nomination to move it to **Pending PA**.
- Reject the nomination with a required reason.

### Important Rules

- Only the assigned First Endorser (or authorized Admin override) can act.
- The nomination must be `Clear` of validation errors.
- Rejection requires a written reason.

## 6. Pending PA (Pension Administrator Endorsement)

**Who can use it:** Pension Adminstration and Adminstration (subject to assignment/rules).

Pending PA contains nominations endorsed by the Principal Officer and awaiting second endorsement.

### What You Can Do

- Review the nomination and prior endorsement details.
- Approve the nomination.
- Reject with a reason; PA rejection returns the nomination to **Pending PO**.

### Important Rules

- Only the assigned Second Endorser (or authorized Admin override) can act.
- The same nomination must be handled by different users at PO and PA stages where enforced by workflow rules.
- Rejection requires a written reason.

## 7. Active Members and Active Beneficiaries

### Active Members

Shows approved nominations/members. Use this view to confirm approved records and inspect nomination details.

### Active Beneficiaries

Shows beneficiaries linked to approved nominations. You can view details, search, and export the current view as supported by the screen.

## 8. Reports

**Who can use it:** Roles with report access (typically Principal Officer, Pension Adminstration, Adminstration).

Reports provide filterable operational views, including:

- Nominations by Scheme
- Validation Summary
- Validation Tasks
- Pending Approvals
- Approved Nominations
- Beneficiary Register
- Principal Officer Activity

### Using Reports

1. Select a report type.
2. Apply filters such as date range, scheme, or status where available.
3. Review the results table.
4. Export to **Excel/CSV** or use **Print/PDF** through the browser print dialog.

## 9. Audit

The Audit screen provides a trail of comments and nomination-related activity recorded by the app. Use it to review who acted, when, and what was recorded.

> For durable record history, SharePoint list version history should also be enabled by administrators.

## 10. User Management (Adminstration)

Use User Management to maintain records in the `principalOfficers` list.

### Actions

- Create a user.
- Edit user details, roles, status, and scheme assignments.
- Enable/disable a user.

### User Management Notes

- A user can hold multiple workflow roles: Principal Officer, Pension Adminstration, Adminstration.
- Users can be assigned to multiple schemes.
- At least one active Adminstration account must remain.
- Disabled or unassigned users receive read-only Employee access.

## 11. Scheme Management (Adminstration)

Use Scheme Management to maintain records in the `schemes` list.

### Actions

- Create a scheme.
- Edit scheme name/details.
- Assign/change the Principal Officer.
- Enable/disable a scheme.

### Scheme Management Notes

- Scheme status affects workflow readiness. Nominations for schemes without an active assigned Principal Officer cannot be moved to Pending PO.
- Disabling a scheme should be done carefully because it affects operational assignment and validation.

## 12. Common Tasks

| Task | Where | Role |
| --- | --- | --- |
| Check backlog and validation issues | Dashboard / Tasks | Pension Adminstration, Adminstration |
| Correct nomination data | Tasks | Pension Adminstration, Adminstration |
| Clear validation and promote to PO | Tasks | Pension Adminstration, Adminstration |
| Endorse first stage | Pending PO | Assigned Principal Officer / authorized Admin |
| Approve second stage | Pending PA | Assigned Pension Adminstration / authorized Admin |
| Reject with reason | Pending PO / Pending PA | Authorized approver |
| Export operational report | Reports | Report-capable roles |
| Add/update user roles | User Management | Adminstration |
| Disable scheme or reassign PO | Scheme Management | Adminstration |

## 13. Troubleshooting

| Issue | What it Means | What to Do |
| --- | --- | --- |
| "Unable to verify your identity" | Host identity could not be resolved | Open through Power Apps host/Local Play URL and retry. |
| Read-only Employee access | No active role assignment matched your account | Ask an administrator to check your `principalOfficers` record. |
| Cannot move to Pending PO | Errors are not clear or scheme has no active PO | Resolve validation errors and confirm scheme assignment. |
| Cannot endorse/reject | Not assigned to the stage, wrong status, or insufficient role | Confirm queue, assignment, and nomination status. |
| Data looks stale | Data is refreshed on load/navigation | Navigate to another page and back, or use available refresh/retry controls. |
| Export/print issue | Browser blocked download/print dialog | Allow popups/downloads and retry. |