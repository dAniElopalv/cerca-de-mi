const fs = require('node:fs');

module.exports = ({ config }) => {
  const androidKey = process.env.GOOGLE_MAPS_ANDROID_API_KEY?.trim();
  return {
    ...config,
    extra: { ...config.extra, mapsAndroidConfigured: !!androidKey },
    plugins: [
      ...(config.plugins ?? []),
      ['react-native-maps', androidKey ? { androidGoogleMapsApiKey: androidKey } : {}],
      [
        'expo-build-properties',
        {
          android: {
            buildArchs: ['arm64-v8a'],
            extraProguardRules: fs.readFileSync(
              require.resolve('./config/android-release.pro'),
              'utf8',
            ),
          },
        },
      ],
    ],
  };
};
