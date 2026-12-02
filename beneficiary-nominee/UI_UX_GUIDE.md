# UI/UX Guide

This guide describes the interface style currently used in the Beneficiary Nominee app and gives a reusable blueprint for creating other screens with a similar feel. It is based on the implementation, not a separate or official brand specification.

## The feel

The app should feel like a **calm, dependable operations workspace**:

- **Trustworthy, not flashy.** Use a restrained green accent, quiet neutral backgrounds, fine borders, and little to no shadow.
- **Clear and businesslike.** Use direct page titles, short explanations, visible record states, and plain action labels.
- **Data-dense but orderly.** Tables and metrics make operational information easy to scan without turning the screen into a wall of controls.
- **Action-oriented.** Make the next useful step obvious, but keep destructive or high-impact actions visually distinct.
- **Familiar across screens.** Reuse the same navigation, panels, tables, badges, buttons, empty states, and feedback patterns.

In short: **clean, grounded, reassuring, and practical**. Avoid loud gradients, excessive decoration, oversized cards, heavy shadows, and unnecessary animation.

## Visual foundations

### Colour

Use green for the primary action and active navigation. Keep most of the interface neutral; reserve stronger colours for status and feedback.

| Purpose | Current value | Guidance |
| --- | --- | --- |
| Primary green | `#43a047` | Brand accent for selected states and progress |
| Primary action green | `#2e7d32` | High-contrast primary buttons and keyboard focus |
| Soft green | `#e8f5e9` | Subtle active/positive surfaces |
| App background | `#f5f6f7` | Soft neutral canvas behind white panels |
| Surface | `#ffffff` | Main panels, tables, menus, and dialogs |
| Border | `#d9dde1` | Light separation rather than heavy outlines |
| Main text | `#202428` | Headings, key values, and primary content |
| Muted text | `#555d65` | Supporting descriptions and metadata |
| Error | `#b91c1c` | Errors and destructive states |
| Warning | `#b45309` | Caution and attention states |
| Informational | `#1d4ed8` | Neutral informational feedback |

Status colours should always be paired with readable text or an icon; do not make colour the only way to understand a state.

### Typography

- Use **Inter** when available, followed by the system sans-serif stack.
- Use a clear size hierarchy: page title around 22–26 px, panel title around 15–16 px, body and controls around 12–14 px, and compact labels/metadata around 10–12 px.
- Use medium or semibold weights for headings, table headers, key values, and buttons. Keep paragraphs regular-weight and comfortably spaced.
- Use muted colour and smaller type for secondary information, not for important instructions or error messages.

### Shape and elevation

- Use small-to-medium rounded corners: roughly 8–12 px for controls and 12–14 px for panels.
- Prefer a fine border and a white surface over a shadow. The current design uses little or no elevation.
- Reserve pill shapes for badges and compact chips.
- Keep icons small and purposeful; pair icon-only controls with an accessible name or tooltip.

## Page structure

### App shell

- Use a persistent left navigation rail on wider screens, with grouped destinations, a clear active item, and optional count badges for queues.
- Let users collapse the desktop sidebar to an icon rail and remember that preference.
- Keep the working area on a light neutral background with consistent padding and vertical spacing.
- On narrow screens, replace the fixed rail with a horizontal, scrollable navigation area and reduce content padding.

### Screen hierarchy

Build most pages in this order:

1. **Page header:** a clear title, one short sentence describing the work, and one or two relevant actions.
2. **At-a-glance information:** only the metrics or queue counts that help the user decide what to do next.
3. **Main work panel:** a named panel containing its search/filter toolbar and primary content.
4. **Supporting detail:** drawers, modals, or secondary panels for deeper review and editing.

Use progressive disclosure: keep the main view focused on finding and acting on records; reveal detailed fields and history when a record is opened.

### Panels and metrics

- Use white panels with a subtle border, rounded corners, and consistent internal padding.
- Give each panel a short title and, when needed, a one-line subtitle explaining scope or rules.
- Use metric cards sparingly. A number should answer a real operational question and have a concise label.
- Avoid decorative charts or metrics that do not help the user make a decision.

## Tables and record lists

- Put a clear panel heading above the table; place search, filters, and result counts in a compact toolbar.
- Keep column labels concise, left-aligned, and visually quieter than the row content.
- Give important identifiers or names stronger text; put secondary details below in muted text.
- Use thin row dividers and a light hover surface. Make clickable rows and row-level actions apparent.
- Keep tables horizontally scrollable on small screens rather than crushing every column.
- Use **eight records per page** and show a result range and total, such as “Showing 1–8 of 23 tasks.” Reset to the first page when search or filters change.
- Provide a useful empty state with a short explanation and, where appropriate, a clear-filters action.

## Status, actions, and feedback

### Status badges

Use compact, rounded badges with a soft background, readable text, and consistent meaning:

- Green: complete, approved, or clear.
- Amber: pending, caution, or needs attention.
- Red: rejected, blocked, or error.
- Blue: informational or in progress.
- Slate: neutral, inactive, or unknown.

Use the same mapping everywhere in the product. Label statuses in words; do not rely on badge colour alone.

### Buttons

- **Primary:** one clear main action for the page or workflow step.
- **Secondary:** supporting actions such as export, cancel, or view details.
- **Danger:** destructive or irreversible actions, separated from routine actions.
- Include a concise verb (“Save changes”, “Review”, “Export”) and show disabled/busy states when an action cannot currently be taken.
- Avoid presenting several equally prominent primary buttons together.

### Loading, errors, and success

- Show a calm loading or refreshing message close to the data it affects.
- Explain errors in plain language and provide a recovery action when possible (for example, retry).
- Confirm successful or failed operations with a toast or inline message; do not silently fail.
- Preserve user context after a recoverable error so they do not have to repeat their work.

## Forms and detail views

- Group related fields and use explicit labels; placeholders are hints, not substitutes for labels.
- Put validation feedback beside the relevant field and explain how to correct it.
- Use a side drawer for record review when the user should keep the list context; use a modal for focused tasks that need temporary attention.
- Make save/cancel actions easy to locate and distinguish.
- For workflow actions, state the consequence and any prerequisite before asking the user to confirm.

## Responsive behaviour

- Desktop: use the sidebar and multi-column metric/dashboard layouts.
- Tablet: reduce columns and allow dashboard panels to stack.
- Mobile: stack filters and fields, make actions comfortably tappable, and keep navigation usable without consuming excessive vertical space.
- Let wide tables scroll horizontally inside their own container.
- Test the narrowest supported widths for clipped headings, inaccessible actions, and accidental page-level horizontal scrolling.

## Accessibility and interaction

- Use semantic headings, buttons, navigation, form controls, and table markup.
- Ensure all actions work with a keyboard and provide a visible `:focus-visible` outline.
- Give icon-only buttons accessible names; use labels for search and filter controls.
- Announce loading and error feedback with appropriate status/alert semantics.
- Keep text and controls high-contrast and do not communicate state through colour alone.
- Honour `prefers-reduced-motion`; keep transitions short and subtle.

## Reusable design tokens

The current theme is centralised in `src/styles/ui.css`. A similar product can start with these tokens and adjust them for its own brand:

```css
:root {
  --color-primary: #43a047;
  --color-primary-strong: #2e7d32;
  --color-primary-soft: #e8f5e9;
  --color-background: #f5f6f7;
  --color-surface: #ffffff;
  --color-border: #d9dde1;
  --color-text: #202428;
  --color-muted: #555d65;
  --color-danger: #b91c1c;
  --color-warning: #b45309;
  --color-info: #1d4ed8;
  --radius-control: 8px;
  --radius-panel: 12px;
}
```

Keep tokens as the source of truth. If the brand palette changes, update the tokens and semantic status mappings rather than adding one-off colours across individual screens.

## A short brief for reusing this style

> Design a calm, dependable operations dashboard. Use a restrained green accent against a soft neutral background, white bordered panels, compact readable typography, subtle rounded corners, and minimal shadows. Organise the page around a clear heading, useful metrics, and a searchable/filterable data table. Use concise status badges, explicit primary and secondary actions, helpful loading/empty/error states, and responsive layouts. Keep decoration and animation minimal; prioritise scanability, accessibility, and a clear next action.

## Source implementation

- [Design tokens, layout, and component styles](./src/styles/ui.css)
- [Global typography, focus, and reduced-motion defaults](./src/index.css)
- [Application shell and responsive navigation](./src/components/Layout.tsx)
- [Shared eight-row pagination](./src/lib/pagination.ts) and [pagination controls](./src/components/Pagination.tsx)
- [Task queue table and filters](./src/pages/Tasks.tsx)
- [Dashboard metrics and recent records](./src/pages/Dashboard.tsx)
