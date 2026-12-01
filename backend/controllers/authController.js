import { getSupabaseAdmin } from '../config/supabase.js';
import { AppError } from '../middleware/errorHandler.js';

export function createAuthController({ supabaseClient } = {}) {
  return {
    async register(req, res, next) {
      try {
        const supabase = supabaseClient || getSupabaseAdmin();
        if (!supabase) {
          throw new AppError('Supabase backend credentials are not configured.', 503);
        }

        const email = req.body.email.trim().toLowerCase();
        const { password, fullName } = req.body;

        const { data, error } = await supabase.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: { full_name: fullName.trim() },
        });

        if (error) {
          const msg = error.message || '';
          if (/already|exists|registered/i.test(msg)) {
            throw new AppError('An account with this email already exists. Please sign in.', 409);
          }
          throw new AppError(msg || 'Could not create account.', error.status || 400);
        }

        const createdUser = data?.user;
        if (!createdUser) {
          throw new AppError('User registration failed.', 500);
        }

        await supabase.from('profiles').upsert(
          {
            id: createdUser.id,
            email: createdUser.email,
            full_name: fullName.trim(),
          },
          { onConflict: 'id' }
        );

        return res.status(201).json({
          user: {
            id: createdUser.id,
            email: createdUser.email,
            full_name: fullName.trim(),
          },
        });
      } catch (err) {
        return next(err);
      }
    },
  };
}

export const { register: registerUser } = createAuthController();
