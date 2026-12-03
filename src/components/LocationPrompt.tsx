import { MapPin } from 'lucide-react-native';
import { Text, View } from 'react-native';
import { livePlacesConfigured } from '@/config/env';
import { colors } from '@/constants/theme';
import { useLocation } from '@/hooks/useLocation';
import { Button } from './ui';

export function LocationPrompt({
  refresh,
  refreshing = false,
}: {
  refresh?: () => void;
  refreshing?: boolean;
}) {
  const location = useLocation();
  return (
    <View style={{ padding: 22, borderRadius: 18, backgroundColor: colors.mint, gap: 14 }}>
      <MapPin color={colors.primary} size={24} />
      <Text style={{ fontSize: 19, fontWeight: '700', color: colors.ink }}>
        Descubre lo que tienes cerca
      </Text>
      <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 22 }}>
        Al buscar, compartes tu ubicación con Supabase y Google Maps para encontrar hasta 20 lugares
        en 2 km. La app la conserva solo durante esta sesión.
      </Text>
      {!livePlacesConfigured ? (
        <Text accessibilityRole="alert" style={{ color: colors.error }}>
          Falta configurar la conexión a lugares reales. Revisa las variables de Supabase en .env y
          reinicia la app.
        </Text>
      ) : null}
      <Button
        icon={MapPin}
        disabled={!livePlacesConfigured}
        loading={location.status === 'loading'}
        onPress={() => {
          void location.request();
        }}
      >
        {location.coordinates ? 'Actualizar mi ubicación' : 'Usar mi ubicación y buscar'}
      </Button>
      {location.coordinates && refresh ? (
        <Button secondary disabled={refreshing} onPress={refresh}>
          Actualizar resultados
        </Button>
      ) : null}
      {location.status === 'denied' ? (
        <Text accessibilityRole="alert" style={{ color: colors.error }}>
          No se concedió el permiso. Habilita la ubicación para esta app en los ajustes del
          navegador o del celular.
        </Text>
      ) : location.status === 'error' ? (
        <Text accessibilityRole="alert" style={{ color: colors.error }}>
          No pudimos obtener tu ubicación. Comprueba el GPS y el permiso. En web necesitas HTTPS o
          localhost.
        </Text>
      ) : null}
    </View>
  );
}
