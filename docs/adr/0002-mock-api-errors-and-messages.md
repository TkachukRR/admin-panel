# ADR 0002: Mock API errors as observable errors, one message timer

- Status: accepted
- Date: 2026-12-10

## Context

`StorageService` is an in-memory mock API that returns observables with `delay()`. For a taken username it used `throw` inside the method, so the error escaped the observable: it showed up only in the console, and the panel showed no message. Renaming a user onto a taken username was not checked at all.

Every message started its own 3 s `setTimeout`. When a new message came within 3 s of an older one, the older timer hid the new message early.

Both bugs were reproduced with a Playwright smoke test on the Angular 22 build before the fix.

## Decision

- The mock API returns `throwError(() => new Error(...))` for a missing user and for a taken username, on create and on rename, like a real HTTP client would.
- `UsersService` catches these errors and shows them as error messages that stay until the next message.
- Update 2026-12-22: `createUser`, `updateUser` and `deleteUser` return the request, so the form closes only on success. A taken username is a `UsernameTakenError`, which the form also marks on the username field. Closing the form hides its error message.
- `UsersService.notify()` keeps one timer; every new message cancels it and starts a new one.

## Consequences

- A duplicate username now gives a visible error instead of a console exception.
- Unit tests cover the error paths and the timer; the timer test fails if the old per-message timers come back.
- If the mock API is replaced by a real backend, the error handling stays the same.
