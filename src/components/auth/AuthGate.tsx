import type { ReactNode } from 'react';
import { ActivityIndicator, Text } from 'react-native';
import { Redirect, router } from 'expo-router';
import { useAccount } from '@/auth/AccountProvider';
import { colors } from '@/constants/theme';
import { Button } from '@/components/ui';
import { AuthFrame } from './AuthFrame';

export function AuthGate({ children }: { children: ReactNode }) {
  const account = useAccount();
  if (account.status === 'signed-in') return <Redirect href="/(tabs)/home" />;
  if (account.status === 'loading' || account.status === 'unavailable') {
    const loading = account.status === 'loading';
    return (
      <AuthFrame
        title={loading ? 'Un momento…' : 'Nos vemos por aquí.'}
        description={
          loading
            ? 'Estamos preparando el acceso a tu cuenta.'
            : 'El acceso a cuentas no está disponible en este momento. Puedes seguir descubriendo lugares como invitado.'
        }
      >
        {loading ? <ActivityIndicator size="large" color={colors.primary} /> : null}
        <Button secondary onPress={() => router.replace('/(tabs)/home')}>
          Explorar como invitado
        </Button>
        <Text style={{ color: colors.muted, fontSize: 12, lineHeight: 20 }}>
          Puedes volver a tu cuenta desde Mi perfil.
        </Text>
      </AuthFrame>
    );
  }
  return children;
}
