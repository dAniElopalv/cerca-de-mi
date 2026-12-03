import { router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { AppHeader } from './AppHeader';
import { Screen } from './Screen';
import { colors } from '@/constants/theme';

export function LegalPage({
  title,
  sections,
}: {
  title: string;
  sections: { title: string; body: string; links?: { label: string; url: string }[] }[];
}) {
  return (
    <View style={{ flex: 1 }}>
      <AppHeader />
      <Screen>
        <Pressable
          accessibilityRole="link"
          onPress={() => router.replace('/(tabs)/profile')}
          style={styles.back}
        >
          <ArrowLeft size={17} color={colors.muted} />
          <Text style={styles.backText}>Volver a mi perfil</Text>
        </Pressable>
        <View style={styles.article}>
          <Text accessibilityRole="header" style={styles.title}>
            {title}
          </Text>
          {sections.map((section) => (
            <View key={section.title} style={{ gap: 10 }}>
              <Text accessibilityRole="header" style={styles.section}>
                {section.title}
              </Text>
              <Text style={styles.body}>{section.body}</Text>
              {section.links?.map((link) => (
                <Pressable
                  key={link.url}
                  accessibilityRole="link"
                  onPress={() => {
                    void Linking.openURL(link.url).catch(() => {});
                  }}
                >
                  <Text
                    style={[
                      styles.body,
                      { color: colors.primary, textDecorationLine: 'underline' },
                    ]}
                  >
                    {link.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          ))}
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
    minHeight: 40,
    alignSelf: 'flex-start',
  },
  backText: { color: colors.muted, fontSize: 12 },
  article: { maxWidth: 760, width: '100%', alignSelf: 'center', gap: 28, paddingBottom: 30 },
  title: { fontSize: 34, fontWeight: '800', letterSpacing: -1, color: colors.ink },
  section: { fontSize: 20, fontWeight: '700', color: colors.ink },
  body: { fontSize: 14, lineHeight: 26, color: colors.muted },
});
