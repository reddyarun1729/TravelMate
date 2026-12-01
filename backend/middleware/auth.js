import { createRemoteJWKSet, decodeProtectedHeader, jwtVerify } from 'jose';
import { env } from '../config/env.js';
import { getSupabaseAdmin } from '../config/supabase.js';

let cachedJwks = null;
let cachedJwksUrl = '';

function getRemoteJwks(jwksUrl) {
  if (!jwksUrl) return null;
  if (!cachedJwks || cachedJwksUrl !== jwksUrl) {
    cachedJwks = createRemoteJWKSet(new URL(jwksUrl));
    cachedJwksUrl = jwksUrl;
  }
  return cachedJwks;
}

export function createAuthMiddleware({ supabaseClient, jwksSet, jwksUrl, issuer } = {}) {
  const effectiveJwksUrl = jwksUrl ?? (supabaseClient ? '' : env.supabaseJwksUrl);
  const effectiveIssuer =
    issuer ?? (env.supabaseUrl ? `${env.supabaseUrl}/auth/v1` : undefined);

  return async function authenticate(req, res, next) {
    try {
      const authHeader = req.headers.authorization || '';
      if (!authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Authentication required. Missing Bearer token.' });
      }

      const token = authHeader.slice(7).trim();
      if (!token) {
        return res.status(401).json({ error: 'Authentication required. Empty token.' });
      }

      const supabase = supabaseClient || getSupabaseAdmin();
      if (!supabase) {
        return res.status(503).json({
          error: 'Supabase backend credentials are not configured.',
        });
      }

      let verifiedUser = null;
      const keySet = jwksSet || getRemoteJwks(effectiveJwksUrl);

      if (keySet) {
        let header;
        try {
          header = decodeProtectedHeader(token);
        } catch {
          return res.status(401).json({ error: 'Invalid authentication token format.' });
        }

        if (header.alg && !header.alg.startsWith('HS')) {
          try {
            const { payload } = await jwtVerify(token, keySet, {
              ...(effectiveIssuer ? { issuer: effectiveIssuer } : {}),
              audience: 'authenticated',
            });
            verifiedUser = {
              id: payload.sub,
              email: payload.email || '',
              user_metadata: payload.user_metadata || {},
            };
          } catch {
            return res.status(401).json({ error: 'Invalid or expired authentication token.' });
          }
        }
      }

      if (!verifiedUser) {
        const { data, error } = await supabase.auth.getUser(token);
        if (error || !data?.user) {
          return res.status(401).json({ error: 'Invalid or expired authentication token.' });
        }
        verifiedUser = data.user;
      }

      req.user = {
        id: verifiedUser.id,
        email: verifiedUser.email,
        full_name:
          verifiedUser.user_metadata?.full_name ||
          verifiedUser.user_metadata?.name ||
          (verifiedUser.email ? verifiedUser.email.split('@')[0] : 'Traveler'),
      };
      req.supabase = supabase;

      // Ensure profile record exists for FK integrity
      await supabase.from('profiles').upsert(
        {
          id: verifiedUser.id,
          email: verifiedUser.email,
          full_name: req.user.full_name,
          avatar_url: verifiedUser.user_metadata?.avatar_url || null,
        },
        { onConflict: 'id', ignoreDuplicates: true }
      );

      return next();
    } catch (err) {
      return next(err);
    }
  };
}

export const authenticate = createAuthMiddleware();
