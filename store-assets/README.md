# Chrome Web Store assets

Upload these files on the Store listing tab:

- `icon-128.png` — store icon;
- `screenshot-1-on-1280x800.png` — primary ON screenshot;
- `screenshot-2-off-1280x800.png` — OFF/native-preference screenshot;
- `small-promo-440x280.png` — small promotional tile.

The screenshots represent the intended Windows configuration where native
`prefers-reduced-motion: reduce` is true. Before submission, manually confirm
the ON and OFF results in `MANUAL_TESTING.md` on the same Chrome installation.

## Privacy practices copy

Single purpose:

> Override the prefers-reduced-motion media feature to no-preference in ordinary web tabs while the user-controlled global toggle is on.

`debugger` justification:

> Required to attach to web-tab targets and send only Emulation.setEmulatedMedia plus Target.setAutoAttach, so CSS media queries and JavaScript matchMedia() both see prefers-reduced-motion: no-preference, including out-of-process child frames. Chrome has no narrower extension API that provides this behavior. Force Motion does not inspect page content, requests, cookies, credentials, or browsing URLs.

Remote code justification:

> Force Motion does not use remote code. All executable JavaScript and CSS is bundled in the uploaded extension package. It does not download or execute remote scripts, modules, WebAssembly, or strings as code, and it does not use eval() or new Function().

`storage` justification:

> Stores one boolean global toggle in chrome.storage.sync so the user's choice survives restarts and can sync through their Chrome profile. No developer or third-party server receives it.

Select no data-collection categories, certify compliance with the Developer
Program Policies, and use this privacy-policy URL:

`https://github.com/Neviglastvo/cmotionExtension/blob/main/PRIVACY.md`

The publisher contact email and its verification are account-level settings;
complete both on the Chrome Developer Dashboard Settings page.
