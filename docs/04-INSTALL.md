# Installing Kindred (laptop, phone, app stores)

Kindred is a progressive web app (PWA): one build that opens in its own window on a laptop and installs to a phone's home screen. Everything below uses the production build (`dist/`), served by `vite preview` on port **4173**. The Vite dev server on 5173 is for development only and never registers the service worker.

## 1. Windows laptop

### Desktop icon (already set up)
Double-click **Kindred** on the desktop. It opens the customer app in a phone-sized window. **Kindred Portfolio** opens the hub full screen. The Start menu has a **Kindred** folder with all five: Kindred, Kindred Portfolio, Kindred Clinician, Kindred Ops, Kindred Website.

What happens on click (`launcher/Kindred.vbs` → `launcher/Kindred.ps1`):
1. If nothing is listening on port 4173, it starts `vite preview` hidden.
2. If `dist/` is missing or older than anything in `src/`, `public/`, `index.html` or `vite.config.ts`, it first runs `vite build` (about 1–30 s) and shows a "Preparing Kindred…" notification. If the build fails, it opens the previous build and says so. If there is no previous build, it shows an error dialog.
3. It waits up to 60 s for http://localhost:4173, then opens Edge in app mode (`--app=…`).

Edge runs with its own profile (`%LOCALAPPDATA%\Kindred\EdgeApp`). The demo data (localStorage) there is separate from your normal browser, and it is shared by all five shortcuts, so the cross-app live sync works between them.

Logs: `launcher/launcher.log`, `launcher/build.log`, `launcher/preview.log`.

| Task | Command (run in the repo folder) |
|---|---|
| Recreate shortcuts | `powershell -ExecutionPolicy Bypass -File launcher\install-shortcuts.ps1` |
| Remove shortcuts and stop the server | `powershell -ExecutionPolicy Bypass -File launcher\uninstall-shortcuts.ps1` (add `-RemoveProfile` to also wipe the app profile's demo data) |
| Launch from a console | `launcher\Kindred.cmd hub` (or `customer`, `therapist`, `admin`, `site`) |
| Stop the preview server | `launcher\uninstall-shortcuts.ps1` stops it, or end the `node` process that listens on 4173 |

### Install as a real Edge/Chrome app (optional)
Open http://localhost:4173/app in Edge or Chrome, then click the install icon in the address bar, or open the menu and choose **Apps → Install Kindred**. Open `/therapist` or `/admin` to install **Kindred Clinician** or **Kindred Ops** as separate apps. Installed apps still need the preview server running; the desktop shortcuts start it for you, an installed PWA does not.

## 2. Phones

### (a) Same Wi-Fi as the laptop: quick look, limited install
1. Start the server (double-click a Kindred shortcut once).
2. Find the laptop's IP: `ipconfig` → "IPv4 Address" of the Wi-Fi adapter, for example `192.168.1.23`.
3. On the phone open `http://192.168.1.23:4173/app`. The first time, Windows may ask whether Node.js may accept connections on private networks. Allow it.

This works in the phone browser, but a real PWA install with a service worker and offline support needs **HTTPS** (only `localhost` is exempt). Over plain `http://<ip>`:
- **Android Chrome:** "Add to Home screen" creates a shortcut with the icon, but it opens as a browser tab, with no offline support.
- **iPhone Safari:** Share → **Add to Home Screen** works. The `apple-touch-icon` and the `apple-mobile-web-app-*` tags give it the Kindred icon and a full-screen launch, but no offline support.

### (b) Free HTTPS hosting: a link anyone can open and install
Build once: `node_modules\.bin\vite.cmd build` (or `npm.cmd run build`, which type-checks first).

- **Netlify Drop:** go to https://app.netlify.com/drop and drag the `dist` folder onto the page. You get an `https://…netlify.app` link in seconds. `public/_redirects` (`/* /index.html 200`) is copied into `dist/` so deep links such as `/app/sessions` work.
- **Vercel:** `vercel.json` in the repo root sets the build output to `dist`, the SPA rewrite, and cache headers (no cache for `sw.js`, immutable for `/assets/*`). Import the Git repo at vercel.com, or run `vercel deploy` with the Vercel CLI.

On the HTTPS link:
- **Android (Chrome/Edge):** an "Install app" prompt appears, or use menu → **Install app**. The app gets the maskable icon, a splash screen, offline support and long-press shortcuts (Find a therapist, Sessions, Messages, Get help now).
- **iPhone/iPad (Safari, iOS 16.4+ also in other browsers):** Share → **Add to Home Screen**. iOS has no install prompt API, so `src/pwa/InstallButton.tsx` shows these instructions instead of a button.

After hosting, change `og:image` in `index.html` to the absolute URL (`https://<your-site>/og.png`) so link previews in WhatsApp and LinkedIn show the card.

## 3. Native store packages (optional)

| Target | How | Needs |
|---|---|---|
| Android APK/AAB | https://www.pwabuilder.com → enter the hosted HTTPS URL → **Package for stores → Android**. This produces a Trusted Web Activity (TWA) wrapper with a signing key. Upload the `assetlinks.json` it gives you to `public/.well-known/` and redeploy, which removes the browser address bar. | No Android Studio. A Google Play developer account (one-time US$25) only if you publish to Play. You can sideload the APK without one. |
| Android with native plugins | Capacitor (`@capacitor/core`, `@capacitor/android`) wraps `dist/` in a native shell. | Android Studio and a JDK. |
| iOS IPA / TestFlight | Capacitor iOS, or PWABuilder's iOS package, built in Xcode. | A Mac with Xcode and an Apple Developer Program membership (US$99/yr; Indian accounts are charged ₹8,700/yr per [Apple Developer Forums](https://developer.apple.com/forums/thread/854941) posts in 2026; confirm at enrolment). TestFlight distribution needs the same membership. |

**Data is per device.** The mock backend stores everything in `localStorage`. The live sync between the customer, therapist and admin apps works only inside one browser profile (tabs, iframes and the launcher windows). A phone and the laptop each have their own separate demo data.

## 4. Switching the app icon

The four sets (Sage, Letters, Dusk, Block) are already rendered in `public/icons/<set>/`. Sources live in `public/icons/src/`. The active set is recorded in `public/icons/active.json` and copied to the fixed paths that `index.html` and the manifests use (`/favicon.*`, `/apple-touch-icon.png`, `/icons/icon-192.png`, `/icons/icon-512.png`, `/icons/maskable-512.png`).

One command to switch (example: Letters):
```
powershell -ExecutionPolicy Bypass -File scripts\make-icons.ps1 -Activate letters -NoRender
powershell -ExecutionPolicy Bypass -File launcher\install-shortcuts.ps1
```
Drop `-NoRender` to re-rasterise every set from the SVGs first (after editing them). Add `-Sheet` to refresh the contact sheet `_shots/pwa-icons.png`. `npm.cmd run icons -- -Activate letters` does the same as the first line.

Then:
- The next launch rebuilds automatically (the public folder changed).
- **Installed PWAs keep their old icon until they update or are reinstalled.** Chrome checks the manifest roughly once a day when the app is opened. Reinstalling is the reliable way.
- If you switch to Dusk, also change `theme_color` and `background_color` in the three `public/manifest*.webmanifest` files and the `theme-color` meta in `index.html` (for example to `#11132A`), so the splash screen and title bar match the icon.
- Re-run `install-shortcuts.ps1` so the desktop icons update. It writes the icon under a new file name per set to get past the Windows icon cache.
