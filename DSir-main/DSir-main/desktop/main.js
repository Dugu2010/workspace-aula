// DSir Companion — a small always-on-top overlay around the web app's
// /companion route. It is deliberately minimal: no extra runtime libraries,
// one frameless window and one tray icon. Point DSIR_COMPANION_URL at the
// deployed app (or leave it on the local dev server).

const { app, BrowserWindow, Tray, Menu, globalShortcut, nativeImage, screen } = require("electron");

const COMPANION_URL = process.env.DSIR_COMPANION_URL || "http://localhost:3000/companion";

let window = null;
let tray = null;

// 16×16 coral circle, embedded so the shell needs no image assets.
const TRAY_ICON = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAMklEQVR42mNgoAV4lOb/HxsmWyNRBhGrGachFBlAqmYMQ0YNoIIBA58OqJKUqZKZyAEAksOoKMHyYekAAAAASUVORK5CYII=";

function createWindow() {
  const { workArea } = screen.getPrimaryDisplay();
  window = new BrowserWindow({
    width: 380,
    height: 580,
    x: workArea.x + workArea.width - 404,
    y: workArea.y + workArea.height - 604,
    frame: false,
    transparent: true,
    resizable: false,
    movable: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: false,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    webPreferences: {
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });

  window.setAlwaysOnTop(true, "floating");
  window.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  window.loadURL(COMPANION_URL);

  // Keep the overlay above other windows without stealing focus on launch.
  window.on("blur", () => window?.setAlwaysOnTop(true, "floating"));
}

function toggleWindow() {
  if (!window) return createWindow();
  if (window.isVisible()) window.hide();
  else {
    window.showInactive();
    window.setAlwaysOnTop(true, "floating");
  }
}

app.whenReady().then(() => {
  const icon = nativeImage.createFromDataURL(TRAY_ICON);
  tray = new Tray(icon.resize({ width: 16, height: 16 }));
  tray.setToolTip("DSir Companion · Alt+K");
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: "Show / hide companion", click: toggleWindow },
      { label: "Open DSir", click: () => require("electron").shell.openExternal(COMPANION_URL.replace("/companion", "/dashboard")) },
      { type: "separator" },
      { label: "Quit", click: () => app.quit() },
    ])
  );
  tray.on("click", toggleWindow);

  globalShortcut.register("Alt+K", toggleWindow);
  createWindow();
});

app.on("window-all-closed", () => {
  // The tray keeps the companion alive; quitting is explicit.
});

app.on("will-quit", () => globalShortcut.unregisterAll());
