import { Linking, Platform, Pressable, Text, View } from 'react-native';
import type { Place } from '@/types/place';

export function GoogleAttribution({ place }: { place?: Place }) {
  return (
    <View style={{ gap: 4 }}>
      {Platform.OS === 'web' ? (
        <span
          translate="no"
          style={{
            color: '#5E5E5E',
            fontFamily: 'Arial, sans-serif',
            fontSize: 13,
            fontWeight: 400,
          }}
        >
          Google Maps
        </span>
      ) : (
        <Text style={{ color: '#5E5E5E', fontSize: 13, fontWeight: '400' }}>Google Maps</Text>
      )}
      {place?.attributions?.map((item, index) =>
        item.providerUri ? (
          <Pressable
            key={`${item.provider}-${index}`}
            accessibilityRole="link"
            onPress={() => {
              void Linking.openURL(item.providerUri!).catch(() => {});
            }}
          >
            <Text style={{ fontSize: 12, color: '#5E5E5E', textDecorationLine: 'underline' }}>
              {item.provider}
            </Text>
          </Pressable>
        ) : (
          <Text key={`${item.provider}-${index}`} style={{ fontSize: 12, color: '#5E5E5E' }}>
            {item.provider}
          </Text>
        ),
      )}
    </View>
  );
}
