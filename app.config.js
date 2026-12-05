export default {
  expo: {
    name: 'BagyoSafe',
    slug: 'bagyosafe',
    scheme: 'bagyosafe',
    version: '1.0.0',
    userInterfaceStyle: 'automatic',
    icon: './assets/icon.png',

    plugins: [
      'expo-router',
      'expo-font',
      'expo-image',
      'expo-web-browser',
      [
        'expo-splash-screen',
        { image: './assets/splash-icon.png', imageWidth: 200, resizeMode: 'contain', backgroundColor: '#0B1220' },
      ],
    ],

    extra: {
      eas: {
        projectId: 'f7674ccf-8614-45ab-a387-7eaa3546fab1',
      },
    },

    android: {
      package: 'com.claudedev.bagyosafe',
      adaptiveIcon: {
        foregroundImage: './assets/adaptive-icon.png',
        backgroundColor: '#0B1220',
      },
    },

    ios: {
      bundleIdentifier: 'com.claudedev.bagyosafe',
    },
  },
};