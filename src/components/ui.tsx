import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { colors } from '@/constants/theme';

export function Button({
  children,
  onPress,
  icon: Icon,
  secondary = false,
  loading = false,
  disabled = false,
  style,
}: {
  children: string;
  onPress: () => void;
  icon?: LucideIcon;
  secondary?: boolean;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        secondary && styles.secondary,
        { opacity: disabled || loading ? 0.55 : pressed ? 0.8 : 1 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={secondary ? colors.primary : '#fff'} />
      ) : Icon ? (
        <Icon size={18} color={secondary ? colors.primary : '#fff'} />
      ) : null}
      <Text style={[styles.buttonText, secondary && { color: colors.primary }]}>{children}</Text>
    </Pressable>
  );
}

export function Chip({
  children,
  selected = false,
  onPress,
  icon: Icon,
}: {
  children: string;
  selected?: boolean;
  onPress: () => void;
  icon?: LucideIcon;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.chip,
        selected && styles.chipSelected,
        pressed && { opacity: 0.7 },
      ]}
    >
      {Icon ? <Icon size={16} color={selected ? '#fff' : colors.muted} /> : null}
      <Text style={[styles.chipText, selected && { color: '#fff' }]}>{children}</Text>
    </Pressable>
  );
}

export function SectionTitle({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <View style={styles.sectionTitle}>
      <View style={{ flex: 1, gap: 6 }}>
        <Text accessibilityRole="header" style={styles.sectionHeading}>
          {title}
        </Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {action}
    </View>
  );
}

export const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    paddingHorizontal: 20,
    paddingVertical: 13,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: colors.primary,
  },
  buttonText: { fontSize: 14, fontWeight: '700', color: '#fff' },
  secondary: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 },
  chip: {
    minHeight: 42,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 24,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  chipSelected: { backgroundColor: colors.primaryDark, borderColor: colors.primaryDark },
  chipText: { fontSize: 13, fontWeight: '600', color: colors.muted },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    padding: 13,
    borderRadius: 12,
    backgroundColor: colors.mint,
  },
  noticeText: { fontSize: 12, lineHeight: 18, color: colors.primary, flex: 1 },
  sectionTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 20,
  },
  sectionHeading: { fontSize: 23, fontWeight: '700', color: colors.ink, letterSpacing: -0.6 },
  subtitle: { fontSize: 14, color: colors.muted, lineHeight: 22 },
});
