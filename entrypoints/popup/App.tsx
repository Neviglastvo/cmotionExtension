import { useEffect, useState } from 'react';

if (import.meta.env.DEV) {
  void import('./dev.css');
}

const DEFAULT_ENABLED = false;

export interface ToggleStateStore {
  getEnabled(): Promise<boolean | undefined>;
  setEnabled(enabled: boolean): Promise<void>;
}

const browserToggleStateStore: ToggleStateStore = {
  async getEnabled() {
    const stored = await browser.storage.sync.get('enabled');
    return typeof stored.enabled === 'boolean' ? stored.enabled : undefined;
  },
  async setEnabled(enabled) {
    await browser.storage.sync.set({ enabled });
  },
};

interface AppProps {
  store?: ToggleStateStore;
}

export default function App({ store = browserToggleStateStore }: AppProps) {
  const [enabled, setEnabled] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;

    void store.getEnabled().then((stored) => {
      if (active) {
        setEnabled(stored ?? DEFAULT_ENABLED);
        setReady(true);
      }
    });

    return () => {
      active = false;
    };
  }, [store]);

  async function handleChange(nextEnabled: boolean) {
    setEnabled(nextEnabled);

    try {
      await store.setEnabled(nextEnabled);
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

        {import.meta.env.DEV && (
          <a
            className="dev-test-link"
            href="http://localhost:4173"
            target="_blank"
            rel="noreferrer"
          >
            Open motion test
            <span aria-hidden="true">↗</span>
          </a>
        )}
      </div>
    </main>
  );
}
