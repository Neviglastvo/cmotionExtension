# Force Motion

Force Motion is a tiny Chrome extension for people who keep Windows animations
disabled but want websites to behave as if:

```css
@media (prefers-reduced-motion: no-preference) {
  /* animations enabled */
}
```

One global toggle applies the override to ordinary web tabs. The preference is
stored in `chrome.storage.sync`, so Chrome can sync it through the signed-in
profile where extension sync is supported.

## Important Chrome limitation

Chrome has no narrow extension API that overrides this media feature for both
CSS and JavaScript `matchMedia()`. Force Motion uses the `debugger` permission to
send the Chrome DevTools Protocol command `Emulation.setEmulatedMedia`.

That has visible consequences:

- Chrome shows a persistent warning bar while Force Motion is attached.
- Dismissing the warning detaches the debugger and stops the override.
- Opening DevTools detaches Force Motion from that tab.
- A different debugger already attached to a tab prevents Force Motion from
  attaching; Force Motion never detaches a session it did not create.
- Restricted pages such as `chrome://` cannot be overridden.

The extension defaults to OFF so this warning appears only after the user turns
the feature on.

## Development

Requirements: [Bun](https://bun.sh/) and Chrome 125 or newer.

```bash
bun install
bun run compile
bun run test
bun run build
bun run zip
```

Or run all validation gates with:

```bash
bun run check
```

Generated files are ignored under `.output/` and `.wxt/`. The Chrome Web Store
artifact is `.output/force-motion-<version>-chrome.zip`.

Every push to any branch and every pull request runs the full compile, test,
build, and ZIP pipeline. The workflow retains the ready-to-upload Chrome ZIP as
a GitHub Actions artifact named `force-motion-chrome-store-package` for 30 days. A version tag matching `package.json`
(for example, `v1.0.0`) additionally creates a GitHub Release containing that
same store ZIP.

For normal popup UI work, run:

```bash
bun run dev
```

This opens an always-visible browser page with React Fast Refresh. The toggle
uses local preview storage, so UI work does not require extension APIs and the
page stays open while files change.

For the real extension in a dedicated Chrome profile, run:

```bash
bun run dev:extension
```

WXT opens Chrome with the unpacked development extension installed and reloads
it as source files change. The reusable profile lives under `.wxt/chrome-data`.
Use `Alt+R` if Chrome needs an explicit extension reload.

For the complete functional test setup, run one command:

```bash
bun run dev:test
```

This starts the media-query test page, launches the real extension in Chrome,
and opens the test page automatically. Hover the blue-dot lane for an immediate
visual check: it moves only while the page sees `no-preference`. The test server
also reloads when its source changes. Stop either development mode with
`Ctrl+C`.

## Manual verification

Do not open DevTools to check the media query: doing so intentionally detaches
Force Motion. Prefer the combined command above, or start only the included
page with:

```bash
bun run manual:serve
```

Then follow [MANUAL_TESTING.md](MANUAL_TESTING.md). The required ON result in
both the top page and cross-origin child frame is:

```text
reduce.matches = false
no-preference.matches = true
```

OFF must restore the native Windows/Chrome values.

## Privacy and publication

Force Motion has no analytics, telemetry, network service, accounts, or remote
code. It stores only the toggle value and does not inspect pages or URLs. See
[PRIVACY.md](PRIVACY.md) and [CHROME_WEB_STORE.md](CHROME_WEB_STORE.md) for the
privacy disclosures, exact listing copy, permission justifications, required
assets, review risks, and upload artifact.

After publication, use this Chrome Web Store privacy-policy URL:

`https://github.com/Neviglastvo/cmotionExtension/blob/main/PRIVACY.md`

## How it works

- WXT + React + TypeScript + Bun, Manifest V3.
- WXT's `browser` export is a thin runtime selection of the native `browser` or
  `chrome` global, so its promise-based debugger calls are the native Chrome API
  on supported Chrome versions.
- The service worker attaches to tab targets, applies media emulation, and uses
  Chrome 125 flat debugger sessions recursively for out-of-process iframes.
- Ownership is recorded only after this extension's `attach()` succeeds. OFF
  resets and detaches only those owned sessions.
- Chrome 118+ keeps the MV3 service worker alive while an active debugger session
  exists. State itself remains in synchronized storage and is reconciled on
  worker startup/wake.

## License

[MIT](LICENSE)
