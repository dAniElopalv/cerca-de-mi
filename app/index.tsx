import { Redirect } from 'expo-router';
import { useAccount } from '@/auth/AccountProvider';

export default function Index() {
  const account = useAccount();
  return <Redirect href={account.status === 'signed-in' ? '/(tabs)/home' : '/sign-in'} />;
}
