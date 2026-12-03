import { withSupabase } from '@supabase/server';
import { buildNearbyBody, normalizeGooglePlace, parseRequest, placeFields } from './logic.ts';

const allowedOrigins = new Set(
  (Deno.env.get('ALLOWED_ORIGINS') ?? 'http://localhost:8081,http://127.0.0.1:8081')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean),
);

function headersFor(origin: string | null) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
    Vary: 'Origin',
    'Access-Control-Allow-Headers':
      'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  };
  if (origin && allowedOrigins.has(origin)) headers['Access-Control-Allow-Origin'] = origin;
  return headers;
}

export default {
  fetch: async (request: Request) => {
    const origin = request.headers.get('origin');
    const headers = headersFor(origin);
    const reply = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
      Response.json(body, { status, headers: { ...headers, ...extra } });
    if (origin && !allowedOrigins.has(origin)) return reply({ code: 'ORIGIN_NOT_ALLOWED' }, 403);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (request.method !== 'POST') return reply({ code: 'METHOD_NOT_ALLOWED' }, 405);
    if (Number(request.headers.get('content-length') ?? 0) > 2048)
      return reply({ code: 'REQUEST_TOO_LARGE' }, 413);

    const authenticated = withSupabase({ auth: 'publishable:*' }, async (req, ctx) => {
      try {
        const reader = req.body?.getReader();
        if (!reader) return reply({ code: 'INVALID_REQUEST' }, 400);
        const chunks: Uint8Array[] = [];
        let length = 0;
        while (true) {
          const chunk = await reader.read();
          if (chunk.done) break;
          length += chunk.value.byteLength;
          if (length > 2048) {
            await reader.cancel();
            return reply({ code: 'REQUEST_TOO_LARGE' }, 413);
          }
          chunks.push(chunk.value);
        }
        const bytes = new Uint8Array(length);
        let offset = 0;
        for (const chunk of chunks) {
          bytes.set(chunk, offset);
          offset += chunk.byteLength;
        }
        const text = new TextDecoder().decode(bytes);
        let input;
        try {
          input = parseRequest(JSON.parse(text));
        } catch {
          return reply({ code: 'INVALID_REQUEST' }, 400);
        }
        const googleKey = Deno.env.get('GOOGLE_PLACES_API_KEY');
        if (input.action === 'status') return reply({ ready: Boolean(googleKey) });
        if (!googleKey) return reply({ code: 'PLACES_NOT_CONFIGURED' }, 503);

        const { data: budget, error } = await ctx.supabaseAdmin.rpc(
          'consume_places_request_budget',
        );
        if (error || !budget || typeof budget.allowed !== 'boolean')
          return reply({ code: 'BUDGET_UNAVAILABLE' }, 503);
        if (!budget.allowed)
          return reply({ code: 'RATE_LIMITED' }, 429, {
            'Retry-After': String(budget.retry_after ?? 60),
          });

        const nearby = input.action === 'nearby';
        const url = nearby
          ? 'https://places.googleapis.com/v1/places:searchNearby'
          : `https://places.googleapis.com/v1/places/${input.placeId}?languageCode=es`;
        const response = await fetch(url, {
          method: nearby ? 'POST' : 'GET',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': googleKey,
            'X-Goog-FieldMask': placeFields
              .map((field) => (nearby ? `places.${field}` : field))
              .join(','),
          },
          body: nearby ? JSON.stringify(buildNearbyBody(input)) : undefined,
          signal: AbortSignal.timeout(15000),
        });
        if (!response.ok) {
          const status = response.status === 429 ? 429 : response.status === 404 ? 404 : 502;
          return reply(
            {
              code:
                response.status === 404
                  ? 'PLACE_NOT_FOUND'
                  : response.status === 403
                    ? 'PLACES_ACCESS_DENIED'
                    : response.status === 429
                      ? 'PLACES_QUOTA_EXCEEDED'
                      : 'PLACES_REQUEST_FAILED',
            },
            status,
          );
        }
        const result = await response.json();
        if (nearby) {
          const places = Array.isArray(result.places)
            ? result.places
                .map((place: Record<string, unknown>) =>
                  normalizeGooglePlace(place, input.category),
                )
                .filter(Boolean)
            : [];
          return reply({ places, source: 'google' });
        }
        const place = normalizeGooglePlace(result);
        return place ? reply({ place, source: 'google' }) : reply({ code: 'PLACE_NOT_FOUND' }, 404);
      } catch {
        // No registrar solicitudes, coordenadas, cabeceras ni respuestas de Google.
        return reply({ code: 'SERVICE_UNAVAILABLE' }, 503);
      }
    });
    const response = await authenticated(request);
    Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
    return response;
  },
};
