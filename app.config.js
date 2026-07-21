/**
 * UMove Mobile App - Dynamic Expo Config
 *
 * Extends the static app.json and injects the Google Maps API key into the
 * native iOS and Android map configuration from the environment, so the same
 * key used by the JS layer (EXPO_PUBLIC_GOOGLE_MAPS_API_KEY) is used by the
 * native SDKs. This avoids hardcoding secrets in app.json and keeps iOS and
 * Android maps working consistently.
 *
 * Set EXPO_PUBLIC_GOOGLE_MAPS_API_KEY in your .env (loaded by Expo) or in your
 * EAS build environment.
 */

/** @param {{ config: import('@expo/config-types').ExpoConfig }} param */
module.exports = ({ config }) => {
  // Read at evaluation time so Expo's .env loading is respected.
  const GOOGLE_MAPS_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || '';

  if (!GOOGLE_MAPS_API_KEY && process.env.NODE_ENV !== 'production') {
    // Surface the misconfiguration loudly in development; maps will not render
    // without a valid key on either platform.
    console.warn(
      '[app.config] EXPO_PUBLIC_GOOGLE_MAPS_API_KEY is not set. Native maps will not render.',
    );
  }

  return {
    ...config,
    ios: {
      ...config.ios,
      config: {
        ...(config.ios && config.ios.config),
        googleMapsApiKey: GOOGLE_MAPS_API_KEY,
      },
    },
    android: {
      ...config.android,
      // Location permissions. Background access lets driver mode keep updating
      // the driver's position while the app is not in the foreground; it is
      // requested optionally at runtime and the app degrades gracefully if the
      // user declines.
      permissions: [
        'ACCESS_FINE_LOCATION',
        'ACCESS_COARSE_LOCATION',
        'ACCESS_BACKGROUND_LOCATION',
      ],
      config: {
        ...(config.android && config.android.config),
        googleMaps: {
          ...(config.android &&
            config.android.config &&
            config.android.config.googleMaps),
          apiKey: GOOGLE_MAPS_API_KEY,
        },
      },
    },
  };
};
