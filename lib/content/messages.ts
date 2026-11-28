/** Centralized user-facing status and error copy for client air & AI flows. */
export const MESSAGES = {
  sampleStatus: "Showing labelled sample data until live forecast loads.",
  cityTooShort: "Please type at least 2 letters for a city name.",
  lookingUp: (city: string) => `Looking up ${city}…`,
  liveForecast: (place: string) =>
    `Live forecast for ${place}. Scroll down to see your budget.`,
  cityNotFound: "We could not find that city. Check the spelling.",
  rateLimited:
    "Too many requests right now. Please wait a minute and try again.",
  invalidCityChars: "Use letters, spaces, dots or hyphens for the city name.",
  unexpectedAirData:
    "Received unexpected air data. Showing labelled sample data instead.",
  offlineFallback:
    "Live data is not reachable right now. Showing labelled sample data instead.",
  explainRateLimited: "Too many summary requests. Wait a moment and try again.",
  explainFailed: "Could not build the plain-English summary right now.",
  explainUnexpected: "Received an unexpected summary format.",
  explainUnreachable: "Could not reach the summary service right now.",
} as const;
