import { AppError } from '../middleware/errorHandler.js';
import { env } from '../config/env.js';
import { notifyTripMembers } from '../utils/notifications.js';

export async function createInvitation(req, res, next) {
  try {
    const supabase = req.supabase;
    const tripId = req.params.id;
    const { email, role = 'member' } = req.body;

    const [{ data: trip }, { count: memberCount }] = await Promise.all([
      supabase.from('trips').select('id, name, max_group_size').eq('id', tripId).single(),
      supabase
        .from('trip_members')
        .select('id', { count: 'exact', head: true })
        .eq('trip_id', tripId),
    ]);

    if (!trip) throw new AppError('Trip not found.', 404);
    if ((memberCount || 0) >= trip.max_group_size) {
      throw new AppError(`This trip has reached its maximum group size (${trip.max_group_size}).`, 400);
    }

    const normalizedEmail = email ? email.trim().toLowerCase() : null;

    if (normalizedEmail) {
      const { data: existingProfile } = await supabase
        .from('profiles')
        .select('id')
        .ilike('email', normalizedEmail)
        .maybeSingle();

      if (existingProfile) {
        const { data: alreadyMember } = await supabase
          .from('trip_members')
          .select('id')
          .eq('trip_id', tripId)
          .eq('user_id', existingProfile.id)
          .maybeSingle();

        if (alreadyMember) {
          throw new AppError('This user is already a member of the trip.', 409);
        }
      }
    }

    const { data: invitation, error } = await supabase
      .from('invitations')
      .insert({
        trip_id: tripId,
        invited_by: req.user.id,
        invitee_email: normalizedEmail,
        role,
      })
      .select('*')
      .single();

    if (error) throw error;

    // Notify existing user if email matches a TravelMate profile
    if (normalizedEmail) {
      const { data: invitee } = await supabase
        .from('profiles')
        .select('id')
        .ilike('email', normalizedEmail)
        .maybeSingle();

      if (invitee) {
        await notifyTripMembers(supabase, {
          tripId,
          actorUserId: req.user.id,
          targetUserIds: [invitee.id],
          type: 'trip_invitation',
          title: `Trip invitation: ${trip.name}`,
          message: `${req.user.full_name} invited you to join "${trip.name}".`,
          link: `/invite/${invitation.token}`,
        });
      }
    }

    const primaryClientUrl = env.clientUrl.split(',')[0].trim().replace(/\/$/, '');
    const inviteUrl = `${primaryClientUrl}/invite/${invitation.token}`;
    return res.status(201).json({ invitation, inviteUrl });
  } catch (err) {
    return next(err);
  }
}

export async function listTripInvitations(req, res, next) {
  try {
    const supabase = req.supabase;
    const tripId = req.params.id;

    const { data: invitations, error } = await supabase
      .from('invitations')
      .select('*')
      .eq('trip_id', tripId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return res.json({ invitations: invitations || [] });
  } catch (err) {
    return next(err);
  }
}

export async function listMyInvitations(req, res, next) {
  try {
    const supabase = req.supabase;
    const email = (req.user.email || '').toLowerCase();
    if (!email) return res.json({ invitations: [] });

    const { data: invitations, error } = await supabase
      .from('invitations')
      .select('*, trips(id, name, destination, start_date, end_date, cover_image), profiles!invitations_invited_by_fkey(full_name, email)')
      .ilike('invitee_email', email)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return res.json({ invitations: invitations || [] });
  } catch (err) {
    return next(err);
  }
}

export async function getInvitationByToken(req, res, next) {
  try {
    const supabase = req.supabase;
    const { token } = req.params;

    const { data: invitation, error } = await supabase
      .from('invitations')
      .select('*, trips(id, name, destination, start_date, end_date, cover_image, max_group_size), profiles!invitations_invited_by_fkey(full_name, email)')
      .eq('token', token)
      .maybeSingle();

    if (error) throw error;
    if (!invitation) throw new AppError('Invitation link is invalid or no longer exists.', 404);

    if (new Date(invitation.expires_at) < new Date() && invitation.status === 'pending') {
      await supabase.from('invitations').update({ status: 'expired' }).eq('id', invitation.id);
      invitation.status = 'expired';
    }

    return res.json({ invitation });
  } catch (err) {
    return next(err);
  }
}

async function resolveInvitationResponse(req, res, next, action) {
  try {
    const supabase = req.supabase;
    const { invitationId, token } = req.params;

    let query = supabase.from('invitations').select('*, trips(id, name, max_group_size)');
    if (invitationId) query = query.eq('id', invitationId);
    else query = query.eq('token', token);

    const { data: invitation, error } = await query.maybeSingle();
    if (error) throw error;
    if (!invitation) throw new AppError('Invitation not found.', 404);

    if (invitation.status !== 'pending') {
      throw new AppError(`This invitation has already been ${invitation.status}.`, 400);
    }

    if (new Date(invitation.expires_at) < new Date()) {
      await supabase.from('invitations').update({ status: 'expired' }).eq('id', invitation.id);
      throw new AppError('This invitation has expired.', 400);
    }

    if (
      invitation.invitee_email &&
      invitation.invitee_email.toLowerCase() !== (req.user.email || '').toLowerCase()
    ) {
      throw new AppError('This invitation was addressed to a different email address.', 403);
    }

    if (action === 'reject') {
      const { error: rejErr } = await supabase
        .from('invitations')
        .update({ status: 'rejected' })
        .eq('id', invitation.id);
      if (rejErr) throw rejErr;
      return res.json({ message: 'Invitation declined.' });
    }

    // Accept flow
    const { count: currentMembers } = await supabase
      .from('trip_members')
      .select('id', { count: 'exact', head: true })
      .eq('trip_id', invitation.trip_id);

    if ((currentMembers || 0) >= (invitation.trips?.max_group_size || 100)) {
      throw new AppError('This trip is already at maximum group capacity.', 400);
    }

    const { error: insertErr } = await supabase.from('trip_members').upsert(
      {
        trip_id: invitation.trip_id,
        user_id: req.user.id,
        role: invitation.role || 'member',
      },
      { onConflict: 'trip_id,user_id', ignoreDuplicates: true }
    );
    if (insertErr) throw insertErr;

    // Only mark email-targeted invitations as accepted; reusable shareable links stay pending until expiry unless single-use
    if (invitation.invitee_email) {
      await supabase.from('invitations').update({ status: 'accepted' }).eq('id', invitation.id);
    }

    await notifyTripMembers(supabase, {
      tripId: invitation.trip_id,
      actorUserId: req.user.id,
      type: 'invitation_accepted',
      title: 'New trip member joined',
      message: `${req.user.full_name} joined "${invitation.trips?.name || 'the trip'}".`,
      link: `/trips/${invitation.trip_id}`,
    });

    return res.json({
      message: 'Joined trip successfully!',
      tripId: invitation.trip_id,
    });
  } catch (err) {
    return next(err);
  }
}

export const acceptInvitation = (req, res, next) => resolveInvitationResponse(req, res, next, 'accept');
export const rejectInvitation = (req, res, next) => resolveInvitationResponse(req, res, next, 'reject');
