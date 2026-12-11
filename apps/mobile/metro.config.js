// Metro config for an app that consumes source from ../../packages (no build step).
// https://docs.expo.dev/guides/monorepos/
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const projectRoot = __dirname;
const repoRoot = path.resolve(projectRoot, '../..');
const sharedRoot = path.resolve(repoRoot, 'packages/shared');

const config = getDefaultConfig(projectRoot);

// Watch the shared package so edits hot-reload.
config.watchFolders = [sharedRoot];

// Resolve every dependency (react, zod, ...) from this app's node_modules first so the
// web app's React version at the repo root can never leak into the native bundle.
config.resolver.nodeModulesPaths = [path.resolve(projectRoot, 'node_modules')];
config.resolver.extraNodeModules = {
  '@sinc/shared': path.resolve(sharedRoot, 'src'),
};
config.resolver.disableHierarchicalLookup = false;

module.exports = config;
