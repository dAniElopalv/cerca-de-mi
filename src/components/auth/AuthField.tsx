import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { colors } from '@/constants/theme';

export function AuthField({
  label,
  password = false,
  ...props
}: TextInputProps & { label: string; password?: boolean }) {
  const [visible, setVisible] = useState(false);
  return (
    <View style={styles.group}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        <TextInput
          {...props}
          accessibilityLabel={label}
          autoCapitalize="none"
          autoCorrect={false}
          placeholderTextColor={colors.muted}
          secureTextEntry={password && !visible}
          style={[styles.input, props.style]}
        />
        {password ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            onPress={() => setVisible(!visible)}
            style={styles.eye}
          >
            {visible ? (
              <EyeOff size={19} color={colors.muted} />
            ) : (
              <Eye size={19} color={colors.muted} />
            )}
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

export function AuthMessage({
  children,
  success = false,
}: {
  children: string;
  success?: boolean;
}) {
  if (!children) return null;
  return (
    <Text
      accessibilityRole={success ? undefined : 'alert'}
      accessibilityLiveRegion="polite"
      style={[styles.message, success && styles.success]}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  group: { gap: 8 },
  label: { color: colors.ink, fontSize: 13, fontWeight: '600' },
  row: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 13,
    backgroundColor: colors.background,
    alignItems: 'center',
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 50,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: colors.ink,
    fontSize: 15,
  },
  eye: { minWidth: 46, minHeight: 50, justifyContent: 'center', alignItems: 'center' },
  message: { color: colors.error, fontSize: 13, lineHeight: 21 },
  success: { color: colors.primary },
});
