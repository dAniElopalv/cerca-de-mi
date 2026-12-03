import { useState } from 'react';
import { router } from 'expo-router';
import {
  ChevronRight,
  Compass,
  FileText,
  LocateFixed,
  MessageSquare,
  ShieldCheck,
  UserRound,
  LogIn,
  LogOut,
} from 'lucide-react-native';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { Button, SectionTitle } from '@/components/ui';
import { colors } from '@/constants/theme';
import { feedbackUrl } from '@/config/env';
import { useLocation } from '@/hooks/useLocation';
import { useAccount } from '@/auth/AccountProvider';
import { useAuthAction } from '@/auth/useAuthAction';
import { AuthMessage } from '@/components/auth/AuthField';
import { CommunityProfile } from '@/components/CommunityProfile';

export default function ProfileScreen() {
  const account = useAccount();
  const signOutAction = useAuthAction();
  const location = useLocation();
  const [feedbackMessage, setFeedbackMessage] = useState('');

  async function openFeedback() {
    if (!feedbackUrl) {
      setFeedbackMessage(
        'El canal de comentarios no está disponible en este momento. Inténtalo más tarde.',
      );
      return;
    }
    try {
      await Linking.openURL(feedbackUrl);
    } catch {
      setFeedbackMessage('No pudimos abrir el canal de comentarios. Inténtalo más tarde.');
    }
  }

  return (
    <Screen>
      <View style={styles.intro}>
        <View style={styles.avatar}>
          <UserRound size={38} strokeWidth={1.5} color={colors.primary} />
        </View>
        <Text accessibilityRole="header" style={styles.title}>
          {account.user ? `Hola, ${account.user.name}.` : 'Tu barrio te espera.'}
        </Text>
        <Text style={styles.description}>
          {account.user
            ? account.user.email
            : 'Estás explorando como invitado. Inicia sesión o crea tu cuenta para tener tu propio perfil.'}
        </Text>
        {account.status === 'signed-in' ? (
          <>
            <Text style={styles.success}>Sesión iniciada</Text>
            <Button
              secondary
              icon={LogOut}
              loading={signOutAction.busy}
              onPress={() => {
                void signOutAction.run(account.signOut);
              }}
            >
              Cerrar sesión
            </Button>
            <AuthMessage>{signOutAction.error}</AuthMessage>
          </>
        ) : (
          <>
            <Button
              icon={LogIn}
              disabled={account.status === 'loading'}
              onPress={() => router.push('/sign-in')}
            >
              Iniciar sesión
            </Button>
            <Button
              secondary
              disabled={account.status === 'loading'}
              onPress={() => router.push('/sign-up')}
            >
              Crear mi cuenta
            </Button>
          </>
        )}
        <Button icon={Compass} onPress={() => router.push('/(tabs)/explore')}>
          Seguir explorando
        </Button>
      </View>
      {account.user ? <CommunityProfile /> : null}
      <View style={styles.card}>
        <SectionTitle title="Tu ubicación, tú decides" />
        <Text style={styles.body}>
          Al buscar lugares reales, tu ubicación se envía a Supabase y Google Maps para encontrar
          establecimientos cercanos.
        </Text>
        <Text style={styles.body}>
          La app conserva las coordenadas solo en memoria durante esta sesión, sin seguimiento en
          segundo plano. Puedes borrarlas junto con los resultados guardados temporalmente. Esto no
          revoca el permiso del navegador o del dispositivo.
        </Text>
        <Button
          secondary
          icon={LocateFixed}
          loading={location.status === 'loading'}
          onPress={() => {
            void location.request();
          }}
        >
          {location.coordinates ? 'Actualizar mi ubicación' : 'Obtener mi ubicación'}
        </Button>
        <Button secondary onPress={location.clear}>
          Borrar ubicación y resultados
        </Button>
        {location.status === 'granted' ? (
          <Text accessibilityLiveRegion="polite" style={styles.success}>
            Ubicación disponible para tus próximas búsquedas de lugares reales.
          </Text>
        ) : location.status === 'denied' ? (
          <Text accessibilityLiveRegion="polite" style={styles.body}>
            No se concedió el permiso. Puedes habilitarlo en los ajustes del navegador o del
            dispositivo para buscar lugares cercanos.
          </Text>
        ) : location.status === 'error' ? (
          <Text accessibilityLiveRegion="polite" style={styles.error}>
            No pudimos solicitar el permiso. En web necesitas un navegador compatible y una conexión
            segura.
          </Text>
        ) : null}
      </View>
      <View style={styles.card}>
        <SectionTitle title="Acerca de esta versión" />
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push('/legal/privacy')}
          style={styles.row}
        >
          <ShieldCheck size={20} color={colors.primary} />
          <View style={{ flex: 1, gap: 5 }}>
            <Text style={styles.rowTitle}>Privacidad</Text>
            <Text style={styles.rowSubtitle}>Ubicación y servicios utilizados</Text>
          </View>
          <ChevronRight size={17} color={colors.muted} />
        </Pressable>
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push('/legal/terms')}
          style={styles.row}
        >
          <FileText size={20} color={colors.primary} />
          <View style={{ flex: 1, gap: 5 }}>
            <Text style={styles.rowTitle}>Condiciones de uso</Text>
            <Text style={styles.rowSubtitle}>Uso del servicio y fuentes de información</Text>
          </View>
          <ChevronRight size={17} color={colors.muted} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            void openFeedback();
          }}
          style={styles.row}
        >
          <MessageSquare size={20} color={colors.primary} />
          <View style={{ flex: 1, gap: 5 }}>
            <Text style={styles.rowTitle}>Enviar comentarios</Text>
            <Text style={styles.rowSubtitle}>Ayúdanos a mejorar la experiencia</Text>
          </View>
          <ChevronRight size={17} color={colors.muted} />
        </Pressable>
        {feedbackMessage ? (
          <Text accessibilityLiveRegion="polite" style={styles.body}>
            {feedbackMessage}
          </Text>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { alignItems: 'center', gap: 19, paddingVertical: 18 },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 28,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -1,
    textAlign: 'center',
  },
  description: {
    fontSize: 14,
    lineHeight: 24,
    color: colors.muted,
    textAlign: 'center',
    maxWidth: 460,
  },
  card: {
    width: '100%',
    maxWidth: 730,
    alignSelf: 'center',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: 24,
    gap: 15,
  },
  body: { color: colors.muted, fontSize: 13, lineHeight: 23 },
  success: { color: colors.primary, fontSize: 13, lineHeight: 22 },
  error: { color: colors.error, fontSize: 13, lineHeight: 22 },
  row: {
    minHeight: 72,
    flexDirection: 'row',
    gap: 14,
    alignItems: 'center',
    paddingVertical: 15,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  rowTitle: { fontSize: 14, fontWeight: '600', color: colors.ink },
  rowSubtitle: { color: colors.muted, fontSize: 11 },
});
