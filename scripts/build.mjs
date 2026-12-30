import {copyFile, mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import {homedir} from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const repositoryRoot = fileURLToPath(new URL('..', import.meta.url));
const moduleConfig = JSON.parse(
  await readFile(path.join(repositoryRoot, 'forge.module.json'), 'utf8'),
);
const runtimeVersion = moduleConfig.runtimeVersion;
const requiredCommonApi = moduleConfig.requires.commonApi;

function readArguments(argv) {
  const options = {
    dependenciesDirectory: path.resolve(
      repositoryRoot,
      process.env.FORGE_DEPS_DIR || '.forge/deps',
    ),
    outputDirectory: path.join(repositoryRoot, 'dist'),
    platforms: (process.env.FORGE_PLATFORMS || 'android,ios')
      .split(',')
      .map(value => value.trim())
      .filter(Boolean),
  };

  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--platform') {
      options.platforms = argv[++index]?.split(',').map(value => value.trim());
    } else if (argv[index] === '--out-dir') {
      options.outputDirectory = path.resolve(repositoryRoot, argv[++index]);
    } else if (argv[index] === '--deps-dir') {
      options.dependenciesDirectory = path.resolve(repositoryRoot, argv[++index]);
    } else {
      throw new Error(`Unknown argument: ${argv[index]}`);
    }
  }

  if (options.platforms.some(platform => !['android', 'ios'].includes(platform))) {
    throw new Error('Platforms must be android, ios, or a comma-separated combination');
  }

  return options;
}

async function readCommonManifest(dependenciesDirectory, platform) {
  const manifestPath = path.join(
    dependenciesDirectory,
    'common',
    runtimeVersion,
    platform,
    'common.json',
  );
  let manifest;

  try {
    manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') {
      throw new Error(`Common artifact not found: ${manifestPath}`);
    }
    throw new Error(`Common artifact is invalid: ${manifestPath}: ${error.message}`);
  }

  if (manifest.runtimeVersion !== runtimeVersion) {
    throw new Error(
      `Feature runtime ${runtimeVersion} cannot use Common runtime ${manifest.runtimeVersion}`,
    );
  }
  if (!Number.isInteger(manifest.capability?.commonApi)) {
    throw new Error('Common artifact does not declare an integer commonApi capability');
  }
  if (manifest.capability.commonApi < requiredCommonApi) {
    throw new Error(
      `Feature requires commonApi ${requiredCommonApi}, Common provides ${manifest.capability.commonApi}`,
    );
  }

  return {manifest, manifestPath};
}

function runReactNativeBundle(platform, outputDirectory) {
  const executable = path.join(
    repositoryRoot,
    'node_modules',
    '.bin',
    process.platform === 'win32' ? 'react-native.cmd' : 'react-native',
  );
  const platformDirectory = path.join(outputDirectory, platform);

  return new Promise((resolve, reject) => {
    const child = spawn(
      executable,
      [
        'bundle',
        '--platform',
        platform,
        '--dev',
        'false',
        '--entry-file',
        'index.js',
        '--bundle-output',
        path.join(platformDirectory, `index.${platform}.bundle`),
        '--assets-dest',
        path.join(platformDirectory, 'assets'),
      ],
      {cwd: repositoryRoot, stdio: 'inherit'},
    );
    child.on('error', reject);
    child.on('close', code => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`React Native bundling failed for ${platform} (exit ${code})`));
      }
    });
  });
}

function assertSafeOutputDirectory(outputDirectory) {
  const filesystemRoot = path.parse(outputDirectory).root;
  const segments = outputDirectory
    .slice(filesystemRoot.length)
    .split(path.sep)
    .filter(Boolean);
  const protectedDirectories = new Set([
    filesystemRoot,
    homedir(),
    repositoryRoot,
    path.dirname(repositoryRoot),
  ]);

  if (protectedDirectories.has(outputDirectory) || segments.length < 2) {
    throw new Error(`Refusing to replace unsafe output directory: ${outputDirectory}`);
  }
}

async function build() {
  const {dependenciesDirectory, outputDirectory, platforms} = readArguments(
    process.argv.slice(2),
  );
  assertSafeOutputDirectory(outputDirectory);
  await rm(outputDirectory, {force: true, recursive: true});
  await mkdir(outputDirectory, {recursive: true});

  for (const platform of platforms) {
    const {manifestPath} = await readCommonManifest(dependenciesDirectory, platform);
    const platformDirectory = path.join(outputDirectory, platform);
    await mkdir(platformDirectory, {recursive: true});
    await runReactNativeBundle(platform, outputDirectory);
    await copyFile(manifestPath, path.join(platformDirectory, 'common.json'));
  }

  await writeFile(
    path.join(outputDirectory, 'forge.json'),
    `${JSON.stringify(
      {runtimeVersion, requires: {commonApi: requiredCommonApi}},
      null,
      2,
    )}\n`,
  );
}

build().catch(error => {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
});
