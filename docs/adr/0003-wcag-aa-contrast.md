# ADR 0003: Darker colors for WCAG AA contrast

- Status: accepted
- Date: 2026-12-10

## Context

Lighthouse accessibility was 0.87 and pa11y (WCAG 2.2 AA) failed. The colors from the original design were below the 4.5:1 contrast ratio for normal text:

| Element | Color | Contrast |
|---|---|---|
| White text on the primary button | `#2e8ff0` | 3.33:1 |
| Table headers and secondary text on white | `#a4a4b5` | 2.45:1 |
| White text on the success message | `#66bb6a` | 2.36:1 |
| White text on the error message | `#ef7da0` | 2.59:1 |
| White text on the Delete button | `#f44682` | 3.47:1 |

The page also had no `main` landmark, the close button of the form had no accessible name, and the users table could only be used with a mouse.

## Decision

The owner chose to darken the colors as little as possible, keeping their hue:

| Variable | Before | After | Contrast |
|---|---|---|---|
| `--bg-btn-primary` | `#2e8ff0` | `#1a73d1` | 4.75:1 |
| `--txt-secondary` | `#a4a4b5` | `#70707f` | 4.87:1 |
| `--bg-msg-success` | `#66bb6a` | `#3a833e` | 4.67:1 |
| `--bg-msg-error` | `#ef7da0` | `#e21c59` | 4.62:1 |
| `--bg-btn-secondary` | `#f44682` | `#e50e58` | 4.63:1 |

The router outlet is wrapped in `<main>`; table rows get `tabindex="0"` once the users are loaded, open with Enter or Space and show a focus outline. The close button gets `aria-label="Close the form"`.

Update 2026-12-22: the redesign puts secondary text on the page background (`#eef0f8`), where `#70707f` had too little contrast; it is now `#676776`.

## Consequences

- Lighthouse accessibility 0.87 → 1.00, SEO 0.90 → 1.00 (meta description), performance unchanged (0.94–0.96).
- pa11y passes with 0 errors on the users page and on the open edit form; `quality.yml` runs both audits on every PR.
- The palette is a little darker than the original design.
