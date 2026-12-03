import { useEffect, useState } from 'react';
import { APIProvider, AdvancedMarker, Map, Pin, useMap } from '@vis.gl/react-google-maps';
import { router } from 'expo-router';
import { googleMapsWebKey } from '@/config/env';
import type { LiveMapProps } from './LiveMap';

function Center({ origin }: Pick<LiveMapProps, 'origin'>) {
  const map = useMap();
  useEffect(() => {
    map?.panTo({ lat: origin.latitude, lng: origin.longitude });
  }, [map, origin.latitude, origin.longitude]);
  return null;
}

export function LiveMap({ origin, places }: LiveMapProps) {
  const [error, setError] = useState(false);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const mapsWindow = window as Window & { gm_authFailure?: () => void };
    const previous = mapsWindow.gm_authFailure;
    const failed = () => setError(true);
    mapsWindow.gm_authFailure = failed;
    return () => {
      if (mapsWindow.gm_authFailure === failed) mapsWindow.gm_authFailure = previous;
    };
  }, []);
  useEffect(() => {
    if (loaded) return;
    const timer = setTimeout(() => setError(true), 20000);
    return () => clearTimeout(timer);
  }, [loaded]);
  if (!googleMapsWebKey) return <p>Falta la clave del mapa web. Puedes seguir usando la lista.</p>;
  if (error)
    return (
      <p role="alert">
        No pudimos cargar el mapa. Revisa la conexión y que la clave permita Maps JavaScript API y
        este sitio web. La lista sigue disponible.
      </p>
    );
  return (
    <APIProvider
      apiKey={googleMapsWebKey}
      language="es"
      onLoad={() => {
        setLoaded(true);
        setError(false);
      }}
      onError={() => setError(true)}
    >
      {!loaded ? <p role="status">Cargando mapa…</p> : null}
      <Map
        style={{ height: 430, width: '100%' }}
        defaultCenter={{ lat: origin.latitude, lng: origin.longitude }}
        defaultZoom={15}
        mapId="DEMO_MAP_ID"
        gestureHandling="cooperative"
        disableDefaultUI={false}
      >
        <Center origin={origin} />
        <AdvancedMarker
          position={{ lat: origin.latitude, lng: origin.longitude }}
          title="Tu ubicación para esta búsqueda"
        >
          <Pin background="#235C48" borderColor="#173F35" glyphColor="#fff" />
        </AdvancedMarker>
        {places.map((place) => (
          <AdvancedMarker
            key={place.id}
            position={{ lat: place.coordinates.latitude, lng: place.coordinates.longitude }}
            title={place.name}
            onClick={() => router.push({ pathname: '/place/[id]', params: { id: place.id } })}
          />
        ))}
      </Map>
    </APIProvider>
  );
}
