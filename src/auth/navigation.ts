import { Platform } from 'react-native';
import { router } from 'expo-router';
import type { AuthNavigation } from './flows';
import { AuthFlowError } from './errors';

export const navigateAfterAuthentication: AuthNavigation = ({ session, decorateUrl }) => {
  if (session?.currentTask) throw new AuthFlowError('session_task_pending');
  const destination = decorateUrl('/home');
  if (Platform.OS === 'web' && /^https?:\/\//.test(destination)) {
    window.location.assign(destination);
    return;
  }
  router.replace('/(tabs)/home');
};
