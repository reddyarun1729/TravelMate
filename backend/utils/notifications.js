export async function notifyTripMembers(
  supabase,
  { tripId, actorUserId, type, title, message, link, targetUserIds = null }
) {
  try {
    let recipients = targetUserIds;
    if (!recipients) {
      const { data: members } = await supabase
        .from('trip_members')
        .select('user_id')
        .eq('trip_id', tripId);

      recipients = (members || [])
        .map((m) => m.user_id)
        .filter((uid) => uid && uid !== actorUserId);
    }

    const uniqueRecipients = Array.from(new Set(recipients)).filter(Boolean);
    if (uniqueRecipients.length === 0) return;

    const rows = uniqueRecipients.map((user_id) => ({
      user_id,
      trip_id: tripId || null,
      type,
      title,
      message,
      link: link || (tripId ? `/trips/${tripId}` : '/notifications'),
    }));

    await supabase.from('notifications').insert(rows);
  } catch (err) {
    console.warn('[Notification dispatch warning]', err.message);
  }
}
