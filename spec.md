# Kerala HPL Salary Calculator

## Current State
- Frontend-only React app with HPL salary calculator
- DA % is saved to localStorage (browser-only, not shared across devices/users)
- Backend is a minimal stub (only `ping()`)
- No authentication or admin controls

## Requested Changes (Diff)

### Add
- Backend: `getConfig()` and `setConfig()` functions to persist calculator configuration (DA %)
- Backend: Admin-only authorization so only the canister owner/admin can update config
- Frontend: Admin panel page (route `/admin`) with login via Internet Identity
- Frontend: Admin panel shows editable DA % field with save button, persisted to backend
- Frontend: Main calculator reads DA % from backend on load (falls back to 35 if not set)
- Frontend: Nav link to Admin panel in the header

### Modify
- DA % field in main calculator: load value from backend instead of localStorage
- Header: add small "Admin" link

### Remove
- localStorage-based DA % persistence (replaced by backend)

## Implementation Plan
1. Backend: Add `CalcConfig` record type with `daPercent: Float`
2. Backend: Stable variable `config` storing `CalcConfig`, defaulting to `{ daPercent = 35.0 }`
3. Backend: `getConfig()` public query returning current config
4. Backend: `setConfig(config: CalcConfig)` update function restricted to canister owner (caller == admin)
5. Backend: Authorization component to manage admin identity via Internet Identity
6. Frontend: Wire `getConfig()` on app startup to pre-fill DA %
7. Frontend: Admin page with Internet Identity login button, DA % edit form, save button calling `setConfig()`
8. Frontend: Route `/admin` in App.tsx using React Router or simple state-based routing
9. Frontend: Header "Admin" link visible always, admin panel shows login state
