import { useState } from 'react';
import { router } from 'expo-router';
import {
  ArrowRight,
  ArrowUpRight,
  Compass,
  MapPin,
  Search,
  ShieldCheck,
} from 'lucide-react-native';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { CategoryIcon } from '@/components/CategoryIcon';
import { LocationPrompt } from '@/components/LocationPrompt';
import { PlaceCard } from '@/components/PlaceCard';
import { Screen } from '@/components/Screen';
import { Button, SectionTitle } from '@/components/ui';
import { categories } from '@/constants/categories';
import { colors } from '@/constants/theme';
import { usePlaces } from '@/hooks/usePlaces';
import { useLocation } from '@/hooks/useLocation';
import { CommunityNotice } from '@/components/CommunityNotice';

export default function HomeScreen() {
  const [query, setQuery] = useState('');
  const results = usePlaces({});
  const location = useLocation();
  const wide = useWindowDimensions().width >= 900;
  const openSearch = () =>
    router.push({
      pathname: '/(tabs)/explore',
      params: { q: query.trim(), category: '' },
    });

  return (
    <Screen>
      <CommunityNotice
        error={results.communityError}
        retry={() => {
          void results.refreshCommunity();
        }}
      />
      <View style={[styles.hero, wide && styles.heroWide]}>
        <View style={[styles.heroCopy, wide && { flex: 1.15 }]}>
          <View style={styles.eyebrow}>
            <View style={styles.dot} />
            <Text style={styles.eyebrowText}>LOS MEJORES PLANES EMPIEZAN CERCA</Text>
          </View>
          <Text
            accessibilityRole="header"
            style={[styles.title, { fontSize: wide ? 52 : 36, lineHeight: wide ? 59 : 43 }]}
          >
            Tu próximo lugar{wide ? '\n' : ' '}favorito está{wide ? '\n' : ' '}
            <Text style={{ color: colors.primary }}>más cerca.</Text>
          </Text>
          <Text style={styles.description}>
            Un café para desconectar, una mesa para compartir o justo lo que necesitas. Descubre qué
            tiene tu barrio para ti.
          </Text>
          <View style={styles.searchBox}>
            <Search size={20} color={colors.muted} />
            <TextInput
              accessibilityLabel="Buscar lugares"
              placeholder="¿Qué te gustaría encontrar?"
              placeholderTextColor={colors.muted}
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={openSearch}
              returnKeyType="search"
              style={styles.searchInput}
              maxLength={120}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Buscar"
              onPress={openSearch}
              style={styles.searchButton}
            >
              <ArrowRight size={20} color="#fff" />
            </Pressable>
          </View>
          <View style={styles.location}>
            <MapPin size={14} color={colors.primary} />
            <Text style={styles.locationText}>Busca lugares reales al compartir tu ubicación</Text>
          </View>
        </View>
        <View style={[styles.heroMap, wide && { flex: 1 }]}>
          <LocationPrompt
            refreshing={results.isFetching}
            refresh={() => {
              void results.refetch();
            }}
          />
        </View>
      </View>
      <View>
        <SectionTitle
          title="¿Qué necesitas hoy?"
          subtitle="Elige una categoría y empieza a explorar."
        />
        <View style={styles.categoryGrid}>
          {categories.map((category) => (
            <Pressable
              key={category.id}
              accessibilityRole="link"
              accessibilityLabel={`Explorar ${category.name.toLowerCase()}`}
              onPress={() =>
                router.push({
                  pathname: '/(tabs)/explore',
                  params: {
                    category: category.id,
                    q: '',
                  },
                })
              }
              style={({ pressed }) => [
                styles.categoryCard,
                { width: wide ? '15.4%' : '48%', opacity: pressed ? 0.75 : 1 },
              ]}
            >
              <View style={[styles.categoryIcon, { backgroundColor: category.background }]}>
                <CategoryIcon
                  category={category.id}
                  color={category.color}
                  size={25}
                  strokeWidth={1.7}
                />
              </View>
              <Text style={styles.categoryName}>{category.name}</Text>
              <Text style={styles.categoryDescription}>{category.description}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      <View>
        <SectionTitle
          title="Descubrimientos cerca de ti"
          subtitle="Lugares reales ordenados por calificación y cercanía."
          action={
            wide ? (
              <Pressable
                accessibilityRole="link"
                onPress={() => router.push('/(tabs)/explore')}
                style={styles.textLink}
              >
                <Text style={styles.textLinkText}>Explorar todos</Text>
                <ArrowUpRight size={16} color={colors.primary} />
              </Pressable>
            ) : undefined
          }
        />
        {!location.coordinates ? (
          <Text style={styles.description}>
            Comparte tu ubicación para ver los lugares de tu zona.
          </Text>
        ) : results.isFetching ? (
          <ActivityIndicator
            color={colors.primary}
            accessibilityLabel="Buscando lugares cercanos"
          />
        ) : results.isError ? (
          <View style={{ gap: 16 }}>
            <Text accessibilityRole="alert" style={styles.description}>
              {results.error.message}
            </Text>
            <Button
              secondary
              onPress={() => {
                void results.refetch();
              }}
            >
              Volver a intentar
            </Button>
          </View>
        ) : !results.data.length ? (
          <Text style={styles.description}>
            No encontramos lugares en esta zona. Prueba otra categoría o actualiza tu ubicación.
          </Text>
        ) : null}
        <View style={[styles.featured, { flexDirection: wide ? 'row' : 'column' }]}>
          {results.data.slice(0, 3).map((place) => (
            <View key={place.id} style={wide ? { flex: 1 } : undefined}>
              <PlaceCard place={place} />
            </View>
          ))}
        </View>
        {!wide && results.data.length ? (
          <Button
            secondary
            icon={ArrowRight}
            onPress={() => router.push('/(tabs)/explore')}
            style={{ marginTop: 18 }}
          >
            Explorar todos los lugares
          </Button>
        ) : null}
      </View>
      <View style={[styles.values, { flexDirection: wide ? 'row' : 'column' }]}>
        <View style={styles.value}>
          <Compass size={24} color={colors.primary} />
          <View style={{ flex: 1, gap: 5 }}>
            <Text style={styles.valueTitle}>A tu ritmo, a tu alrededor</Text>
            <Text style={styles.valueText}>Explora por lo que necesitas, sin complicaciones.</Text>
          </View>
        </View>
        <View style={styles.value}>
          <ShieldCheck size={24} color={colors.primary} />
          <View style={{ flex: 1, gap: 5 }}>
            <Text style={styles.valueTitle}>Tú eliges cuándo compartir</Text>
            <Text style={styles.valueText}>El permiso de ubicación siempre está en tus manos.</Text>
          </View>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { gap: 28, paddingTop: 8 },
  heroWide: { flexDirection: 'row', alignItems: 'center', gap: 62, paddingVertical: 24 },
  heroCopy: { gap: 21 },
  heroMap: { gap: 0 },
  eyebrow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#83A48A' },
  eyebrowText: {
    color: colors.primary,
    fontSize: 9,
    letterSpacing: 1.8,
    fontWeight: '700',
    flexShrink: 1,
  },
  title: { color: colors.ink, fontWeight: '800', letterSpacing: -1.9 },
  description: { color: colors.muted, fontSize: 15, lineHeight: 25, maxWidth: 460 },
  searchBox: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#DBE3D7',
    padding: 8,
    paddingLeft: 17,
    borderRadius: 17,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchInput: { flex: 1, color: colors.ink, fontSize: 13, paddingVertical: 12, minWidth: 0 },
  searchButton: {
    width: 43,
    height: 43,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  location: { flexDirection: 'row', gap: 7, alignItems: 'center' },
  locationText: { color: colors.muted, fontSize: 11 },
  floatingCard: {
    marginHorizontal: 22,
    marginTop: -42,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: 17,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  floatingIcon: {
    width: 42,
    height: 42,
    backgroundColor: colors.mint,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingTitle: { fontSize: 12, lineHeight: 18, fontWeight: '700', color: colors.ink },
  floatingText: { fontSize: 10, lineHeight: 16, color: colors.muted },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  categoryCard: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 10,
    minHeight: 159,
  },
  categoryIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  categoryName: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  categoryDescription: { fontSize: 10, lineHeight: 16, color: colors.muted },
  featured: { gap: 18, marginTop: 18 },
  textLink: { flexDirection: 'row', gap: 5, alignItems: 'center', minHeight: 44 },
  textLinkText: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  values: { backgroundColor: '#EEF2EA', borderRadius: 20, padding: 26, gap: 28 },
  value: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 15 },
  valueTitle: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  valueText: { fontSize: 11, lineHeight: 18, color: colors.muted },
});
