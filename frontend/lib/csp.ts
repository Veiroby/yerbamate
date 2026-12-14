/**
 * Hosts current gtag.js uses for GA4. EU traffic (and the current library,
 * even outside the EU) sends hits to analytics.google.com and www.google.com,
 * then falls back across regional google-analytics.com hosts. A CSP that only
 * lists www.google-analytics.com and region1.google-analytics.com blocks those
 * requests, so the tag loads and records nothing.
 */
export const GA4_SCRIPT_SRC = [
  "https://www.googletagmanager.com",
  "https://www.google-analytics.com",
  "https://*.google-analytics.com",
  "https://*.analytics.google.com",
] as const;

export const GA4_CONNECT_SRC = [
  "https://www.googletagmanager.com",
  "https://www.google-analytics.com",
  "https://*.google-analytics.com",
  "https://region1.google-analytics.com",
  "https://analytics.google.com",
  "https://*.analytics.google.com",
  "https://www.google.com",
  "https://*.google.com",
  "https://stats.g.doubleclick.net",
] as const;

export const GA4_IMG_SRC = [
  "https://www.googletagmanager.com",
  "https://www.google-analytics.com",
  "https://*.google-analytics.com",
  "https://analytics.google.com",
  "https://*.analytics.google.com",
  "https://www.google.com",
  "https://stats.g.doubleclick.net",
] as const;
