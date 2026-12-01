import { createClient } from '@supabase/supabase-js';
import { env, isSupabaseReady } from './env.js';

let adminClient = null;

export function getSupabaseAdmin() {
  if (!isSupabaseReady) {
    return null;
  }
  if (!adminClient) {
    adminClient = createClient(env.supabaseUrl, env.supabaseSecretKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }
  return adminClient;
}
