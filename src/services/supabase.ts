import 'react-native-url-polyfill/auto';
import { useMemo } from 'react';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { supabaseConfig } from '@/config/env';
import { useAccount } from '@/auth/AccountProvider';
import type { Database } from '@/types/database';

export type CommunityClient = SupabaseClient<Database>;

export function createCommunityClient(
  getToken: () => Promise<string | null>,
): CommunityClient | null {
  if (!supabaseConfig.url || !supabaseConfig.anonKey) return null;
  return createClient<Database>(supabaseConfig.url, supabaseConfig.anonKey, {
    accessToken: getToken,
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export function useCommunityClient() {
  const { getToken } = useAccount();
  return useMemo(() => createCommunityClient(getToken), [getToken]);
}
