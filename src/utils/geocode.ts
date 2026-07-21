/**
 * Reverse-geocoding helpers (coordinates -> human-readable address).
 */

import * as Location from 'expo-location';

/**
 * Reverse-geocode coordinates into a readable street address.
 *
 * Returns a best-effort formatted address, or a coordinate fallback string if
 * geocoding is unavailable or returns nothing — so callers always have a
 * non-empty address to send to the backend.
 */
export const reverseGeocode = async (
  latitude: number,
  longitude: number,
): Promise<string> => {
  const coordFallback = `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;

  try {
    const results = await Location.reverseGeocodeAsync({ latitude, longitude });
    const place = results?.[0];
    if (!place) {
      return coordFallback;
    }

    // Build the street line. Prefer "<number> <street>"; otherwise fall back to
    // the street, or the place name.
    const streetLine = place.street
      ? `${place.streetNumber ? `${place.streetNumber} ` : ''}${place.street}`.trim()
      : place.name?.trim() || undefined;

    // Only include place.name as a separate part when it adds information beyond
    // the street line (i.e. it isn't just the house number or already part of
    // the street line). This prevents duplicates like "4, 4 Max Luthon Street".
    const nameIsRedundant =
      !place.name ||
      place.name === place.streetNumber ||
      place.name === place.street ||
      (!!streetLine && streetLine.includes(place.name));

    const parts = [
      nameIsRedundant ? undefined : place.name,
      streetLine,
      place.district,
      place.city,
      place.region,
    ].filter((p): p is string => Boolean(p && p.trim()));

    // De-duplicate while preserving order, then join.
    const formatted = Array.from(new Set(parts)).join(', ').trim();
    return formatted || coordFallback;
  } catch {
    return coordFallback;
  }
};
