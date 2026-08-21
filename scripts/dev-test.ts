import { createServer } from 'node:net';

const testPort = await new Promise<number>((resolve, reject) => {
  const probe = createServer();
  probe.once('error', reject);
  probe.listen(0, '127.0.0.1', () => {
    const address = probe.address();
    if (!address || typeof address === 'string') {
      probe.close();
      reject(new Error('Could not allocate a local test port'));
      return;
    }
    probe.close((error) => (error ? reject(error) : resolve(address.port)));
  });
});

const TEST_URL = `http://localhost:${testPort}`;

let testServer: ReturnType<typeof Bun.spawn> | undefined;
let extensionDev: ReturnType<typeof Bun.spawn> | undefined;

function stop() {
  extensionDev?.kill();
  testServer?.kill();
}

process.on('SIGINT', stop);
process.on('SIGTERM', stop);

try {
  testServer = Bun.spawn(
    [process.execPath, '--watch', 'tests/manual/server.ts'],
    {
      cwd: process.cwd(),
      env: {
        ...process.env,
        FORCE_MOTION_TEST_PORT: String(testPort),
      },
      stdin: 'inherit',
      stdout: 'inherit',
      stderr: 'inherit',
    },
  );

  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      const response = await fetch(`${TEST_URL}/status`);
      if (response.ok && response.headers.get('content-type')?.includes('application/json')) {
        break;
      }
    } catch {
      // The local server is still starting.
    }

    if (attempt === 49) {
      throw new Error(
        `Force Motion test server did not become ready at ${TEST_URL}.`,
      );
    }
    await Bun.sleep(100);
  }

  console.log(`Opening Chrome with Force Motion and ${TEST_URL}`);
  extensionDev = Bun.spawn([process.execPath, 'scripts/dev-extension.ts'], {
    cwd: process.cwd(),
    env: { ...process.env, FORCE_MOTION_START_URL: TEST_URL },
    stdin: 'inherit',
    stdout: 'inherit',
    stderr: 'inherit',
  });

  const exitCode = await extensionDev.exited;
  process.exitCode = exitCode;
} finally {
  stop();
}
