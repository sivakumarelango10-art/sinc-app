import type { ExpoConfig, ConfigContext } from 'expo/config';

/**
 * Store identifiers are owner decisions. They are read from the environment so the
 * repository never hard-codes a permanent identifier. Defaults are clearly-marked
 * development placeholders; set the real values before the first store build
 * (see docs/MOBILE-RELEASE-CHECKLIST.md).
 */
const IOS_BUNDLE_ID = process.env.SINC_IOS_BUNDLE_ID ?? 'com.example.sinc.dev';
const ANDROID_PACKAGE = process.env.SINC_ANDROID_PACKAGE ?? 'com.example.sinc.dev';
const EAS_PROJECT_ID = process.env.EAS_PROJECT_ID;

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'SINC',
  slug: 'sinc',
  version: '1.0.0',
  orientation: 'portrait',
  scheme: 'sinc',
  userInterfaceStyle: 'automatic',
  icon: './assets/icon.png',
  // The New Architecture is the only architecture from SDK 55 onward.
  ios: {
    bundleIdentifier: IOS_BUNDLE_ID,
    supportsTablet: true,
    config: { usesNonExemptEncryption: false },
    infoPlist: {
      NSPhotoLibraryUsageDescription: 'SINC uses your photo library only when you choose a photo to attach to a post or set as your profile picture.',
    },
  },
  android: {
    package: ANDROID_PACKAGE,
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#070C15',
    },
    // Edge-to-edge is always on from SDK 54 / Android 16; no flag needed.
    // Only what the app actually uses. No location, contacts, camera or microphone.
    permissions: [],
    blockedPermissions: ['android.permission.RECORD_AUDIO'],
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    'expo-font',
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        imageWidth: 160,
        resizeMode: 'contain',
        backgroundColor: '#070C15',
        dark: { image: './assets/splash-icon.png', backgroundColor: '#070C15' },
      },
    ],
    [
      'expo-image-picker',
      {
        photosPermission: 'SINC uses your photo library only when you choose a photo to attach to a post or set as your profile picture.',
        cameraPermission: false,
        microphonePermission: false,
      },
    ],
  ],
  experiments: { typedRoutes: true },
  extra: {
    ...(EAS_PROJECT_ID ? { eas: { projectId: EAS_PROJECT_ID } } : {}),
  },
});
