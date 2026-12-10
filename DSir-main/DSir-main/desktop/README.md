# DSir Companion (desktop overlay)

A frameless, transparent, always-on-top window that loads the web app's
`/companion` route. It is intentionally tiny: one window, one tray icon and
one global shortcut — no bundled framework beyond Electron itself.

```bash
# 1. run the web app
cd ../frontend && npm run dev            # http://localhost:3000

# 2. install and launch the overlay
cd ../desktop && npm install && npm start
```

Point it at a deployed instance with `DSIR_COMPANION_URL`:

```bash
DSIR_COMPANION_URL="https://your-dsir.example/companion" npm start
```

- `Alt+K` shows or hides the companion.
- The tray icon toggles it too, and its menu opens the dashboard or quits.
- The window is `alwaysOnTop`, `skipTaskbar` and follows the user across
  workspaces; drag it by the header strip inside the panel.
- The overlay reuses the signed-in session because it loads the same origin;
  no token is stored in the Electron process.

The same route works in a browser and on mobile — the desktop shell is only a
presentation layer, so a future Tauri build can replace `main.js` without
touching the UI.
