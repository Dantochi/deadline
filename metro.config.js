// Metro: Expo's defaults, plus the desktop and web build's stand-ins for phone-only modules. Each one keeps the
// module's API and talks to the desktop app's Rust core instead (src/desktop/shims). Phone builds are untouched.
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

const WEB_SHIMS = {
  'expo-notifications': path.resolve(__dirname, 'src/desktop/shims/notifications.ts'),
  'expo-secure-store': path.resolve(__dirname, 'src/desktop/shims/secure-store.ts'),
};

const resolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === 'web' && WEB_SHIMS[moduleName]) return { type: 'sourceFile', filePath: WEB_SHIMS[moduleName] };
  return (resolveRequest ?? context.resolveRequest)(context, moduleName, platform);
};

module.exports = config;
