import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import type { PhotoAsset } from './community.service';

export type PhotoSource = 'camera' | 'library';
export type PhotoKind = 'avatar' | 'review';

// Storage Free (1 GB): ~100-300 KB por imagen.
const maxWidth: Record<PhotoKind, number> = { avatar: 512, review: 1280 };

/** Abre cámara o galería y comprime a JPEG. null si se cancela; error legible si se niega el permiso. */
export async function pickPhoto(source: PhotoSource, kind: PhotoKind): Promise<PhotoAsset | null> {
  const permission =
    source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted)
    throw new Error(
      source === 'camera'
        ? 'Sin permiso de cámara. Actívalo en los ajustes del teléfono o elige una foto de la galería.'
        : 'Sin permiso de fotos. Actívalo en los ajustes del teléfono o toma una foto con la cámara.',
    );
  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: kind === 'avatar' ? [1, 1] : undefined,
    quality: 0.5,
  };
  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return null;
  const context = ImageManipulator.manipulate(asset.uri);
  if (!asset.width || asset.width > maxWidth[kind]) context.resize({ width: maxWidth[kind] });
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ compress: 0.6, format: SaveFormat.JPEG });
  return { uri: saved.uri, mimeType: 'image/jpeg' };
}
