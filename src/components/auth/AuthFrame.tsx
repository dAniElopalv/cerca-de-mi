import type { ReactNode } from 'react';
import { Link } from 'expo-router';
import { ArrowUpRight, Compass, MapPin, ShieldCheck } from 'lucide-react-native';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/constants/theme';

export function AuthFrame({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  const wide = useWindowDimensions().width >= 900;
  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
          <View style={[styles.layout, wide && styles.wide]}>
            <View style={[styles.story, wide && styles.storyWide]}>
              <Link href="/(tabs)/home" asChild>
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel="Cerca de Mí, explorar lugares"
                  style={styles.brand}
                >
                  <View style={styles.logo}>
                    <MapPin size={25} color="#fff" />
                  </View>
                  <Text style={styles.brandName}>
                    cerca de mí<Text style={{ color: colors.accent }}>.</Text>
                  </Text>
                </Pressable>
              </Link>
              {wide ? (
                <>
                  <View style={styles.compass}>
                    <Compass size={84} strokeWidth={1} color={colors.primary} />
                  </View>
                  <Text style={styles.eyebrow}>UN BUEN LUGAR PARA EMPEZAR</Text>
                  <Text style={styles.headline}>Lo mejor de tu zona,{`\n`}más cerca de ti.</Text>
                  <Text style={styles.storyText}>
                    Descubre un café para la tarde, un nuevo restaurante o ese lugar que necesitas
                    hoy.
                  </Text>
                  <View style={styles.feature}>
                    <MapPin size={19} color={colors.primary} />
                    <Text style={styles.featureText}>Lugares reales, a tu alrededor</Text>
                  </View>
                  <View style={styles.feature}>
                    <ShieldCheck size={19} color={colors.primary} />
                    <Text style={styles.featureText}>Tu ubicación, tú decides</Text>
                  </View>
                  <Link href="/(tabs)/explore" asChild>
                    <Pressable accessibilityRole="link" style={styles.feature}>
                      <Text style={styles.exploreText}>Echar un vistazo a los lugares</Text>
                      <ArrowUpRight size={17} color={colors.primary} />
                    </Pressable>
                  </Link>
                </>
              ) : null}
            </View>
            <View style={styles.cardColumn}>
              <View style={styles.card}>
                <Text style={styles.eyebrow}>TU CUENTA</Text>
                <Text accessibilityRole="header" style={styles.title}>
                  {title}
                </Text>
                <Text style={styles.description}>{description}</Text>
                <View style={styles.form}>{children}</View>
              </View>
              <View style={styles.legal}>
                <Link href="/legal/privacy" asChild>
                  <Pressable accessibilityRole="link">
                    <Text style={styles.legalText}>Privacidad</Text>
                  </Pressable>
                </Link>
                <Text style={styles.legalText}>·</Text>
                <Link href="/legal/terms" asChild>
                  <Pressable accessibilityRole="link">
                    <Text style={styles.legalText}>Condiciones de uso</Text>
                  </Pressable>
                </Link>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { flexGrow: 1, justifyContent: 'center', paddingVertical: 32, paddingHorizontal: 20 },
  layout: { width: '100%', maxWidth: 1100, alignSelf: 'center', gap: 32 },
  wide: { flexDirection: 'row', alignItems: 'center', gap: 72 },
  story: { alignItems: 'center' },
  storyWide: { flex: 1, alignItems: 'flex-start', gap: 20, paddingVertical: 20 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: {
    width: 42,
    height: 46,
    borderRadius: 15,
    backgroundColor: colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: { fontSize: 27, letterSpacing: -1.3, fontWeight: '800', color: colors.ink },
  compass: {
    width: 140,
    height: 140,
    backgroundColor: colors.mint,
    borderRadius: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 30,
    marginBottom: 8,
    transform: [{ rotate: '-8deg' }],
  },
  eyebrow: { fontSize: 10, fontWeight: '800', letterSpacing: 1.6, color: colors.primary },
  headline: {
    fontSize: 44,
    lineHeight: 51,
    fontWeight: '800',
    letterSpacing: -1.8,
    color: colors.ink,
  },
  storyText: { maxWidth: 375, fontSize: 15, lineHeight: 26, color: colors.muted, marginBottom: 8 },
  feature: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 28 },
  featureText: { color: colors.ink, fontSize: 13 },
  exploreText: { fontSize: 13, color: colors.primary, fontWeight: '700' },
  cardColumn: { flex: 1, width: '100%', maxWidth: 470, alignSelf: 'center', gap: 22 },
  card: {
    backgroundColor: colors.surface,
    padding: 26,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  title: { fontSize: 30, fontWeight: '800', color: colors.ink, letterSpacing: -0.8 },
  description: { color: colors.muted, fontSize: 14, lineHeight: 23 },
  form: { gap: 18, marginTop: 12 },
  legal: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 10 },
  legalText: { fontSize: 11, color: colors.muted, paddingVertical: 6 },
});
