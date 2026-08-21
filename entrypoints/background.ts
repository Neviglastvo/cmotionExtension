import { browser } from 'wxt/browser';
import { MotionDebugger } from '../utils/motion-debugger';

const DEFAULT_ENABLED = false;
const ENABLED_KEY = 'enabled';

const motionDebugger = new MotionDebugger(browser.debugger, (message, error) => {
  console.warn(`Force Motion: ${message}`, error);
});

async function getEnabled(): Promise<boolean> {
  const stored = await browser.storage.sync.get(ENABLED_KEY);
  return typeof stored.enabled === 'boolean' ? stored.enabled : DEFAULT_ENABLED;
}

async function getOpenTabIds(): Promise<number[]> {
  const tabs = await browser.tabs.query({});
  return tabs.flatMap((tab) =>
    typeof tab.id === 'number' ? [tab.id] : [],
  );
}

async function updateBadge(enabled: boolean): Promise<void> {
  await browser.action.setBadgeText({ text: enabled ? 'ON' : '' });
  await browser.action.setBadgeBackgroundColor({ color: '#2563eb' });
  await browser.action.setTitle({
    title: enabled
      ? 'Force Motion - no-preference forced where attached'
      : 'Force Motion - follows the system setting',
  });
}

async function applyToOpenWebTabs(enabled: boolean): Promise<void> {
  // tabs.query does not require the "tabs" permission when sensitive fields
  // such as URL and title are not accessed. Restricted targets simply reject
  // attach(), and the controller never claims them.
  const tabIds = enabled
    ? await getOpenTabIds()
    : motionDebugger.ownedTabIds();
  await Promise.all(
    tabIds.map((tabId) =>
      enabled ? motionDebugger.enable(tabId) : motionDebugger.disable(tabId),
    ),
  );
  await updateBadge(enabled);
}

export default defineBackground(() => {
  browser.runtime.onInstalled.addListener(() => {
    void (async () => {
      const stored = await browser.storage.sync.get(ENABLED_KEY);
      if (typeof stored.enabled !== 'boolean') {
        await browser.storage.sync.set({ [ENABLED_KEY]: DEFAULT_ENABLED });
      }
      await applyToOpenWebTabs(await getEnabled());
    })();
  });

  browser.runtime.onStartup.addListener(() => {
    void getEnabled().then(applyToOpenWebTabs);
  });

  browser.tabs.onCreated.addListener((tab) => {
    if (typeof tab.id !== 'number') return;
    const tabId = tab.id;
    void getEnabled().then((enabled) => {
      if (enabled) return motionDebugger.enable(tabId);
    });
  });

  browser.tabs.onUpdated.addListener((tabId, changeInfo) => {
    if (changeInfo.status !== 'loading') return;
    void getEnabled().then((enabled) => {
      if (enabled) return motionDebugger.enable(tabId);
    });
  });

  browser.tabs.onRemoved.addListener((tabId) => {
    motionDebugger.noteRootDetached(tabId);
  });

  browser.debugger.onDetach.addListener((source) => {
    if (typeof source.tabId === 'number') {
      motionDebugger.noteRootDetached(source.tabId);
    }
  });

  browser.debugger.onEvent.addListener((source, method, params) => {
    void motionDebugger.handleEvent(source, method, params);
  });

  browser.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'sync' || !changes.enabled) return;
    void applyToOpenWebTabs(changes.enabled.newValue === true);
  });

  // Also reconcile when an event wakes a replacement service worker. Active
  // debugger sessions normally keep the worker alive on Chrome 118+.
  void getEnabled().then(applyToOpenWebTabs);
});
