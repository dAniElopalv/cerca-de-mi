import type { ReactNode } from 'react';
import Constants from 'expo-constants';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { colors } from '@/constants/theme';

export function Screen({ children }: { children: ReactNode }) {
  const wide = useWindowDimensions().width >= 900;
  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <View style={[styles.content, { paddingHorizontal: wide ? 36 : 20 }]}>{children}</View>
      <View style={styles.footer}>
        <Text style={styles.footerText}>Cerca de Mí · Un buen lugar para empezar.</Text>
        <Text style={styles.footerNote}>
          Versión {Constants.expoConfig?.version ?? 'en desarrollo'}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.background },
  container: { flexGrow: 1 },
  content: {
    width: '100%',
    maxWidth: 1220,
    alignSelf: 'center',
    paddingTop: 28,
    paddingBottom: 48,
    gap: 32,
    flex: 1,
  },
  footer: {
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 5,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  footerText: { color: colors.muted, fontSize: 12 },
  footerNote: { color: colors.muted, fontSize: 11 },
});
