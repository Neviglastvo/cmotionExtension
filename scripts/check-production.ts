import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';

const outputDirectory = '.output/chrome-mv3';
const forbiddenText = [
  'Open motion test',
  'localhost:4173',
  'dev-test-link',
  'UI preview',
];
const textExtensions = new Set(['.css', '.html', '.js', '.json', '.map', '.txt']);

async function* walk(directory: string): AsyncGenerator<string> {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else yield path;
  }
}

for await (const path of walk(outputDirectory)) {
  const extension = path.slice(path.lastIndexOf('.'));
  if (!textExtensions.has(extension)) continue;

  const contents = await readFile(path, 'utf8');
  for (const forbidden of forbiddenText) {
    if (contents.includes(forbidden)) {
      throw new Error(
        `Production bundle leaked dev-only text ${JSON.stringify(forbidden)} in ${relative(outputDirectory, path)}`,
      );
    }
  }
}

const manifest = JSON.parse(
  await readFile(join(outputDirectory, 'manifest.json'), 'utf8'),
) as { permissions?: string[]; version?: string };
const packageMetadata = JSON.parse(await readFile('package.json', 'utf8')) as {
  version?: string;
};

if (manifest.version !== packageMetadata.version) {
  throw new Error(
    `Manifest version ${manifest.version} does not match package version ${packageMetadata.version}`,
  );
}

const permissions = [...(manifest.permissions ?? [])].sort();
if (JSON.stringify(permissions) !== JSON.stringify(['debugger', 'storage'])) {
  throw new Error(`Unexpected production permissions: ${permissions.join(', ')}`);
}

console.log('Production bundle contains no dev-only UI and has expected permissions.');
