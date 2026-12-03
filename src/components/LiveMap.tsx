import { Linking, Text, View } from 'react-native';
import type { Coordinates, Place } from '@/types/place';
import { Button } from './ui';

export type LiveMapProps = { origin: Coordinates; places: Place[] };

export function LiveMap({ origin }: LiveMapProps) {
  return (
    <View style={{ padding: 24, gap: 16 }}>
      <Text>
        El mapa integrado está disponible en la versión web. En Android puedes abrir tu zona en
        Google Maps.
      </Text>
      <Button
        secondary
        onPress={() => {
          void Linking.openURL(
            `https://www.google.com/maps/search/?api=1&query=${origin.latitude},${origin.longitude}`,
          ).catch(() => {});
        }}
      >
        Abrir mi zona en Google Maps
      </Button>
    </View>
  );
}
