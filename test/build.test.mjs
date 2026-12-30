import assert from 'node:assert/strict';
import {access, mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

const repositoryRoot = fileURLToPath(new URL('..', import.meta.url));

function runBuild(outputDirectory, dependenciesDirectory) {
  return new Promise(resolve => {
    const child = spawn(
      process.execPath,
      [
        'scripts/build.mjs',
        '--platform',
        'ios',
        '--out-dir',
        outputDirectory,
        '--deps-dir',
        dependenciesDirectory,
      ],
      {
        cwd: repositoryRoot,
        env: {
          ...process.env,
          FORGE_BRANCH: 'main',
          FORGE_BUILD_NUMBER: '43',
          FORGE_COMMIT_SHA: 'fedcba9876543210',
          FORGE_MODULE_ID: 'example-feature',
        },
      },
    );
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', chunk => {
      stdout += chunk;
    });
    child.stderr.on('data', chunk => {
      stderr += chunk;
    });
    child.on('close', code => resolve({code, stderr, stdout}));
  });
}

async function writeCommonManifest(directory, manifest) {
  const platformDirectory = path.join(
    directory,
    'common',
    'rn-0.85.3',
    'ios',
  );
  await mkdir(platformDirectory, {recursive: true});
  await writeFile(
    path.join(platformDirectory, 'common.json'),
    `${JSON.stringify(manifest)}\n`,
  );
}

test('build fails before bundling when the Common artifact is missing', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'forge-rn-feature-missing-'));

  try {
    const result = await runBuild(path.join(root, 'out'), path.join(root, 'deps'));
    assert.notEqual(result.code, 0);
    assert.match(result.stderr, /Common artifact not found/);
  } finally {
    await rm(root, {force: true, recursive: true});
  }
});

test('build rejects an incompatible Common capability', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'forge-rn-feature-incompatible-'));
  const dependenciesDirectory = path.join(root, 'deps');

  try {
    await writeCommonManifest(dependenciesDirectory, {
      buildId: 'build-7',
      capability: {commonApi: 0},
      moduleId: 'example-common',
      runtimeVersion: 'rn-0.85.3',
    });
    const result = await runBuild(path.join(root, 'out'), dependenciesDirectory);
    assert.notEqual(result.code, 0);
    assert.match(result.stderr, /requires commonApi 1/);
  } finally {
    await rm(root, {force: true, recursive: true});
  }
});

test('build consumes a compatible Common artifact and emits a Feature artifact', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'forge-rn-feature-valid-'));
  const dependenciesDirectory = path.join(root, 'deps');
  const outputDirectory = path.join(root, 'out');

  try {
    await writeCommonManifest(dependenciesDirectory, {
      buildId: 'build-42',
      capability: {commonApi: 1},
      moduleId: 'example-common',
      runtimeVersion: 'rn-0.85.3',
    });
    await mkdir(path.join(outputDirectory, 'android'), {recursive: true});
    await writeFile(path.join(outputDirectory, 'android', 'stale.bundle'), 'stale');
    const result = await runBuild(outputDirectory, dependenciesDirectory);
    assert.equal(result.code, 0, result.stderr || result.stdout);

    const forgeManifest = JSON.parse(
      await readFile(path.join(outputDirectory, 'forge.json'), 'utf8'),
    );
    assert.deepEqual(forgeManifest, {
      runtimeVersion: 'rn-0.85.3',
      requires: {commonApi: 1},
    });

    const dependency = JSON.parse(
      await readFile(path.join(outputDirectory, 'ios', 'common.json'), 'utf8'),
    );
    assert.equal(dependency.buildId, 'build-42');
    assert.equal(dependency.moduleId, 'example-common');

    const bundle = await readFile(
      path.join(outputDirectory, 'ios', 'index.ios.bundle'),
      'utf8',
    );
    assert.match(bundle, /ForgeFeatureExample/);
    await assert.rejects(
      access(path.join(outputDirectory, 'android', 'stale.bundle')),
      {code: 'ENOENT'},
    );
  } finally {
    await rm(root, {force: true, recursive: true});
  }
});
