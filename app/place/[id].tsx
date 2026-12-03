import { useCallback, useEffect, useState } from 'react';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, MapPin, Star } from 'lucide-react-native';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { AppHeader } from '@/components/AppHeader';
import { PlaceArt } from '@/components/PlaceArt';
import { Screen } from '@/components/Screen';
import { Button } from '@/components/ui';
import { CommunityReviews } from '@/components/CommunityReviews';
import { getCategory } from '@/constants/categories';
import { colors } from '@/constants/theme';
import { formatDistance, haversineKm } from '@/utils/distance';
import { getLivePlace } from '@/services/live-places.service';
import { useLocation } from '@/hooks/useLocation';
import { GoogleAttribution } from '@/components/GoogleAttribution';
import { capture } from '@/services/analytics';

export default function PlaceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const validId = typeof id === 'string' && id.startsWith('google:');
  const [focused, setFocused] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  const location = useLocation();
  const result = useQuery({
    queryKey: ['google-place', id],
    queryFn: ({ signal }) => getLivePlace(id, signal),
    enabled: validId && focused,
    staleTime: 60000,
    gcTime: 300000,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const place = result.data;
  const viewedCategory = place?.categoryId;
  useEffect(() => {
    if (viewedCategory) capture('place_viewed', { category: viewedCategory });
  }, [id, viewedCategory]);
  const wide = useWindowDimensions().width >= 900;
  const back = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/explore'));

  if (validId && result.isPending)
    return (
      <View style={{ flex: 1 }}>
        <AppHeader />
        <ActivityIndicator
          accessibilityLabel="Cargando lugar"
          style={{ padding: 50 }}
          color={colors.primary}
        />
      </View>
    );
  if (!place)
    return (
      <View style={{ flex: 1 }}>
        <AppHeader />
        <Screen>
          <Text accessibilityRole="header" style={styles.title}>
            {result.error?.message ?? 'No encontramos este lugar.'}
          </Text>
          <Button onPress={() => router.replace('/(tabs)/explore')}>Volver a explorar</Button>
        </Screen>
      </View>
    );

  const category = getCategory(place.categoryId)!;
  return (
    <View style={{ flex: 1 }}>
      <AppHeader />
      <Screen>
        <Pressable accessibilityRole="button" onPress={back} style={styles.back}>
          <ArrowLeft size={17} color={colors.muted} />
          <Text style={styles.backText}>Volver a los lugares</Text>
        </Pressable>
        <GoogleAttribution place={place} />
        <View style={{ flexDirection: wide ? 'row' : 'column', gap: 28 }}>
          <View style={{ flex: 1, gap: 24 }}>
            <View style={styles.art}>
              <PlaceArt categoryId={place.categoryId} />
            </View>
            <View style={{ gap: 15 }}>
              <Text style={styles.category}>{category.singular.toUpperCase()}</Text>
              <Text accessibilityRole="header" style={styles.title}>
                {place.name}
              </Text>
              <View style={styles.rating}>
                <Star size={18} color="#AD7E34" fill="#E5AC5D" />
                <Text style={styles.ratingText}>
                  {place.reviewCount ? place.ratingAvg.toFixed(1) : 'Sin calificaciones'}
                </Text>
                <Text style={styles.muted}>{place.reviewCount} calificaciones en Google Maps</Text>
              </View>
              <Text style={styles.description}>{place.description}</Text>
              <View style={styles.tags}>
                {place.tags.map((tag) => (
                  <View key={tag} style={styles.tag}>
                    <Text style={styles.tagText}>{tag}</Text>
                  </View>
                ))}
              </View>
            </View>
            <View style={styles.card}>
              <CommunityReviews placeId={place.googlePlaceId} />
            </View>
          </View>
          <View style={[{ gap: 20 }, wide && { width: 320 }]}>
            <View style={styles.card}>
              <MapPin size={25} color={colors.primary} />
              <Text style={styles.cardTitle}>Dónde encontrarlo</Text>
              <Text style={styles.description}>{place.address}</Text>
              <>
                {location.coordinates ? (
                  <Text style={styles.distance}>
                    {formatDistance(haversineKm(location.coordinates, place.coordinates))} en línea
                    recta de tu ubicación
                  </Text>
                ) : null}
                <Text style={styles.note}>
                  Comprueba los horarios y la disponibilidad directamente con el establecimiento.
                </Text>
                {place.googleMapsUri ? (
                  <Button
                    secondary
                    onPress={() => {
                      void Linking.openURL(place.googleMapsUri!).catch(() => {});
                    }}
                  >
                    Ver en Google Maps
                  </Button>
                ) : null}
              </>
            </View>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>¿Por qué este lugar?</Text>
              <Text style={styles.description}>
                En la búsqueda recomendada, el orden tiene en cuenta la calidad de las opiniones,
                cuántas hay y la cercanía.
              </Text>
              <Button
                secondary
                onPress={() =>
                  router.push({
                    pathname: '/(tabs)/explore',
                    params: { category: place.categoryId, q: '' },
                  })
                }
              >
                Ver lugares similares
              </Button>
            </View>
          </View>
        </View>
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 36,
    alignSelf: 'flex-start',
  },
  backText: { color: colors.muted, fontSize: 12 },
  art: { borderRadius: 22, overflow: 'hidden' },
  category: { fontSize: 10, fontWeight: '700', letterSpacing: 1.3, color: colors.primary },
  title: { color: colors.ink, fontSize: 35, fontWeight: '800', letterSpacing: -1.1 },
  rating: { flexDirection: 'row', alignItems: 'center', gap: 7, flexWrap: 'wrap' },
  ratingText: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  muted: { fontSize: 12, color: colors.muted },
  description: { color: colors.muted, fontSize: 14, lineHeight: 25 },
  tags: { flexDirection: 'row', gap: 7, flexWrap: 'wrap' },
  tag: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8, backgroundColor: colors.mint },
  tagText: { color: colors.primary, fontSize: 11 },
  card: {
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 23,
    gap: 16,
  },
  author: { color: colors.ink, fontSize: 13, fontWeight: '600' },
  cardTitle: { fontSize: 17, fontWeight: '700', color: colors.ink },
  distance: { color: colors.primary, fontSize: 12, fontWeight: '600' },
  note: { color: colors.muted, fontSize: 11, lineHeight: 20 },
  reviewNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 15,
    backgroundColor: colors.mint,
    borderRadius: 12,
    marginTop: 8,
  },
});
