import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const publishableKey =
  process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || '';
const secretKey =
  process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const jwksUrl =
  process.env.SUPABASE_JWKS_URL ||
  (supabaseUrl ? `${supabaseUrl}/auth/v1/.well-known/jwks.json` : '');

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  supabaseUrl,
  supabasePublishableKey: publishableKey,
  supabaseSecretKey: secretKey,
  supabaseJwksUrl: jwksUrl,
  // Legacy aliases retained for compatibility
  supabaseAnonKey: publishableKey,
  supabaseServiceRoleKey: secretKey,
};

export const isSupabaseReady =
  Boolean(env.supabaseUrl) &&
  Boolean(env.supabaseSecretKey) &&
  !env.supabaseUrl.includes('your-project-id') &&
  !env.supabaseSecretKey.includes('your-supabase-');
