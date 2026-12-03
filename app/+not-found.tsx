import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { AppHeader } from '@/components/AppHeader';
import { Screen } from '@/components/Screen';
import { Button } from '@/components/ui';
import { colors } from '@/constants/theme';

export default function NotFoundScreen() {
  return (
    <View style={{ flex: 1 }}>
      <AppHeader />
      <Screen>
        <Text
          accessibilityRole="header"
          style={{ fontSize: 32, fontWeight: '700', color: colors.ink }}
        >
          Este camino aún no lleva a un lugar.
        </Text>
        <Text style={{ fontSize: 15, color: colors.muted }}>
          Vuelve al inicio para seguir descubriendo.
        </Text>
        <Button onPress={() => router.replace('/(tabs)/home')}>Volver al inicio</Button>
      </Screen>
    </View>
  );
}
