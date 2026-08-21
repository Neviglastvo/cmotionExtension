import { useEffect, useState } from 'react';

const DEFAULT_ENABLED = false;

export default function App() {
  const [enabled, setEnabled] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void browser.storage.sync
      .get('enabled')
      .then((stored) => {
        setEnabled(
          typeof stored.enabled === 'boolean'
            ? stored.enabled
            : DEFAULT_ENABLED,
        );
        setReady(true);
      });
  }, []);

  async function handleChange(nextEnabled: boolean) {
    setEnabled(nextEnabled);

    try {
      await browser.storage.sync.set({ enabled: nextEnabled });
    } catch (error) {
      setEnabled(!nextEnabled);
      console.error('Force Motion: failed to update state', error);
    }
  }

  return (
    <main className="popup">
      <div className="content">
        <div className="title-row">
          <div>
            <h1>Force Motion</h1>
            <p className="status">
              {enabled
                ? 'Sites see no-preference'
                : 'Sites follow Windows'}
            </p>
          </div>

          <label className="switch" aria-label="Force motion">
            <input
              type="checkbox"
              checked={enabled}
              disabled={!ready}
              onChange={(event) => void handleChange(event.target.checked)}
            />
            <span className="track">
              <span className="thumb" />
            </span>
          </label>
        </div>

        <code>prefers-reduced-motion: no-preference</code>
      </div>
    </main>
  );
}
