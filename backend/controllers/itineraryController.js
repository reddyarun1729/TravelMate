import { AppError } from '../middleware/errorHandler.js';
import { notifyTripMembers } from '../utils/notifications.js';

export async function listItinerary(req, res, next) {
  try {
    const supabase = req.supabase;
    const tripId = req.params.id;

    const { data: items, error } = await supabase
      .from('itinerary')
      .select('*, profiles!itinerary_created_by_fkey(full_name)')
      .eq('trip_id', tripId)
      .order('day_number', { ascending: true })
      .order('start_time', { ascending: true });

    if (error) throw error;

    return res.json({
      items: (items || []).map((item) => ({
        ...item,
        created_by_name: item.profiles?.full_name || 'Member',
      })),
    });
  } catch (err) {
    return next(err);
  }
}

export async function createItineraryItem(req, res, next) {
  try {
    const supabase = req.supabase;
    const tripId = req.params.id;
    const {
      day_number,
      activity_date,
      start_time,
      end_time = null,
      title,
      description = '',
      location = '',
      estimated_cost = 0,
    } = req.body;

    if (end_time && end_time < start_time) {
      throw new AppError('End time must be after start time.', 400);
    }

    const { data: item, error } = await supabase
      .from('itinerary')
      .insert({
        trip_id: tripId,
        created_by: req.user.id,
        day_number,
        activity_date,
        start_time,
        end_time: end_time || null,
        title,
        description,
        location,
        estimated_cost,
      })
      .select('*')
      .single();

    if (error) throw error;

    await notifyTripMembers(supabase, {
      tripId,
      actorUserId: req.user.id,
      type: 'itinerary_update',
      title: 'Itinerary updated',
      message: `${req.user.full_name} added "${title}" to Day ${day_number}.`,
      link: `/trips/${tripId}?tab=itinerary`,
    });

    return res.status(201).json({ item });
  } catch (err) {
    return next(err);
  }
}

export async function updateItineraryItem(req, res, next) {
  try {
    const supabase = req.supabase;
    const { id: tripId, itemId } = req.params;

    const { data: existing } = await supabase
      .from('itinerary')
      .select('id')
      .eq('id', itemId)
      .eq('trip_id', tripId)
      .maybeSingle();

    if (!existing) {
      throw new AppError('Itinerary activity not found.', 404);
    }

    const { data: item, error } = await supabase
      .from('itinerary')
      .update({ ...req.body, end_time: req.body.end_time || null })
      .eq('id', itemId)
      .eq('trip_id', tripId)
      .select('*')
      .single();

    if (error) throw error;
    return res.json({ item });
  } catch (err) {
    return next(err);
  }
}

export async function deleteItineraryItem(req, res, next) {
  try {
    const supabase = req.supabase;
    const { id: tripId, itemId } = req.params;

    const { data: existing } = await supabase
      .from('itinerary')
      .select('id, created_by')
      .eq('id', itemId)
      .eq('trip_id', tripId)
      .maybeSingle();

    if (!existing) {
      throw new AppError('Itinerary activity not found.', 404);
    }

    const isPrivileged = ['owner', 'admin'].includes(req.tripMember.role);
    if (existing.created_by !== req.user.id && !isPrivileged) {
      throw new AppError('Only the activity creator, Trip Owner, or Admin can delete it.', 403);
    }

    const { error } = await supabase
      .from('itinerary')
      .delete()
      .eq('id', itemId)
      .eq('trip_id', tripId);

    if (error) throw error;
    return res.json({ message: 'Activity removed from itinerary.' });
  } catch (err) {
    return next(err);
  }
}
