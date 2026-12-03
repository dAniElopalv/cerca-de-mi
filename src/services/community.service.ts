import type { CommunityClient } from './supabase';
import {
  communityError,
  initialDisplayName,
  photoPath,
  validateDisplayName,
  validateGooglePlaceId,
  validateReview,
} from './community.validation';
import type { Database } from '@/types/database';

export type Profile = Database['public']['Tables']['profiles']['Row'];
export type Review = Database['public']['Tables']['reviews']['Row'] & {
  profiles: { display_name: string } | null;
};
const reviewColumns =
  'id,google_place_id,user_id,rating,comment,photo_path,created_at,updated_at,profiles(display_name)' as const;
export const reviewPageSize = 20;
export type PhotoBucket = 'avatars' | 'review-photos';
export type PhotoAsset = { uri: string; mimeType?: string | null };

export async function uploadPhoto(
  client: CommunityClient,
  bucket: PhotoBucket,
  userId: string,
  asset: PhotoAsset,
) {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const { path, contentType } = photoPath(userId, asset.mimeType, id);
  let body: ArrayBuffer;
  try {
    body = await (await fetch(asset.uri)).arrayBuffer();
  } catch {
    throw new Error('No pudimos leer la foto. Elige otra e inténtalo de nuevo.');
  }
  const result = await client.storage.from(bucket).upload(path, body, { contentType });
  if (result.error)
    throw new Error('No pudimos subir la foto. Revisa tu conexión e inténtalo de nuevo.');
  return path;
}

export function photoUrl(client: CommunityClient, bucket: PhotoBucket, path: string) {
  return client.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

export async function saveAvatar(client: CommunityClient, userId: string, asset: PhotoAsset) {
  const avatar_path = await uploadPhoto(client, 'avatars', userId, asset);
  const result = await client
    .from('profiles')
    .update({ avatar_path })
    .eq('user_id', userId)
    .select()
    .single();
  if (result.error) throw communityError(result.error);
  return result.data;
}

export async function ensureProfile(
  client: CommunityClient,
  userId: string,
  name: string,
): Promise<Profile> {
  const current = await client.from('profiles').select('*').eq('user_id', userId).maybeSingle();
  if (current.error) throw communityError(current.error);
  if (current.data) return current.data;
  const inserted = await client
    .from('profiles')
    .insert({ display_name: initialDisplayName(name) })
    .select()
    .single();
  if (inserted.error?.code === '23505') {
    const existing = await client.from('profiles').select('*').eq('user_id', userId).single();
    if (existing.error) throw communityError(existing.error);
    return existing.data;
  }
  if (inserted.error) throw communityError(inserted.error);
  return inserted.data;
}

export async function saveProfile(client: CommunityClient, userId: string, name: string) {
  const result = await client
    .from('profiles')
    .update({ display_name: validateDisplayName(name) })
    .eq('user_id', userId)
    .select()
    .single();
  if (result.error) throw communityError(result.error);
  return result.data;
}

export async function listReviews(
  client: CommunityClient,
  placeId: string,
  page: number,
  signal?: AbortSignal,
): Promise<Review[]> {
  validateGooglePlaceId(placeId);
  const result = await client
    .from('reviews')
    .select(reviewColumns)
    .eq('google_place_id', placeId)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .range(page * reviewPageSize, (page + 1) * reviewPageSize - 1)
    .abortSignal(signal ?? new AbortController().signal);
  if (result.error) throw communityError(result.error);
  return result.data;
}

export async function getOwnReview(
  client: CommunityClient,
  placeId: string,
  userId: string,
  signal?: AbortSignal,
) {
  const result = await client
    .from('reviews')
    .select(reviewColumns)
    .eq('google_place_id', validateGooglePlaceId(placeId))
    .eq('user_id', userId)
    .abortSignal(signal ?? new AbortController().signal)
    .maybeSingle();
  if (result.error) throw communityError(result.error);
  return result.data;
}

export async function saveReview(
  client: CommunityClient,
  placeId: string,
  userId: string,
  name: string,
  rating: number,
  comment: string,
  reviewId?: string,
  photo?: PhotoAsset | null,
) {
  const input = validateReview(rating, comment);
  validateGooglePlaceId(placeId);
  await ensureProfile(client, userId, name);
  const row = photo
    ? { ...input, photo_path: await uploadPhoto(client, 'review-photos', userId, photo) }
    : input;
  const request = reviewId
    ? client.from('reviews').update(row).eq('id', reviewId).eq('user_id', userId)
    : client.from('reviews').insert({ ...row, google_place_id: placeId });
  const result = await request.select().single();
  if (result.error) throw communityError(result.error);
  return result.data;
}

export async function deleteReview(client: CommunityClient, id: string, userId: string) {
  const result = await client
    .from('reviews')
    .delete()
    .eq('id', id)
    .eq('user_id', userId)
    .select('id');
  if (result.error) throw communityError(result.error);
  if (!result.data.length) throw new Error('La reseña ya no está disponible. Actualiza la lista.');
}

export async function ratingStats(
  client: CommunityClient,
  placeIds: string[],
  signal?: AbortSignal,
) {
  const ids = [...new Set(placeIds)].map(validateGooglePlaceId);
  if (ids.length > 60) throw new Error('Demasiados lugares para consultar.');
  if (!ids.length) return [];
  const result = await client
    .rpc('community_rating_stats', { place_ids: ids })
    .abortSignal(signal ?? new AbortController().signal);
  if (result.error) throw communityError(result.error);
  return result.data;
}
