/**
 * Name formatting helpers for compact UI display.
 */

interface NameParts {
  name?: string | null;
  firstName?: string | null;
  lastName?: string | null;
}

/**
 * Produce a short display name that stays compact regardless of length:
 *   "John Doe"            -> "John D."
 *   "John"               -> "John"
 *   "Mary Jane Watson"   -> "Mary W."   (first token + last token's initial)
 * Falls back to the provided default when no name is available.
 *
 * Prefers explicit firstName/lastName; otherwise derives from the full name.
 */
export const formatShortName = (
  user: NameParts | null | undefined,
  fallback = 'there',
): string => {
  const first = user?.firstName?.trim();
  const last = user?.lastName?.trim();

  if (first) {
    return last ? `${first} ${last.charAt(0).toUpperCase()}.` : first;
  }

  const full = user?.name?.trim();
  if (!full) {
    return fallback;
  }

  const tokens = full.split(/\s+/).filter(Boolean);
  if (tokens.length === 1) {
    return tokens[0];
  }

  const firstToken = tokens[0];
  const lastInitial = tokens[tokens.length - 1].charAt(0).toUpperCase();
  return `${firstToken} ${lastInitial}.`;
};
