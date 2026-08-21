import React from 'react';
import ReactDOM from 'react-dom/client';
import App, { type ToggleStateStore } from '../entrypoints/popup/App';
import '../entrypoints/popup/style.css';
import './preview.css';

const STORAGE_KEY = 'force-motion-preview-enabled';

const previewStore: ToggleStateStore = {
  async getEnabled() {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === null ? undefined : stored === 'true';
  },
  async setEnabled(enabled) {
    localStorage.setItem(STORAGE_KEY, String(enabled));
  },
};

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <div className="preview-page">
      <header className="preview-header">
        <span className="preview-kicker">UI preview</span>
        <h2>Force Motion popup</h2>
        <p>
          Edit the popup files and save. Vite updates this page immediately.
        </p>
      </header>

      <section className="preview-window" aria-label="Extension popup preview">
        <div className="preview-window-bar">
          <span />
          <span />
          <span />
          <strong>Extension popup</strong>
        </div>
        <App store={previewStore} />
      </section>

      <p className="preview-note">
        This page previews UI only. Run <code>bun run dev:test</code> to test
        the real debugger and media-query behavior in Chrome.
      </p>
    </div>
  </React.StrictMode>,
);
