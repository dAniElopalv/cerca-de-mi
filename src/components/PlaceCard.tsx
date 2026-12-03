import { router } from 'expo-router';
import { ArrowUpRight, MapPin, Star } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '@/constants/theme';
import { getCategory } from '@/constants/categories';
import type { RankedPlace } from '@/types/place';
import { formatDistance } from '@/utils/distance';
import { PlaceArt } from './PlaceArt';
import { GoogleAttribution } from './GoogleAttribution';

export function PlaceCard({
  place,
  horizontal = false,
}: {
  place: RankedPlace;
  horizontal?: boolean;
}) {
  const category = getCategory(place.categoryId)!;
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`Ver ${place.name}, ${category.singular}, datos de Google Maps`}
      onPress={() => router.push({ pathname: '/place/[id]', params: { id: place.id } })}
      style={({ pressed }) => [
        styles.card,
        horizontal && styles.horizontal,
        pressed && { opacity: 0.82 },
      ]}
    >
      <PlaceArt categoryId={place.categoryId} small={horizontal} />
      <View style={[styles.body, horizontal && { flex: 1, paddingVertical: 14 }]}>
        <View style={styles.labelRow}>
          <Text style={styles.category}>{category.singular}</Text>
        </View>
        <Text style={styles.name} numberOfLines={1}>
          {place.name}
        </Text>
        <View style={styles.details}>
          <Star size={14} color="#AD7E34" fill="#E5AC5D" />
          <Text style={styles.rating}>
            {place.reviewCount > 0 ? place.ratingAvg.toFixed(1) : 'Sin calificaciones'}
          </Text>
          {place.reviewCount > 0 ? <Text style={styles.reviews}>({place.reviewCount})</Text> : null}
          <Text style={styles.separator}>·</Text>
          <MapPin size={13} color={colors.muted} />
          <Text style={styles.distance}>{formatDistance(place.distanceKm)}</Text>
        </View>
        <GoogleAttribution place={place} />
        {place.communityRating?.count ? (
          <Text style={{ color: colors.primary, fontSize: 12 }}>
            Cerca de Mí: {place.communityRating.average.toFixed(1)} ★ ·{' '}
            {place.communityRating.count} reseñas
          </Text>
        ) : null}
        {!horizontal ? (
          <View style={styles.bottom}>
            <Text style={styles.tag} numberOfLines={1}>
              {place.tags[0]}
            </Text>
            <ArrowUpRight size={17} color={colors.primary} />
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  horizontal: { flexDirection: 'row', alignItems: 'center' },
  body: { padding: 19, gap: 10 },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 5 },
  category: { color: colors.muted, fontSize: 11 },
  example: {
    color: colors.muted,
    fontSize: 9,
    backgroundColor: colors.background,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 5,
  },
  name: { color: colors.ink, fontSize: 18, fontWeight: '700', letterSpacing: -0.5 },
  details: { flexDirection: 'row', alignItems: 'center', gap: 4, flexWrap: 'wrap' },
  rating: { color: colors.ink, fontSize: 12, fontWeight: '700' },
  reviews: { color: colors.muted, fontSize: 11 },
  separator: { color: colors.muted, paddingHorizontal: 4 },
  distance: { color: colors.muted, fontSize: 11 },
  bottom: {
    marginTop: 5,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 7,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 13,
  },
  tag: { color: colors.muted, fontSize: 11, flex: 1 },
});
