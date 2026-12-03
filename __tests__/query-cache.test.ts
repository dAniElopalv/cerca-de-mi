import { QueryClient } from '@tanstack/react-query';
import {
  isPublicQuery,
  persistQueryCache,
  queryCacheTtl,
  restoreQueryCache,
} from '@/services/query-cache';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

test('solo persiste lecturas públicas', () => {
  expect(isPublicQuery(['live-places', null, 'food'])).toBe(false);
  expect(isPublicQuery(['google-place', 'abc'])).toBe(false);
  expect(isPublicQuery(['community', 'reviews', 'abc'])).toBe(true);
  expect(isPublicQuery(['community', 'profile', 'user_1'])).toBe(false);
  expect(isPublicQuery(['community', 'own-review', 'abc', 'user_1'])).toBe(false);
});

test('guarda públicas, omite privadas e invalidadas y restaura dentro del TTL', async () => {
  jest.useFakeTimers();
  const source = new QueryClient();
  const stop = persistQueryCache(source);
  source.setQueryData(['community', 'reviews', 'a'], ['review']);
  source.setQueryData(['community', 'reviews', 'b'], ['old']);
  source.setQueryData(['community', 'profile', 'user_1'], { name: 'privado' });
  source.setQueryData(
    ['community', 'ratings', 'old'],
    { id: 'old' },
    {
      updatedAt: Date.now() - queryCacheTtl - 1,
    },
  );
  await source.invalidateQueries({ queryKey: ['community', 'reviews', 'b'] });
  jest.advanceTimersByTime(1000);
  stop();
  jest.useRealTimers();
  await Promise.resolve();

  const target = new QueryClient();
  await restoreQueryCache(target);
  expect(target.getQueryData(['community', 'reviews', 'a'])).toEqual(['review']);
  expect(target.getQueryData(['community', 'reviews', 'b'])).toBeUndefined();
  expect(target.getQueryData(['community', 'profile', 'user_1'])).toBeUndefined();
  expect(target.getQueryData(['community', 'ratings', 'old'])).toBeUndefined();
  source.clear();
  target.clear();
});
