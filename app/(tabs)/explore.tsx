import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { ArrowLeft, List, Map, MapPin, Search, SearchX, X } from 'lucide-react-native';
import { LocationPrompt } from '@/components/LocationPrompt';
import { LiveMap } from '@/components/LiveMap';
import { PlaceCard } from '@/components/PlaceCard';
import { Screen } from '@/components/Screen';
import { Button, Chip } from '@/components/ui';
import { categories, getCategory } from '@/constants/categories';
import { colors } from '@/constants/theme';
import { usePlaces } from '@/hooks/usePlaces';
import { useLocation } from '@/hooks/useLocation';
import type { SortOrder } from '@/types/place';
import { CommunityNotice } from '@/components/CommunityNotice';
import { capture } from '@/services/analytics';

export default function ExploreScreen() {
  const params = useLocalSearchParams<{ category?: string; q?: string }>();
  const location = useLocation();
  const category = getCategory(params.category);
  const query = typeof params.q === 'string' ? params.q : '';
  const [sort, setSort] = useState<SortOrder>('recommended');
  const [showMap, setShowMap] = useState(false);
  const wide = useWindowDimensions().width >= 900;
  const {
    data: places = [],
    isPending,
    isError,
    error,
    isFetching,
    refetch,
    communityError,
    refreshCommunity,
  } = usePlaces({ category: category?.id, query, sort });

  function resetFilters() {
    router.setParams({ category: '', q: '' });
    setSort('recommended');
  }

  return (
    <Screen>
      <CommunityNotice
        error={communityError}
        retry={() => {
          void refreshCommunity();
        }}
      />
      <View style={{ gap: 15 }}>
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push('/(tabs)/home')}
          style={styles.back}
        >
          <ArrowLeft size={16} color={colors.muted} />
          <Text style={styles.backText}>Volver a descubrir</Text>
        </Pressable>
        <Text accessibilityRole="header" style={styles.title}>
          {category ? category.name : 'Encuentra tu siguiente lugar'}
          <Text style={{ color: colors.primary }}>.</Text>
        </Text>
        <Text style={styles.subtitle}>Descubre lugares reales cerca de tu ubicación.</Text>
      </View>
      <LocationPrompt
        refreshing={isFetching}
        refresh={() => {
          void refetch();
        }}
      />
      <View style={{ gap: 18 }}>
        <View style={styles.searchBox}>
          <Search size={19} color={colors.muted} />
          <TextInput
            accessibilityLabel="Filtrar los lugares encontrados"
            placeholder="Filtra los resultados por nombre o tipo"
            placeholderTextColor={colors.muted}
            value={query}
            onChangeText={(q) => router.setParams({ q })}
            style={styles.input}
            maxLength={120}
            returnKeyType="search"
            onSubmitEditing={() =>
              capture('search_performed', {
                query_length: query.trim().length,
                category: category?.id ?? 'all',
              })
            }
          />
          {query ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Limpiar búsqueda"
              onPress={() => router.setParams({ q: '' })}
              style={styles.clear}
            >
              <X size={18} color={colors.muted} />
            </Pressable>
          ) : null}
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          <Chip selected={!category} onPress={() => router.setParams({ category: '' })}>
            Todas
          </Chip>
          {categories.map((item) => (
            <Chip
              key={item.id}
              selected={category?.id === item.id}
              onPress={() => router.setParams({ category: item.id })}
            >
              {item.name}
            </Chip>
          ))}
        </ScrollView>
      </View>
      <View style={{ gap: 18 }}>
        <View style={styles.toolbar}>
          <View style={{ gap: 6 }}>
            <Text style={styles.count}>
              {places.length} {places.length === 1 ? 'lugar' : 'lugares'}
              {' encontrados'}
            </Text>
            <View style={styles.area}>
              <MapPin size={13} color={colors.muted} />
              <Text style={styles.areaText}>Hasta 2 km de tu ubicación</Text>
            </View>
          </View>
          <View style={styles.toggle}>
            <Chip selected={!showMap} onPress={() => setShowMap(false)} icon={List}>
              Lista
            </Chip>
            <Chip selected={showMap} onPress={() => setShowMap(true)} icon={Map}>
              Vista mapa
            </Chip>
          </View>
        </View>
        <Text style={styles.helper}>
          Distancias en línea recta. El filtro de texto y el orden se aplican a los resultados
          recibidos. Cambiar la categoría realiza una nueva consulta.
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, alignItems: 'center' }}
        >
          <Text style={styles.sortLabel}>Ordenar por</Text>
          {(
            [
              { value: 'recommended', label: 'Recomendados' },
              { value: 'distance', label: 'Más cercanos' },
              { value: 'rating', label: 'Mejor calificados' },
            ] as const
          ).map((option) => (
            <Chip
              key={option.value}
              selected={sort === option.value}
              onPress={() => setSort(option.value)}
            >
              {option.label}
            </Chip>
          ))}
        </ScrollView>
        <View
          style={{
            flexDirection: wide ? 'row' : 'column-reverse',
            gap: 24,
            alignItems: 'flex-start',
          }}
        >
          <View style={{ flex: 1, gap: 12, width: '100%' }}>
            {!location.coordinates ? (
              <View style={styles.empty}>
                <MapPin size={32} color={colors.primary} />
                <Text style={styles.emptyTitle}>Empieza por tu ubicación</Text>
                <Text style={styles.emptyText}>
                  Usa el botón de arriba para encontrar lugares reales cerca de ti.
                </Text>
              </View>
            ) : isPending || isFetching ? (
              <ActivityIndicator
                style={{ padding: 40 }}
                color={colors.primary}
                accessibilityLabel="Cargando lugares"
              />
            ) : isError ? (
              <View style={styles.empty}>
                <Text style={styles.emptyTitle}>No pudimos cargar los lugares</Text>
                <Text accessibilityRole="alert" style={styles.subtitle}>
                  {error?.message ?? 'Inténtalo de nuevo para continuar explorando.'}
                </Text>
                <Button
                  onPress={() => {
                    void refetch();
                  }}
                >
                  Volver a intentar
                </Button>
              </View>
            ) : places.length ? (
              places.map((place) => <PlaceCard key={place.id} place={place} horizontal />)
            ) : (
              <View style={styles.empty}>
                <SearchX size={36} color={colors.muted} />
                <Text accessibilityRole="header" style={styles.emptyTitle}>
                  Todavía no encontramos ese lugar
                </Text>
                <Text style={styles.emptyText}>
                  Prueba con otro nombre o explora todas las categorías.
                </Text>
                <Button secondary onPress={resetFilters}>
                  Ver todos los lugares
                </Button>
              </View>
            )}
          </View>
          {showMap ? (
            <View style={[{ gap: 12, width: '100%' }, wide && { flex: 0.85, width: undefined }]}>
              {location.coordinates ? (
                <LiveMap origin={location.coordinates} places={places} />
              ) : (
                <Text style={styles.subtitle}>Comparte tu ubicación para ver el mapa.</Text>
              )}
              <Text style={styles.mapNote}>
                Toca un marcador para ver el detalle. Mover el mapa no busca otra zona.
              </Text>
            </View>
          ) : null}
        </View>
        <View style={styles.rankingNote}>
          <Text style={styles.rankingTitle}>¿Por qué aparece primero?</Text>
          <Text style={styles.helper}>
            Los recomendados combinan la calificación, la cantidad de opiniones y la distancia. Así,
            una sola reseña no pesa lo mismo que muchas buenas experiencias.
            {
              ' Se usan las calificaciones de Cerca de Mí cuando hay reseñas de nuestra comunidad. En lugares sin reseñas propias se usan las calificaciones de Google Maps. Cada fuente se muestra por separado.'
            }
          </Text>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    alignSelf: 'flex-start',
    minHeight: 36,
  },
  backText: { fontSize: 12, color: colors.muted },
  title: {
    fontSize: 34,
    lineHeight: 42,
    fontWeight: '800',
    letterSpacing: -1.3,
    color: colors.ink,
  },
  subtitle: { color: colors.muted, fontSize: 14, lineHeight: 22 },
  searchBox: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 15,
    paddingLeft: 17,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  input: { flex: 1, minWidth: 0, paddingVertical: 18, fontSize: 13, color: colors.ink },
  clear: { padding: 15 },
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 15,
  },
  count: { color: colors.ink, fontSize: 17, fontWeight: '700' },
  area: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  areaText: { color: colors.muted, fontSize: 11 },
  toggle: { flexDirection: 'row', gap: 6 },
  helper: { fontSize: 11, lineHeight: 19, color: colors.muted },
  sortLabel: { fontSize: 11, color: colors.muted, marginRight: 5 },
  empty: {
    alignItems: 'center',
    paddingVertical: 42,
    paddingHorizontal: 20,
    gap: 18,
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderColor: colors.border,
    borderWidth: 1,
  },
  emptyTitle: { color: colors.ink, fontSize: 20, fontWeight: '700', textAlign: 'center' },
  emptyText: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 22,
    textAlign: 'center',
    maxWidth: 350,
  },
  mapNote: { color: colors.muted, fontSize: 11, lineHeight: 18, paddingHorizontal: 5 },
  rankingNote: { padding: 20, borderRadius: 16, backgroundColor: colors.mint, gap: 8 },
  rankingTitle: { color: colors.primary, fontSize: 13, fontWeight: '700' },
});
