import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { PostHogProvider } from 'posthog-react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { colors } from '@/constants/theme';
import { LocationProvider } from '@/hooks/useLocation';
import { AccountProvider, useAccount } from '@/auth/AccountProvider';
import { posthog } from '@/services/analytics';
import { persistQueryCache, restoreQueryCache } from '@/services/query-cache';

void SplashScreen.preventAutoHideAsync();
if (Platform.OS === 'web' && !__DEV__ && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register('/sw.js').catch(() => {});
}

function hideSplash() {
  SplashScreen.hide();
  // En web el splash es el #splash de public/index.html.
  if (Platform.OS === 'web') document.getElementById('splash')?.remove();
}

export default function RootLayout() {
  const app = (
    <SafeAreaProvider>
      <AccountProvider>
        <AccountSession />
      </AccountProvider>
    </SafeAreaProvider>
  );
  return posthog ? (
    <PostHogProvider client={posthog} autocapture={{ captureScreens: false }}>
      {app}
    </PostHogProvider>
  ) : (
    app
  );
}

function AccountSession() {
  const account = useAccount();
  const userId = account.user?.id;
  const pathname = usePathname();
  const ready = account.status !== 'loading';
  useEffect(() => {
    if (ready) return hideSplash();
    // Sin red Clerk puede no terminar de cargar: no dejar la app atrapada en el splash.
    const timer = setTimeout(hideSplash, 5000);
    return () => clearTimeout(timer);
  }, [ready]);
  useEffect(() => {
    if (userId) posthog?.identify(userId);
  }, [userId]);
  // expo-router no expone navigationRef a PostHog: las pantallas se registran por ruta.
  useEffect(() => {
    posthog?.screen(pathname);
  }, [pathname]);
  return <SessionNavigation key={account.user?.id ?? 'guest'} />;
}

function SessionNavigation() {
  const account = useAccount();
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: 1 } } }),
  );
  useEffect(() => {
    void restoreQueryCache(queryClient);
    const stopPersisting = persistQueryCache(queryClient);
    return () => {
      // Dejar de persistir antes de vaciar para no sobrescribir el cache guardado con uno vacío.
      stopPersisting();
      void queryClient.cancelQueries();
      queryClient.clear();
    };
  }, [queryClient]);
  return (
    <QueryClientProvider client={queryClient}>
      <LocationProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Protected guard={account.status !== 'signed-in'}>
            <Stack.Screen name="(auth)" />
          </Stack.Protected>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="place/[id]" />
        </Stack>
      </LocationProvider>
    </QueryClientProvider>
  );
}
