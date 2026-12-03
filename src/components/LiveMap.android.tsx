import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Text, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Button } from './ui';
import { colors } from '@/constants/theme';
import type { LiveMapProps } from './LiveMap';

export function LiveMap({ origin, places }: LiveMapProps) {
  const map = useRef<MapView>(null);
  const [ready, setReady] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [timeout, setTimeoutReached] = useState(false);
  const configured =
    Constants.expoConfig?.extra?.mapsAndroidConfigured === true ||
    Constants.appOwnership === 'expo';
  const coordinates = useMemo(
    () => [origin, ...places.map((place) => place.coordinates)],
    [origin, places],
  );
  useEffect(() => {
    if (!ready) return;
    map.current?.fitToCoordinates(coordinates, {
      edgePadding: { top: 55, bottom: 55, left: 45, right: 45 },
      animated: true,
    });
  }, [coordinates, ready]);
  useEffect(() => {
    if (loaded || !configured) return;
    const timer = setTimeout(() => setTimeoutReached(true), 20000);
    return () => clearTimeout(timer);
  }, [loaded, configured]);
  return (
    <View style={{ gap: 12 }}>
      {configured ? (
        <View style={{ height: 430, borderRadius: 16, overflow: 'hidden' }}>
          <MapView
            ref={map}
            provider={PROVIDER_GOOGLE}
            style={{ flex: 1 }}
            initialRegion={{ ...origin, latitudeDelta: 0.04, longitudeDelta: 0.04 }}
            onMapReady={() => setReady(true)}
            onMapLoaded={() => {
              setLoaded(true);
              setTimeoutReached(false);
            }}
            showsUserLocation={false}
            showsMyLocationButton={false}
            toolbarEnabled={false}
            accessibilityLabel="Mapa de lugares cercanos"
            loadingEnabled
          >
            <Marker
              coordinate={origin}
              title="Tu ubicación para esta búsqueda"
              pinColor={colors.primary}
            />
            {places.map((place) => (
              <Marker
                key={place.id}
                coordinate={place.coordinates}
                title={place.name}
                description="Toca esta ventana para ver el lugar"
                onCalloutPress={() =>
                  router.push({ pathname: '/place/[id]', params: { id: place.id } })
                }
              />
            ))}
          </MapView>
          {!loaded && !timeout ? (
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: 12,
                alignSelf: 'center',
                backgroundColor: colors.surface,
                padding: 10,
                borderRadius: 12,
                flexDirection: 'row',
                gap: 8,
              }}
            >
              <ActivityIndicator color={colors.primary} />
              <Text>Cargando mapa…</Text>
            </View>
          ) : null}
        </View>
      ) : (
        <Text style={{ color: colors.muted }}>
          Falta configurar la clave de Maps para Android en esta versión.
        </Text>
      )}
      {timeout ? (
        <Text accessibilityRole="alert" style={{ color: colors.muted, lineHeight: 21 }}>
          El mapa está tardando en cargar. Revisa tu conexión; si persiste, comprueba la
          configuración de Maps para Android. Puedes seguir usando la lista.
        </Text>
      ) : null}
      <Button
        secondary
        onPress={() => {
          void Linking.openURL(
            `https://www.google.com/maps/search/?api=1&query=${origin.latitude},${origin.longitude}`,
          ).catch(() => setTimeoutReached(true));
        }}
      >
        Abrir en Google Maps
      </Button>
    </View>
  );
}
