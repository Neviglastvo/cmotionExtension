export const DEBUGGER_PROTOCOL_VERSION = '1.3';

export const EMULATED_MEDIA = {
  media: '',
  features: [
    {
      name: 'prefers-reduced-motion',
      value: 'no-preference',
    },
  ],
} as const;

const RESET_MEDIA = {
  media: '',
  features: [],
} as const;

const AUTO_ATTACH_IFRAMES = {
  autoAttach: true,
  waitForDebuggerOnStart: false,
  flatten: true,
  filter: [{ type: 'iframe', exclude: false }],
} as const;

type Debuggee = {
  tabId?: number;
  sessionId?: string;
};

export interface DebuggerApi {
  attach(target: Debuggee, requiredVersion: string): Promise<void>;
  detach(target: Debuggee): Promise<void>;
  sendCommand(
    target: Debuggee,
    method: string,
    commandParams?: object,
  ): Promise<unknown>;
}

type AttachedTargetParams = {
  sessionId?: unknown;
  targetInfo?: {
    type?: unknown;
  };
};

/**
 * Owns debugger sessions created by Force Motion.
 *
 * Chrome does not expose the owner of an attached target. Consequently, a
 * successful call to attach() is the only ownership proof we accept. The set
 * intentionally stays in memory: Chrome 118+ keeps an extension service worker
 * alive while its debugger session is active. If the worker is ever replaced,
 * treating all surviving sessions as foreign is the safe failure mode.
 */
export class MotionDebugger {
  private readonly ownedTabs = new Set<number>();
  private readonly tabQueues = new Map<number, Promise<void>>();

  constructor(
    private readonly api: DebuggerApi,
    private readonly warn: (message: string, error: unknown) => void = () => {},
  ) {}

  owns(tabId: number): boolean {
    return this.ownedTabs.has(tabId);
  }

  ownedTabIds(): number[] {
    return [...this.ownedTabs];
  }

  enable(tabId: number): Promise<void> {
    return this.enqueue(tabId, async () => {
      if (!this.ownedTabs.has(tabId)) {
        try {
          await this.api.attach({ tabId }, DEBUGGER_PROTOCOL_VERSION);
          this.ownedTabs.add(tabId);
        } catch (error) {
          // Restricted pages and targets owned by DevTools/another extension
          // are deliberately left alone.
          this.warn(`could not attach to tab ${tabId}`, error);
          return;
        }
      }

      try {
        await this.configureSession({ tabId });
      } catch (error) {
        this.warn(`could not configure tab ${tabId}`, error);
        await this.detachOwned(tabId);
      }
    });
  }

  disable(tabId: number): Promise<void> {
    return this.enqueue(tabId, () => this.detachOwned(tabId, true));
  }

  noteRootDetached(tabId: number): void {
    this.ownedTabs.delete(tabId);
  }

  async handleEvent(
    source: Debuggee,
    method: string,
    params: object | undefined,
  ): Promise<void> {
    if (
      method !== 'Target.attachedToTarget' ||
      typeof source.tabId !== 'number' ||
      !this.ownedTabs.has(source.tabId)
    ) {
      return;
    }

    const attached = params as AttachedTargetParams | undefined;
    if (
      attached?.targetInfo?.type !== 'iframe' ||
      typeof attached.sessionId !== 'string'
    ) {
      return;
    }

    try {
      await this.configureSession({
        tabId: source.tabId,
        sessionId: attached.sessionId,
      });
    } catch (error) {
      // A child target can disappear during navigation. The root session is
      // still valid, so do not detach it for this expected race.
      this.warn(`could not configure a child frame in tab ${source.tabId}`, error);
    }
  }

  private async configureSession(session: Debuggee): Promise<void> {
    await this.api.sendCommand(
      session,
      'Emulation.setEmulatedMedia',
      EMULATED_MEDIA,
    );
    await this.api.sendCommand(
      session,
      'Target.setAutoAttach',
      AUTO_ATTACH_IFRAMES,
    );
  }

  private async detachOwned(tabId: number, resetFirst = false): Promise<void> {
    if (!this.ownedTabs.delete(tabId)) return;

    try {
      if (resetFirst) {
        await this.api.sendCommand(
          { tabId },
          'Emulation.setEmulatedMedia',
          RESET_MEDIA,
        );
      }
    } catch (error) {
      this.warn(`could not reset tab ${tabId} before detaching`, error);
    }

    try {
      await this.api.detach({ tabId });
    } catch (error) {
      this.warn(`could not detach from tab ${tabId}`, error);
    }
  }

  private enqueue(tabId: number, operation: () => Promise<void>): Promise<void> {
    const previous = this.tabQueues.get(tabId) ?? Promise.resolve();
    const current = previous.catch(() => {}).then(operation);
    this.tabQueues.set(tabId, current);

    void current.finally(() => {
      if (this.tabQueues.get(tabId) === current) {
        this.tabQueues.delete(tabId);
      }
    });

    return current;
  }
}
