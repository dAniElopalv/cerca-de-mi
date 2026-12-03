import { Link, router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { colors } from '@/constants/theme';
import { Button } from '@/components/ui';

export function AuthLinks({ register = false }: { register?: boolean }) {
  return (
    <View style={{ gap: 20, alignItems: 'stretch' }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5, justifyContent: 'center' }}>
        <Text style={{ color: colors.muted, fontSize: 13 }}>
          {register ? '¿Ya tienes una cuenta?' : '¿Primera vez por aquí?'}
        </Text>
        <Link href={register ? '/sign-in' : '/sign-up'} asChild>
          <Pressable accessibilityRole="link">
            <Text style={{ color: colors.primary, fontSize: 13, fontWeight: '700' }}>
              {register ? 'Inicia sesión' : 'Crea tu cuenta'}
            </Text>
          </Pressable>
        </Link>
      </View>
      <Button secondary onPress={() => router.replace('/(tabs)/home')}>
        Explorar como invitado
      </Button>
    </View>
  );
}
