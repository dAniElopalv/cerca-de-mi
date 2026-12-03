import { Link, usePathname } from 'expo-router';
import { MapPin, UserRound } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/constants/theme';
import { useAccount } from '@/auth/AccountProvider';

export function AppHeader() {
  const account = useAccount();
  const wide = useWindowDimensions().width >= 900;
  const pathname = usePathname();
  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <View style={[styles.row, { paddingHorizontal: wide ? 36 : 20 }]}>
        <Link href="/(tabs)/home" asChild>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="Cerca de Mí, inicio"
            style={styles.brand}
          >
            <View style={styles.logo}>
              <MapPin size={23} strokeWidth={2.2} color="#fff" />
            </View>
            <Text style={styles.brandName}>
              cerca de mí<Text style={{ color: '#A88955' }}>.</Text>
            </Text>
          </Pressable>
        </Link>
        {wide ? (
          <View style={styles.nav}>
            {[
              { href: '/(tabs)/home' as const, path: '/home', label: 'Descubrir' },
              { href: '/(tabs)/explore' as const, path: '/explore', label: 'Explorar lugares' },
            ].map((item) => (
              <Link href={item.href} key={item.path} asChild>
                <Pressable
                  accessibilityRole="link"
                  accessibilityState={{ selected: pathname === item.path }}
                  style={styles.navLink}
                >
                  <Text style={[styles.navText, pathname === item.path && styles.navActive]}>
                    {item.label}
                  </Text>
                  {pathname === item.path ? <View style={styles.navDot} /> : null}
                </Pressable>
              </Link>
            ))}
          </View>
        ) : null}
        <Link href={account.status === 'signed-in' ? '/(tabs)/profile' : '/sign-in'} asChild>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={account.status === 'signed-in' ? 'Mi perfil' : 'Iniciar sesión'}
            style={styles.profile}
          >
            <UserRound size={18} color={colors.primary} />
            {wide ? (
              <Text style={styles.profileText}>
                {account.status === 'signed-in' ? 'Mi perfil' : 'Iniciar sesión'}
              </Text>
            ) : null}
          </Pressable>
        </Link>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border },
  row: {
    height: 84,
    width: '100%',
    maxWidth: 1220,
    alignSelf: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1 },
  logo: {
    width: 39,
    height: 43,
    borderRadius: 14,
    backgroundColor: colors.primaryDark,
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandName: { fontSize: 23, fontWeight: '800', color: colors.ink, letterSpacing: -1.1 },
  nav: { flexDirection: 'row', gap: 34, alignSelf: 'stretch' },
  navLink: { justifyContent: 'center', alignItems: 'center', gap: 7, paddingTop: 8 },
  navText: { color: colors.muted, fontSize: 14, fontWeight: '500' },
  navActive: { color: colors.primary, fontWeight: '700' },
  navDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.primary },
  profile: {
    paddingHorizontal: 14,
    minHeight: 42,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  profileText: { color: colors.primary, fontSize: 13, fontWeight: '600' },
});
