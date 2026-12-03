import { Text, View } from 'react-native';
import { colors } from '@/constants/theme';
import { Button } from './ui';

export function CommunityNotice({ error, retry }: { error: Error | null; retry: () => void }) {
  if (!error) return null;
  return (
    <View style={{ gap: 10, padding: 16, borderRadius: 14, backgroundColor: colors.mint }}>
      <Text accessibilityRole="alert" style={{ color: colors.muted, lineHeight: 21 }}>
        No pudimos actualizar las calificaciones de la comunidad. Puedes seguir usando los lugares
        disponibles.
      </Text>
      <Button secondary onPress={retry}>
        Reintentar calificaciones
      </Button>
    </View>
  );
}
