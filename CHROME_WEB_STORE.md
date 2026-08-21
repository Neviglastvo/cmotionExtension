# Chrome Web Store submission

This file is submission copy and a release checklist. Re-check the live
Developer Dashboard before each submission because dashboard fields and policy
interpretation can change.

## Listing copy

Name: `Force Motion`

Short description:

> Make websites see prefers-reduced-motion: no-preference without changing Windows animation settings.

Single-purpose statement:

> Override the prefers-reduced-motion media feature to no-preference in ordinary web tabs while the user-controlled global toggle is on.

Detailed description:

> Force Motion lets Windows remain animation-free while websites in Chrome behave as if `prefers-reduced-motion` is set to `no-preference`.
>
> Turn one global toggle on or off. The setting is saved in Chrome synchronized storage and can follow your signed-in Chrome profile when extension sync is available.
>
> Chrome does not provide a narrower extension API for overriding this media feature in both CSS and JavaScript `matchMedia()`. Force Motion therefore uses Chrome's debugger API and the DevTools Protocol media-emulation command. Chrome shows a persistent debugging warning bar while the override is active. Opening DevTools or dismissing that bar stops the override for affected tabs.
>
> Force Motion does not collect or transmit data. It has no analytics, ads, backend, or accounts.

Suggested category: `Developer Tools`

Suggested visibility: `Unlisted`. Unlisted items still receive the same policy
review as public items.

## Permission justifications

`debugger`:

> Required to attach to web-tab targets and send only `Emulation.setEmulatedMedia` plus `Target.setAutoAttach`, so CSS media queries and JavaScript matchMedia() both see prefers-reduced-motion: no-preference, including out-of-process child frames. Chrome has no narrower extension API that provides this behavior. Force Motion does not inspect page content, requests, cookies, credentials, or browsing URLs.

`storage`:

> Stores one boolean global toggle in chrome.storage.sync so the user's choice survives restarts and can sync through their Chrome profile. No developer or third-party server receives it.

Remote code: select `No, I am not using remote code.` If the Dashboard still
requires a justification, enter:

> Force Motion does not use remote code. All executable JavaScript and CSS is bundled in the uploaded extension package. It does not download or execute remote scripts, modules, WebAssembly, or strings as code, and it does not use eval() or new Function().

## Privacy answers

- Data collection checkboxes: select none.
- Selling data: no.
- Using data outside the single purpose: no.
- Using data for credit or lending: no.
- Remote code: no.
- Limited-use certification: certify all applicable statements.

The implementation does not handle personal or sensitive user data. Google's
User Data FAQ says such products have no special User Data Policy obligations,
but also tells them to state this in a privacy policy, and the Dashboard guide
says to add a privacy-policy link. Treat a URL as required for this submission:
host `PRIVACY.md` at a stable public HTTPS URL and provide that URL.

Repository privacy-policy URL:

`https://github.com/Neviglastvo/cmotionExtension/blob/main/PRIVACY.md`

## Required listing assets

Current public Chrome documentation requires:

- the packaged 128x128 PNG icon, with square artwork about 96x96 and 16px of
  transparent padding (the packaged icon meets this geometry);
- at least one screenshot, preferably 1280x800 (640x400 is also documented),
  with square corners and no padding, up to five screenshots;
- one 440x280 PNG or JPEG small promotional tile;
- an optional 1400x560 marquee tile.

The public listing guide ambiguously lists a YouTube promo video among required
assets, while the dedicated image guide says only the icon, small promo tile,
and screenshot are mandatory. Treat the live Dashboard validation as
authoritative. Ready-to-upload listing artwork is committed under
`store-assets/`:

- `icon-128.png` for the store icon field;
- `screenshot-1-on-1280x800.png` and
  `screenshot-2-off-1280x800.png` for screenshots;
- `small-promo-440x280.png` for the small promotional tile.

The screenshots accurately illustrate the popup states and required
`matchMedia()` results. Complete the manual Chrome checks before uploading them.

## Review risk

Risk is high relative to the extension's size. The `debugger` permission shows
install warnings for debugger-backend access and reading/changing data on all
websites. While active, Chrome shows a persistent warning bar stating that Force
Motion started debugging the browser. Dismissing it terminates sessions. Opening
DevTools also detaches the session for that tab. The permission cannot be made
optional, and Chrome policy warns that debugger is not a general substitute for
narrower extension APIs. The justification is technically strong here because
CDP media emulation is the only API found that changes `matchMedia()`, but Store
approval is not guaranteed.

## Upload artifact

Upload exactly:

`.output/force-motion-<version>-chrome.zip`

It contains `manifest.json` at the ZIP root. Do not upload the `.output/chrome-mv3`
folder itself, a source archive, or a GitHub-generated source ZIP.

For ordinary branch pushes and pull requests, download the
`force-motion-chrome-store-package` artifact from the completed GitHub Actions run.
For version tags, download the attached `force-motion-<version>-chrome.zip` from
the GitHub Release.
