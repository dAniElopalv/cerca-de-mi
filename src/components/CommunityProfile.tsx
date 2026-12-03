import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ActivityIndicator, Image, Text, TextInput, View } from 'react-native';
import { Camera, ImagePlus, UserRound } from 'lucide-react-native';
import { useProfile, requireCommunity } from '@/hooks/useCommunity';
import { useCommunityClient } from '@/services/supabase';
import { photoUrl, saveAvatar, saveProfile, type Profile } from '@/services/community.service';
import { pickPhoto, type PhotoSource } from '@/services/media';
import { capture } from '@/services/analytics';
import { colors } from '@/constants/theme';
import { Button, SectionTitle } from './ui';

function AvatarPicker({ profile }: { profile: Profile }) {
  const client = useCommunityClient();
  const cache = useQueryClient();
  const mutation = useMutation({
    mutationFn: async (source: PhotoSource) => {
      const photo = await pickPhoto(source, 'avatar');
      if (!photo) return null;
      await saveAvatar(requireCommunity(client), profile.user_id, photo);
      return source;
    },
    onSuccess: async (source) => {
      if (!source) return;
      capture('avatar_updated', { source });
      await cache.invalidateQueries({ queryKey: ['community'] });
    },
  });
  const uri =
    client && profile.avatar_path ? photoUrl(client, 'avatars', profile.avatar_path) : null;
  return (
    <View style={{ gap: 12, alignItems: 'center' }}>
      {uri ? (
        <Image
          source={{ uri }}
          accessibilityLabel="Tu foto de perfil"
          style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: colors.mint }}
        />
      ) : (
        <View
          accessibilityLabel="Sin foto de perfil"
          style={{
            width: 96,
            height: 96,
            borderRadius: 48,
            backgroundColor: colors.mint,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <UserRound size={40} color={colors.primary} />
        </View>
      )}
      <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
        <Button
          secondary
          icon={Camera}
          loading={mutation.isPending && mutation.variables === 'camera'}
          disabled={mutation.isPending}
          onPress={() => mutation.mutate('camera')}
        >
          Tomar foto
        </Button>
        <Button
          secondary
          icon={ImagePlus}
          loading={mutation.isPending && mutation.variables === 'library'}
          disabled={mutation.isPending}
          onPress={() => mutation.mutate('library')}
        >
          Elegir de galería
        </Button>
      </View>
      {mutation.error ? (
        <Text accessibilityRole="alert" style={{ color: colors.error, textAlign: 'center' }}>
          {mutation.error.message}
        </Text>
      ) : null}
    </View>
  );
}

function ProfileForm({ profile }: { profile: Profile }) {
  const [name, setName] = useState(profile.display_name);
  const [saved, setSaved] = useState(false);
  const client = useCommunityClient();
  const cache = useQueryClient();
  const mutation = useMutation({
    mutationFn: () => saveProfile(requireCommunity(client), profile.user_id, name),
    onSuccess: async () => {
      setSaved(true);
      await cache.invalidateQueries({ queryKey: ['community'] });
    },
  });
  return (
    <View style={{ gap: 14 }}>
      <Text style={{ color: colors.ink }}>Nombre público</Text>
      <TextInput
        accessibilityLabel="Nombre público"
        value={name}
        maxLength={60}
        editable={!mutation.isPending}
        autoCapitalize="words"
        onChangeText={(value) => {
          setName(value);
          setSaved(false);
          mutation.reset();
        }}
        style={{
          borderColor: colors.border,
          borderWidth: 1,
          borderRadius: 12,
          padding: 14,
          color: colors.ink,
          backgroundColor: colors.background,
        }}
      />
      <Text style={{ color: colors.muted, lineHeight: 21 }}>
        Este nombre aparece junto a tus reseñas. Tu correo no se muestra a otros usuarios.
      </Text>
      <Button loading={mutation.isPending} onPress={() => mutation.mutate()}>
        Guardar nombre público
      </Button>
      {mutation.error ? (
        <Text accessibilityRole="alert" style={{ color: colors.error }}>
          {mutation.error.message}
        </Text>
      ) : null}
      {saved ? (
        <Text accessibilityLiveRegion="polite" style={{ color: colors.primary }}>
          Nombre guardado.
        </Text>
      ) : null}
    </View>
  );
}

export function CommunityProfile() {
  const profile = useProfile();
  return (
    <View
      style={{
        padding: 24,
        gap: 16,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 20,
        backgroundColor: colors.surface,
        width: '100%',
        maxWidth: 730,
        alignSelf: 'center',
      }}
    >
      <SectionTitle title="Tu perfil en la comunidad" />
      {!profile.configured ? (
        <Text style={{ color: colors.muted }}>
          La conexión con la comunidad todavía no está configurada.
        </Text>
      ) : null}
      {profile.configured && profile.isPending ? (
        <ActivityIndicator color={colors.primary} accessibilityLabel="Cargando perfil" />
      ) : null}
      {profile.error ? (
        <>
          <Text accessibilityRole="alert" style={{ color: colors.error }}>
            {profile.error.message}
          </Text>
          <Button
            secondary
            onPress={() => {
              void profile.refetch();
            }}
          >
            Reintentar
          </Button>
        </>
      ) : null}
      {profile.data ? <AvatarPicker profile={profile.data} /> : null}
      {profile.data ? <ProfileForm key={profile.data.user_id} profile={profile.data} /> : null}
    </View>
  );
}
