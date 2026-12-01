import { AppError } from '../middleware/errorHandler.js';
import { notifyTripMembers } from '../utils/notifications.js';

function hydratePolls(polls, options, votes, currentUserId, tripNameMap = null) {
  const optionsByPoll = new Map();
  for (const opt of options || []) {
    if (!optionsByPoll.has(opt.poll_id)) optionsByPoll.set(opt.poll_id, []);
    optionsByPoll.get(opt.poll_id).push(opt);
  }

  const votesByPoll = new Map();
  for (const v of votes || []) {
    if (!votesByPoll.has(v.poll_id)) votesByPoll.set(v.poll_id, []);
    votesByPoll.get(v.poll_id).push(v);
  }

  return (polls || []).map((poll) => {
    const pollOpts = optionsByPoll.get(poll.id) || [];
    const pollVotes = votesByPoll.get(poll.id) || [];
    const totalVotes = pollVotes.length;
    const userVote = pollVotes.find((v) => v.user_id === currentUserId);

    const enrichedOptions = pollOpts.map((opt) => {
      const count = pollVotes.filter((v) => v.option_id === opt.id).length;
      return {
        id: opt.id,
        option_text: opt.option_text,
        vote_count: count,
        percentage: totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0,
      };
    });

    return {
      ...poll,
      trip_name: tripNameMap ? tripNameMap.get(poll.trip_id) : undefined,
      created_by_name: poll.profiles?.full_name || 'Member',
      total_votes: totalVotes,
      user_voted_option_id: userVote?.option_id || null,
      options: enrichedOptions,
    };
  });
}

export async function listTripPolls(req, res, next) {
  try {
    const supabase = req.supabase;
    const tripId = req.params.id;

    const { data: polls, error } = await supabase
      .from('polls')
      .select('*, profiles!polls_created_by_fkey(full_name)')
      .eq('trip_id', tripId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    if (!polls || polls.length === 0) return res.json({ polls: [] });

    const pollIds = polls.map((p) => p.id);
    const [{ data: options }, { data: votes }] = await Promise.all([
      supabase.from('poll_options').select('*').in('poll_id', pollIds).order('created_at', { ascending: true }),
      supabase.from('poll_votes').select('id, poll_id, option_id, user_id').in('poll_id', pollIds),
    ]);

    return res.json({
      polls: hydratePolls(polls, options, votes, req.user.id),
    });
  } catch (err) {
    return next(err);
  }
}

export async function listAllMyPolls(req, res, next) {
  try {
    const supabase = req.supabase;
    const { data: memberships, error: memErr } = await supabase
      .from('trip_members')
      .select('trip_id, trips(id, name)')
      .eq('user_id', req.user.id);

    if (memErr) throw memErr;
    const trips = (memberships || []).map((m) => m.trips).filter(Boolean);
    if (trips.length === 0) return res.json({ polls: [], trips: [] });

    const tripIds = trips.map((t) => t.id);
    const tripMap = new Map(trips.map((t) => [t.id, t.name]));

    const { data: polls, error } = await supabase
      .from('polls')
      .select('*, profiles!polls_created_by_fkey(full_name)')
      .in('trip_id', tripIds)
      .order('created_at', { ascending: false });

    if (error) throw error;
    if (!polls || polls.length === 0) return res.json({ polls: [], trips });

    const pollIds = polls.map((p) => p.id);
    const [{ data: options }, { data: votes }] = await Promise.all([
      supabase.from('poll_options').select('*').in('poll_id', pollIds).order('created_at', { ascending: true }),
      supabase.from('poll_votes').select('id, poll_id, option_id, user_id').in('poll_id', pollIds),
    ]);

    return res.json({
      trips,
      polls: hydratePolls(polls, options, votes, req.user.id, tripMap),
    });
  } catch (err) {
    return next(err);
  }
}

export async function createPoll(req, res, next) {
  try {
    const supabase = req.supabase;
    const tripId = req.params.id;
    const { question, category = 'destination', options } = req.body;

    const cleanOptions = Array.from(
      new Set((options || []).map((o) => String(o).trim()).filter(Boolean))
    );
    if (cleanOptions.length < 2) {
      throw new AppError('Please provide at least two unique poll options.', 400);
    }

    const { data: poll, error: pollErr } = await supabase
      .from('polls')
      .insert({
        trip_id: tripId,
        created_by: req.user.id,
        question,
        category,
      })
      .select('*')
      .single();

    if (pollErr) throw pollErr;

    const { data: insertedOptions, error: optErr } = await supabase
      .from('poll_options')
      .insert(cleanOptions.map((option_text) => ({ poll_id: poll.id, option_text })))
      .select('*');

    if (optErr) {
      await supabase.from('polls').delete().eq('id', poll.id);
      throw optErr;
    }

    await notifyTripMembers(supabase, {
      tripId,
      actorUserId: req.user.id,
      type: 'new_poll',
      title: 'New group poll',
      message: `${req.user.full_name} started a poll: "${question}"`,
      link: `/trips/${tripId}?tab=polls`,
    });

    return res.status(201).json({
      poll: {
        ...poll,
        total_votes: 0,
        user_voted_option_id: null,
        options: (insertedOptions || []).map((o) => ({
          ...o,
          vote_count: 0,
          percentage: 0,
        })),
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function voteOnPoll(req, res, next) {
  try {
    const supabase = req.supabase;
    const pollId = req.params.id;
    const { option_id } = req.body;

    const { data: poll, error: pollErr } = await supabase
      .from('polls')
      .select('id, trip_id, is_closed')
      .eq('id', pollId)
      .maybeSingle();

    if (pollErr) throw pollErr;
    if (!poll) throw new AppError('Poll not found.', 404);
    if (poll.is_closed) throw new AppError('This poll has been closed.', 400);

    const { data: membership } = await supabase
      .from('trip_members')
      .select('id')
      .eq('trip_id', poll.trip_id)
      .eq('user_id', req.user.id)
      .maybeSingle();

    if (!membership) {
      throw new AppError('Only trip members can vote in this poll.', 403);
    }

    const { data: option } = await supabase
      .from('poll_options')
      .select('id')
      .eq('id', option_id)
      .eq('poll_id', pollId)
      .maybeSingle();

    if (!option) {
      throw new AppError('Selected option does not belong to this poll.', 400);
    }

    const { data: existingVote } = await supabase
      .from('poll_votes')
      .select('id')
      .eq('poll_id', pollId)
      .eq('user_id', req.user.id)
      .maybeSingle();

    if (existingVote) {
      throw new AppError('You have already voted in this poll. Duplicate votes are not allowed.', 409);
    }

    const { error: voteErr } = await supabase.from('poll_votes').insert({
      poll_id: pollId,
      option_id,
      user_id: req.user.id,
    });

    if (voteErr) throw voteErr;
    return res.status(201).json({ message: 'Vote recorded.' });
  } catch (err) {
    return next(err);
  }
}

export async function closePoll(req, res, next) {
  try {
    const supabase = req.supabase;
    const pollId = req.params.id;

    const { data: poll, error: pollErr } = await supabase
      .from('polls')
      .select('id, trip_id, created_by, question, is_closed')
      .eq('id', pollId)
      .maybeSingle();

    if (pollErr) throw pollErr;
    if (!poll) throw new AppError('Poll not found.', 404);

    const { data: member } = await supabase
      .from('trip_members')
      .select('role')
      .eq('trip_id', poll.trip_id)
      .eq('user_id', req.user.id)
      .maybeSingle();

    if (!member) throw new AppError('Not authorized.', 403);

    const canClose = poll.created_by === req.user.id || ['owner', 'admin'].includes(member.role);
    if (!canClose) {
      throw new AppError('Only the poll creator or a trip owner/admin can close this poll.', 403);
    }

    if (poll.is_closed) {
      return res.json({ message: 'Poll is already closed.' });
    }

    const { error: updErr } = await supabase
      .from('polls')
      .update({ is_closed: true, closed_at: new Date().toISOString() })
      .eq('id', pollId);

    if (updErr) throw updErr;

    await notifyTripMembers(supabase, {
      tripId: poll.trip_id,
      actorUserId: req.user.id,
      type: 'poll_closed',
      title: 'Poll results finalized',
      message: `Voting closed for "${poll.question}". View the final results.`,
      link: `/trips/${poll.trip_id}?tab=polls`,
    });

    return res.json({ message: 'Poll closed successfully.' });
  } catch (err) {
    return next(err);
  }
}
