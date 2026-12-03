const configuredFeedbackUrl = process.env.EXPO_PUBLIC_FEEDBACK_URL?.trim() ?? '';

export const feedbackUrl = /^(https:\/\/|mailto:)/i.test(configuredFeedbackUrl)
  ? configuredFeedbackUrl
  : null;

export const supabaseConfig = {
  url: process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '',
  anonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? '',
};

export const livePlacesConfigured =
  /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(supabaseConfig.url) &&
  /^sb_publishable_/.test(supabaseConfig.anonKey);

export const googleMapsWebKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_WEB_KEY?.trim() ?? '';

export const clerkPublishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim() ?? '';

export const posthogConfig = {
  key: process.env.EXPO_PUBLIC_POSTHOG_KEY?.trim() ?? '',
  host: process.env.EXPO_PUBLIC_POSTHOG_HOST?.trim() || 'https://us.i.posthog.com',
};
