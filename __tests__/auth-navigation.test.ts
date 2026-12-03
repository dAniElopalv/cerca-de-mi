import { Platform } from 'react-native';
import { router } from 'expo-router';
import { navigateAfterAuthentication } from '@/auth/navigation';
import type { AuthNavigation } from '@/auth/flows';

jest.mock('expo-router', () => ({ router: { replace: jest.fn() } }));

const assign = jest.fn();
const originalPlatform = Platform.OS;

beforeEach(() => {
  jest.clearAllMocks();
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: { location: { assign } },
  });
});

afterAll(() => {
  Object.defineProperty(Platform, 'OS', { configurable: true, value: originalPlatform });
});

function params(destination: string, pending = false) {
  return {
    decorateUrl: () => destination,
    session: { currentTask: pending ? { key: 'choose-organization' } : null },
  } as unknown as Parameters<AuthNavigation>[0];
}

it('bloquea la navegación si hay tareas de sesión pendientes', async () => {
  await expect(async () =>
    navigateAfterAuthentication(params('/home', true)),
  ).rejects.toMatchObject({ code: 'session_task_pending' });
  expect(router.replace).not.toHaveBeenCalled();
  expect(assign).not.toHaveBeenCalled();
});

it.each(['https://auth.example.com/refresh', 'http://localhost:8081/home?__clerk_sync=test'])(
  'respeta la navegación decorada de Clerk para web: %s',
  async (destination) => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'web' });
    await navigateAfterAuthentication(params(destination));
    expect(assign).toHaveBeenCalledWith(destination);
    expect(router.replace).not.toHaveBeenCalled();
  },
);

it('utiliza una ruta interna en Android sin abrir el navegador', async () => {
  Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
  await navigateAfterAuthentication(params('https://auth.example.com/refresh'));
  expect(router.replace).toHaveBeenCalledWith('/(tabs)/home');
  expect(assign).not.toHaveBeenCalled();
});

it('no abre esquemas ejecutables que no sean HTTP o HTTPS', async () => {
  Object.defineProperty(Platform, 'OS', { configurable: true, value: 'web' });
  await navigateAfterAuthentication(params('javascript:alert(1)'));
  expect(assign).not.toHaveBeenCalled();
  expect(router.replace).toHaveBeenCalledWith('/(tabs)/home');
});
