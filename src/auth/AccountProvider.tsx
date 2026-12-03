import { createContext, useCallback, useContext, type ReactNode } from 'react';
import { ClerkProvider, useAuth, useClerk, useSession, useUser } from '@clerk/expo';
import { tokenCache } from '@clerk/expo/token-cache';
import { clerkPublishableKey } from '@/config/env';
import { posthog } from '@/services/analytics';

type Account = {
  status: 'loading' | 'signed-out' | 'signed-in' | 'unavailable';
  user: { id: string; name: string; email: string } | null;
  signOut: () => Promise<void>;
  getToken: () => Promise<string | null>;
};

const Context = createContext<Account | null>(null);

function ClerkAccount({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn } = useAuth();
  const { user, isLoaded: userLoaded } = useUser();
  const { session, isLoaded: sessionLoaded } = useSession();
  const { signOut } = useClerk();
  const getToken = useCallback(async () => session?.getToken() ?? null, [session]);
  const email = user?.primaryEmailAddress?.emailAddress ?? '';
  const account: Account = {
    status:
      !isLoaded || (isSignedIn && (!userLoaded || !sessionLoaded || !session))
        ? 'loading'
        : isSignedIn
          ? 'signed-in'
          : 'signed-out',
    user:
      isSignedIn && userLoaded && sessionLoaded && session && user
        ? {
            id: user.id,
            name: user.fullName || user.username || email.split('@')[0] || 'Tu cuenta',
            email,
          }
        : null,
    signOut: async () => {
      await signOut();
      posthog?.reset();
    },
    getToken,
  };
  return <Context.Provider value={account}>{children}</Context.Provider>;
}

export function AccountProvider({ children }: { children: ReactNode }) {
  if (!clerkPublishableKey) {
    return (
      <Context.Provider
        value={{
          status: 'unavailable',
          user: null,
          signOut: async () => {},
          getToken: async () => null,
        }}
      >
        {children}
      </Context.Provider>
    );
  }
  return (
    <ClerkProvider publishableKey={clerkPublishableKey} tokenCache={tokenCache}>
      <ClerkAccount>{children}</ClerkAccount>
    </ClerkProvider>
  );
}

export function useAccount() {
  const account = useContext(Context);
  if (!account) throw new Error('AccountProvider is required');
  return account;
}
