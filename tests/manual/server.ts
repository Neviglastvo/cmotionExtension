type Observation = {
  initial: { reduce: boolean; noPreference: boolean };
  current: { reduce: boolean; noPreference: boolean };
  updatedAt: string;
};

const observations: Record<string, Observation> = {};
const port = Number(process.env.FORCE_MOTION_TEST_PORT ?? 4173);

const page = (label: string, includeFrame: boolean) => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Force Motion manual test - ${label}</title>
    <style>
      :root { color-scheme: light dark; font: 16px/1.5 system-ui, sans-serif; }
      body { max-width: 760px; margin: 40px auto; padding: 0 20px; }
      output { display: grid; gap: 8px; padding: 16px; border: 1px solid GrayText; border-radius: 8px; }
      iframe { width: 100%; min-height: 240px; margin-top: 24px; border: 1px solid GrayText; }
      .pass { color: #16a34a; } .fail { color: #dc2626; }
      .motion-check { margin-top: 24px; }
      .motion-check h2 { margin-bottom: 4px; }
      .motion-check p { margin-top: 0; color: GrayText; }
      .motion-lane {
        position: relative;
        height: 64px;
        border: 1px solid GrayText;
        border-radius: 999px;
        background: color-mix(in srgb, CanvasText 6%, Canvas);
        outline-offset: 3px;
      }
      .motion-dot {
        position: absolute;
        top: 8px;
        left: 8px;
        width: 46px;
        height: 46px;
        border-radius: 50%;
        background: #2563eb;
      }
      @media (prefers-reduced-motion: no-preference) {
        .motion-dot { transition: left 600ms cubic-bezier(.22, 1, .36, 1), transform 600ms ease; }
        .motion-lane:hover .motion-dot,
        .motion-lane:focus-visible .motion-dot {
          left: calc(100% - 54px);
          transform: rotate(360deg);
        }
      }
    </style>
    <script>
      window.initialMotion = {
        reduce: matchMedia('(prefers-reduced-motion: reduce)').matches,
        noPreference: matchMedia('(prefers-reduced-motion: no-preference)').matches,
      };
    </script>
  </head>
  <body>
    <h1>${label}</h1>
    <p>This page reports media-query values without opening DevTools.</p>
    <output id="results"></output>
    <section class="motion-check">
      <h2>Hover motion check</h2>
      <p>Hover or focus the lane. The blue dot moves only when this page sees no-preference.</p>
      <div class="motion-lane" tabindex="0" aria-label="Motion preference animation test">
        <span class="motion-dot"></span>
      </div>
    </section>
    ${includeFrame ? `<iframe title="cross-origin child" src="http://127.0.0.1:${port}/child"></iframe>` : ''}
    <script>
      const reduce = matchMedia('(prefers-reduced-motion: reduce)');
      const noPreference = matchMedia('(prefers-reduced-motion: no-preference)');
      const results = document.querySelector('#results');
      const render = () => {
        const pass = !reduce.matches && noPreference.matches;
        const observation = {
          initial: window.initialMotion,
          current: { reduce: reduce.matches, noPreference: noPreference.matches },
          updatedAt: new Date().toISOString(),
        };
        results.className = pass ? 'pass' : 'fail';
        results.innerHTML = [
          '<strong>Current: ' + (pass ? 'NO-PREFERENCE' : 'REDUCE') + '</strong>',
          '<span>reduce.matches = ' + reduce.matches + '</span>',
          '<span>no-preference.matches = ' + noPreference.matches + '</span>',
          '<span>At earliest inline script: ' + JSON.stringify(window.initialMotion) + '</span>',
          '<span>Updated: ' + new Date().toLocaleTimeString() + '</span>',
        ].join('');
        fetch('/record?frame=${includeFrame ? 'top' : 'child'}', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(observation),
        }).catch(() => {});
      };
      reduce.addEventListener('change', render);
      noPreference.addEventListener('change', render);
      render();
    </script>
  </body>
</html>`;

Bun.serve({
  port,
  async fetch(request) {
    const { pathname } = new URL(request.url);
    if (pathname === '/status') {
      return Response.json(observations);
    }
    if (pathname === '/record' && request.method === 'POST') {
      const frame = new URL(request.url).searchParams.get('frame');
      if (frame === 'top' || frame === 'child') {
        observations[frame] = (await request.json()) as Observation;
      }
      return new Response(null, { status: 204 });
    }
    if (pathname === '/' || pathname === '/child') {
      return new Response(page(pathname === '/' ? 'Top frame' : 'Child frame', pathname === '/'), {
        headers: { 'content-type': 'text/html; charset=utf-8' },
      });
    }
    return new Response('Not found', { status: 404 });
  },
});

console.log(`Force Motion test page: http://localhost:${port}`);
