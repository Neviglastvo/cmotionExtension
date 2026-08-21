# Manual test checklist

Run these checks in the current stable Chrome on Windows 11 with Windows
animations disabled. Record the Chrome version and results before publishing.

## Setup

For a quick development check, run `bun run dev:test`. It starts the test page
on a free local port, launches Chrome with the development extension, and opens
the page automatically.

For a production-build check:

1. Run `bun install`, `bun run compile`, `bun run test`, `bun run build`, and
   `bun run zip`.
2. Run `bun run manual:serve` and leave it running.
3. Open `chrome://extensions`, enable Developer mode, choose **Load unpacked**,
   and select `.output/chrome-mv3`.
4. Pin Force Motion and open `http://localhost:4173`.
5. Keep DevTools closed except during the explicit DevTools test.

The page captures values in the earliest inline script, reports current values,
and embeds `http://127.0.0.1:4173/child` as a cross-origin child-frame check.
It also includes a blue-dot hover lane whose movement is defined only inside a
`prefers-reduced-motion: no-preference` media query.

## Required cases

- [ ] Fresh install defaults OFF and does not show the debugger warning bar.
- [ ] OFF: top and child report the native Windows setting (`reduce = true`,
      `no-preference = false`).
- [ ] OFF: hovering or focusing the blue-dot lane does not move the dot.
- [ ] Turn ON: already-open top and child update to `reduce = false`,
      `no-preference = true` without a reload.
- [ ] ON: hovering or focusing the blue-dot lane moves the dot smoothly from
      left to right.
- [ ] The Chrome warning bar appears. Record its exact wording and controls.
- [ ] Reload and navigate between two HTTP(S) pages while ON; current values stay
      overridden. Compare the page's earliest-inline values to current values to
      detect an initial-navigation race.
- [ ] Create a new HTTP(S) tab while ON; verify both values after load.
- [ ] Open several tabs while ON; every ordinary web tab is overridden.
- [ ] Close an attached tab; the extension service worker logs no unhandled
      error and other tabs remain overridden.
- [ ] Visit `chrome://settings` and another `chrome://` page; Chrome remains
      usable and the service worker may log only an expected attach rejection.
- [ ] Turn OFF: every attached tab immediately returns to native values and the
      warning bar disappears or becomes dismissible according to current Chrome
      behavior.
- [ ] Turn ON, fully quit Chrome, restart it, and revisit/reload the test page;
      the synced ON state is restored and the override is reapplied.
- [ ] In `chrome://extensions`, inspect the service worker, then use its **stop**
      control if offered. Wake it by opening the popup or navigating. Verify the
      ON state and override recover.
- [ ] With Force Motion OFF, open DevTools on the test tab, then turn Force Motion
      ON. It must leave DevTools attached and fail safely for that tab.
- [ ] With Force Motion ON, open DevTools. Chrome should fire debugger detach;
      the page should return to the native setting, and Force Motion must not
      fight DevTools by immediately reattaching.
- [ ] After closing DevTools, reload/navigate or toggle OFF then ON; Force Motion
      should attach again.
- [ ] Dismiss/cancel the Chrome debugger warning. The override should stop on
      detached tabs and the extension must not immediately reattach until a new
      navigation or explicit OFF/ON cycle.
- [ ] If two signed-in Chrome profiles/devices are available, change the toggle
      on one and confirm `storage.sync` propagates it to the other. Extension
      installation sync is a separate Chrome setting.

## Timing interpretation

`tabs.onUpdated` with `status === "loading"` is an observer notification, not a
navigation-blocking hook. It is not guaranteed to beat the first page script on
a newly created or previously restricted tab. `tabs.onCreated` provides an
earlier best-effort attach, and an already-attached debugger persists across
ordinary navigations, but no extension API found provides an atomic pre-script
media override. Judge the earliest-inline result separately from the eventual
current result and disclose this limitation if it reproduces.
