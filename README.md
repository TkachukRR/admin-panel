# Admin Panel: User Management

![Admin panel preview](docs/preview.png)

A small Angular 22 admin panel for managing users: a users table with skeleton loading and role badges, and a side form to create, edit and delete users. State is kept in Angular **signals** with zoneless change detection; the backend is mocked by an in-memory service with artificial network delays.

**Live demo:** https://tkachukrr.github.io/admin-panel/

## Features

- **Responsive.** On a phone the table turns into cards and the form covers the screen; on a tablet the form is a drawer over the table.
- **Users table** with Username, First name, Last name, Email and Type columns. Click a row, or focus it with Tab and press Enter or Space, to open the user in the edit form.
- **Search, filter and sorting.** Search over name, username and email, a filter by type, and column headers that sort ascending, descending and back to the original order. All of it is one `computed` signal over the list.
- **Pages.** 10, 25 or 50 rows per page over 48 demo users. A new search, filter, sorting or page size opens the first page (`linkedSignal`).
- **Skeleton loading.** 10 placeholder rows are shown until the list arrives (the mock API answers after 2 s). If there are no users, the table says so.
- **Create / edit / delete** in one reactive form (`FormBuilder`), with the title switching between "Create new user" and the selected user's name. The form closes only after the mock API confirms the change; on an error it stays open with everything that was typed. Delete asks for confirmation.
- **Validation:**
  - username: required, at least 8 characters, Latin letters and digits only;
  - first and last name: required, Latin or Cyrillic letters only (including Ukrainian і, ї, є, ґ);
  - email: required, valid email;
  - user type: Administrator or Driver;
  - password: required, at least one uppercase letter, one lowercase letter, one digit and one special character (`@#$!%*?&`), only Latin letters, digits and these characters; the hint names only the rules that are not met yet;
  - passwords are hidden by default, with a "Show passwords" toggle;
  - repeat password: required and must match the password (form-level `passwordsMatchValidator`; Save and Create stay disabled until it matches).
- **Notifications.** Success messages hide after 3 s; error messages stay until the next message or until the form is closed. Both are announced to screen readers.
- **Animations** are CSS only and turn off with `prefers-reduced-motion`.
- **Errors.** Mock API errors are shown as error messages; a taken username is also marked on its field.
- **Signals-based state** in `UsersService`: components get read-only signals and call its methods; RxJS `switchMap` loads the selected user.
- **Mock API** (`StorageService`): in-memory CRUD that returns RxJS observables with `delay()` to imitate HTTP latency.

## Problems and solutions

The app was written in 2023 for Angular 16. In December 2026 it was updated to Angular 22 one major version at a time, and these problems came up on the way:

| Problem | Solution |
|---|---|
| `npm install` needed `--legacy-peer-deps` (zone.js ^0.14 outside Angular 16's range); Karma; no linter; 4 high npm audit findings in runtime packages. | Angular 22 with the application builder, Vitest and an ESLint flat config; plain `npm ci`, npm audit 0. |
| On Angular 22 the initial bundle grew from 335 kB to 388 kB (87 → 101 kB transferred). | Standalone components, zoneless change detection and a lazy route; zone.js and the unused animations package removed: 242 kB raw, 68 kB transferred ([ADR 0001](docs/adr/0001-standalone-zoneless.md)). |
| Deleting a user after editing the username threw `User ... not found` in the console and deleted nothing. | Delete uses the selected username, not the edited form value. |
| Creating a user with a taken username (or renaming to one) threw in the console, with no message; renaming onto a taken name was silently allowed. | The mock API returns observable errors and the panel shows them as error messages ([ADR 0002](docs/adr/0002-mock-api-errors-and-messages.md)). |
| Messages hid too early: the 3 s timer of an older message cleared a newer one. | One timer, restarted by every message. |
| Ukrainian first and last names were rejected (the pattern had no і, ї, є, ґ). | The pattern accepts them; a unit test covers it. |
| The password hint listed every rule even when most were met, and did not say which characters are allowed. | The form lists only the rules that are not met yet. |
| Lighthouse accessibility 0.87: white on the blue button 3.33:1, grey table headers 2.45:1, white on the success message 2.36:1 and on the Delete button 3.47:1; no `main` landmark, an unnamed close button; the users table worked only with a mouse. | Darker colors that reach 4.5:1, a `main` landmark, a named close button, rows that take focus and open with Enter or Space. Accessibility 1.00, SEO 0.90 → 1.00, pa11y WCAG 2.2 AA passes ([ADR 0003](docs/adr/0003-wcag-aa-contrast.md)). |
| The form closed before the mock API answered. Renaming to a taken username lost the edit, and closing the form also cleared the error message. | `UsersService` returns the request as an observable; the form closes on success and keeps the data on an error. |
| After the last user was deleted, the table showed loading skeletons forever: an empty list was treated as "still loading". | A separate `loaded` signal and an empty state. |
| No layout for small screens: at 390 px the table was cut off and the form opened outside the screen, so a tap on a row seemed to do nothing. | Cards and a full-screen form on phones, a drawer on tablets. Focus moves into the form and back to the row; Escape closes it. |
| All 12 demo users were "Matthew Perry", the page had no title, a third of the screen stayed empty, and errors read like `Error: only a-zA-Z0-9 minlength 8`. | Different fictional users, a title with totals, a full-width table, role badges, and one plain sentence per field error, linked to its field with `aria-describedby`. |
| 10 tests, coverage only for the files the tests imported. | Vitest, 51 tests, coverage over every file in `src/app` (97% statements) with a 90% gate in CI. |

## Tech stack

| Library | Version |
|---|---|
| [Angular](https://angular.dev) (standalone components, signals, zoneless, Router, Reactive Forms) | 22.3 |
| [TypeScript](https://www.typescriptlang.org) | 6.0 |
| [RxJS](https://rxjs.dev) | 7.8 |
| SCSS | |
| [Vitest](https://vitest.dev) through `ng test` (jsdom) | 5.1 |
| ESLint 10 (`angular-eslint` 22, flat config) + Prettier 3 | |
| Lighthouse CI + pa11y-ci (WCAG 2.2 AA) | |

## Getting started

Node version: see `.nvmrc` (24).

```bash
npm ci
npm start                        # ng serve, then open http://localhost:4200/
npm run build                    # production build into dist/admin-panel/browser
npm test -- --watch=false        # unit tests (Vitest)
npm test -- --watch=false --coverage
npm run lint                     # ESLint
npm run format:check             # Prettier
npm run audit:lighthouse         # Lighthouse CI on the production build
npm run audit:a11y               # pa11y; serve the build on :8080 first
```

## Quality checks in CI

- **Checks** (`ci.yml`): gitleaks, Conventional Commits, ESLint, Prettier, Vitest with the coverage gate (90% statements, functions and lines, 85% branches), production build.
- **Quality audits** (`quality.yml`): Lighthouse (3 runs; accessibility and best practices at least 0.9) and pa11y (WCAG 2.2 AA with axe and HTML_CodeSniffer) on the production build.
- Dependabot, monthly and grouped. Kilo and Copilot can audit a PR read-only: `scripts/agents/agent-audit.sh <kilo|copilot> <pr|master>` ([AGENTS.md](AGENTS.md)).

## Project structure

```
src/app/
├── main-page/            # page layout: "Create User" button, list, form panel, messages
├── user-list/            # users table: search, filter, sorting, skeleton rows
├── pagination/           # page numbers and page size
├── edit-create-form/     # create / edit / delete form with validation
├── validators/           # passwordsMatchValidator (+ unit tests)
├── app.config.ts         # zoneless change detection, router
├── app.routes.ts         # /users (lazy), '' redirects to /users
├── services/
│   ├── users.service.ts    # users, the selected user and CRUD actions as signals
│   ├── message.service.ts  # the message at the bottom of the page
│   ├── user.mapper.ts      # API fields <-> User model
│   ├── storage.service.ts  # in-memory mock API with delays
│   └── demo-users.ts       # fictional demo users
├── interfaces/           # User, UserResponse, Message
└── enums/                # MessageType, UserType
```

## Architecture decisions

- [0001 Standalone components and zoneless change detection](docs/adr/0001-standalone-zoneless.md)
- [0002 Mock API errors as observable errors, one message timer](docs/adr/0002-mock-api-errors-and-messages.md)
- [0003 Darker colors for WCAG AA contrast](docs/adr/0003-wcag-aa-contrast.md)

## License

[MIT](LICENSE)
