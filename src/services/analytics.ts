import PostHog from 'posthog-react-native';
import { posthogConfig } from '@/config/env';

// Sin clave, analytics no hace nada. Solo se envía el id de Clerk, nunca correo ni nombre.
export const posthog = posthogConfig.key
  ? new PostHog(posthogConfig.key, { host: posthogConfig.host })
  : null;

export type AnalyticsEvent =
  'review_created' | 'avatar_updated' | 'place_viewed' | 'search_performed';

export function capture(
  event: AnalyticsEvent,
  properties?: Record<string, string | number | boolean>,
) {
  posthog?.capture(event, properties);
}
