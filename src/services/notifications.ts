import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

const supported = Platform.OS !== 'web';

if (supported)
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });

/** Avisa localmente que la reseña se publicó. Devuelve false solo si el usuario negó el permiso. */
export async function notifyReviewPublished() {
  if (!supported) return true;
  try {
    const current = await Notifications.getPermissionsAsync();
    const { granted } = current.granted ? current : await Notifications.requestPermissionsAsync();
    if (!granted) return false;
    if (Platform.OS === 'android')
      await Notifications.setNotificationChannelAsync('reviews', {
        name: 'Reseñas',
        importance: AndroidImportance.DEFAULT,
      });
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Reseña publicada', body: 'Gracias por compartir tu experiencia.' },
      trigger: Platform.OS === 'android' ? { channelId: 'reviews' } : null,
    });
    return true;
  } catch {
    return true;
  }
}
