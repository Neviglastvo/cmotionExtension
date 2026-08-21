import { describe, expect, test } from 'bun:test';
import {
  DEBUGGER_PROTOCOL_VERSION,
  EMULATED_MEDIA,
  MotionDebugger,
  type DebuggerApi,
} from '../utils/motion-debugger';

type Call = {
  target: { tabId?: number; sessionId?: string };
  method?: string;
  params?: object;
  version?: string;
};

class FakeDebugger implements DebuggerApi {
  readonly attaches: Call[] = [];
  readonly detaches: Call[] = [];
  readonly commands: Call[] = [];
  attachError: unknown;

  async attach(target: Call['target'], version: string): Promise<void> {
    this.attaches.push({ target, version });
    if (this.attachError) throw this.attachError;
  }

  async detach(target: Call['target']): Promise<void> {
    this.detaches.push({ target });
  }

  async sendCommand(
    target: Call['target'],
    method: string,
    params?: object,
  ): Promise<unknown> {
    this.commands.push({ target, method, params });
    return undefined;
  }
}

describe('MotionDebugger', () => {
  test('claims a tab only after attaching and configures media plus iframe discovery', async () => {
    const api = new FakeDebugger();
    const controller = new MotionDebugger(api);

    await controller.enable(7);

    expect(controller.owns(7)).toBe(true);
    expect(controller.ownedTabIds()).toEqual([7]);
    expect(api.attaches).toEqual([
      { target: { tabId: 7 }, version: DEBUGGER_PROTOCOL_VERSION },
    ]);
    expect(api.commands[0]).toEqual({
      target: { tabId: 7 },
      method: 'Emulation.setEmulatedMedia',
      params: EMULATED_MEDIA,
    });
    expect(api.commands[1]?.method).toBe('Target.setAutoAttach');
  });

  test('never detaches a target it could not attach to', async () => {
    const api = new FakeDebugger();
    api.attachError = new Error('Another debugger is already attached');
    const controller = new MotionDebugger(api);

    await controller.enable(8);
    await controller.disable(8);

    expect(controller.owns(8)).toBe(false);
    expect(api.commands).toHaveLength(0);
    expect(api.detaches).toHaveLength(0);
  });

  test('OFF resets and detaches only an owned root session', async () => {
    const api = new FakeDebugger();
    const controller = new MotionDebugger(api);
    await controller.enable(9);

    await controller.disable(9);

    expect(api.commands.at(-1)).toEqual({
      target: { tabId: 9 },
      method: 'Emulation.setEmulatedMedia',
      params: { media: '', features: [] },
    });
    expect(api.detaches).toEqual([{ target: { tabId: 9 } }]);
    expect(controller.owns(9)).toBe(false);
    expect(controller.ownedTabIds()).toEqual([]);
  });

  test('external detachment revokes ownership before a later OFF', async () => {
    const api = new FakeDebugger();
    const controller = new MotionDebugger(api);
    await controller.enable(10);

    controller.noteRootDetached(10);
    await controller.disable(10);

    expect(api.detaches).toHaveLength(0);
  });

  test('configures and recursively auto-attaches an out-of-process iframe', async () => {
    const api = new FakeDebugger();
    const controller = new MotionDebugger(api);
    await controller.enable(11);
    api.commands.length = 0;

    await controller.handleEvent(
      { tabId: 11 },
      'Target.attachedToTarget',
      { sessionId: 'child-1', targetInfo: { type: 'iframe' } },
    );

    expect(api.commands[0]).toEqual({
      target: { tabId: 11, sessionId: 'child-1' },
      method: 'Emulation.setEmulatedMedia',
      params: EMULATED_MEDIA,
    });
    expect(api.commands[1]?.method).toBe('Target.setAutoAttach');
  });

  test('serializes duplicate enable requests and attaches once', async () => {
    const api = new FakeDebugger();
    const controller = new MotionDebugger(api);

    await Promise.all([controller.enable(12), controller.enable(12)]);

    expect(api.attaches).toHaveLength(1);
    expect(api.commands).toHaveLength(4);
  });
});
