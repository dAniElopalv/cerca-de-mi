import AsyncStorage from '@react-native-async-storage/async-storage';
import { dehydrate, hydrate, type QueryClient, type QueryKey } from '@tanstack/react-query';

const storageKey = 'query-cache:v1';
export const queryCacheTtl = 30 * 60 * 1000;
// Solo lecturas públicas; perfil y reseña propia viven en memoria durante la sesión.
// Datos de Google (live-places, google-place) no se guardan en disco por sus términos de uso.
const publicQueries = new Set(['reviews', 'ratings', 'place-ratings']);

export function isPublicQuery(queryKey: QueryKey) {
  return publicQueries.has(String(queryKey[0] === 'community' ? queryKey[1] : queryKey[0]));
}

const fresh = (updatedAt: number, now = Date.now()) => now - updatedAt < queryCacheTtl;

export async function restoreQueryCache(client: QueryClient) {
  try {
    const raw = await AsyncStorage.getItem(storageKey);
    if (!raw) return;
    const state = JSON.parse(raw) as ReturnType<typeof dehydrate>;
    // Los datos restaurados llegan con su fecha original: React Query los revalida al montar (stale-while-revalidate).
    hydrate(client, {
      ...state,
      queries: state.queries.filter(
        (query) => isPublicQuery(query.queryKey) && fresh(query.state.dataUpdatedAt),
      ),
      mutations: [],
    });
  } catch {
    await AsyncStorage.removeItem(storageKey).catch(() => {});
  }
}

export function persistQueryCache(client: QueryClient) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const unsubscribe = client.getQueryCache().subscribe(() => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const state = dehydrate(client, {
        shouldDehydrateQuery: (query) =>
          query.state.status === 'success' &&
          !query.state.isInvalidated &&
          isPublicQuery(query.queryKey) &&
          fresh(query.state.dataUpdatedAt),
        shouldDehydrateMutation: () => false,
      });
      AsyncStorage.setItem(storageKey, JSON.stringify(state)).catch(() => {});
    }, 1000);
  });
  return () => {
    clearTimeout(timer);
    unsubscribe();
  };
}
