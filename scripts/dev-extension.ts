import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';

await mkdir(resolve('.wxt/chrome-data'), { recursive: true });

const wxt = Bun.spawn([process.execPath, 'x', 'wxt', '--browser', 'chrome'], {
  cwd: process.cwd(),
  env: process.env,
  stdin: 'inherit',
  stdout: 'inherit',
  stderr: 'inherit',
});

function stop() {
  wxt.kill();
}

process.on('SIGINT', stop);
process.on('SIGTERM', stop);

process.exitCode = await wxt.exited;
