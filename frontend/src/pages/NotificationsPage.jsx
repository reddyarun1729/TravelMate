import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, Check, X, MailOpen } from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { useNotifications } from '../hooks/useNotifications';
import { api } from '../services/api';
import { formatDate } from '../utils/formatters';

export default function NotificationsPage() {
  const { notifications, unreadCount, loading, refresh, markRead, markAllRead } = useNotifications();
  const [invitations, setInvitations] = useState([]);
  const [error, setError] = useState('');

  const loadInvites = async () => {
    try {
      const res = await api.get('/invitations/mine');
      setInvitations(res.invitations || []);
    } catch {
      // Ignore
    }
  };

  useEffect(() => {
    loadInvites();
  }, []);

  const handleInviteAction = async (invId, action) => {
    setError('');
    try {
      await api.post(`/invitations/${invId}/${action}`, {});
      await Promise.all([loadInvites(), refresh()]);
    } catch (err) {
      setError(err.message || `Could not ${action} invitation.`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1D2420]">
            Notifications
          </h1>
          <p className="text-sm text-[#5A655E] mt-1">
            {unreadCount > 0
              ? `You have ${unreadCount} unread update${unreadCount === 1 ? '' : 's'}.`
              : 'You are all caught up with your travel groups.'}
          </p>
        </div>

        {unreadCount > 0 && (
          <Button variant="outline" onClick={markAllRead}>
            <CheckCheck className="h-4 w-4" />
            Mark all as read
          </Button>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Pending Trip Invitations */}
      {invitations.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-display text-lg font-bold text-[#1D2420]">
            Pending Trip Invitations
          </h2>
          {invitations.map((inv) => (
            <Card
              key={inv.id}
              className="border-[#F59E0B]/40 bg-[#FEF3C7]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div>
                <p className="font-display font-bold text-base text-[#1D2420]">
                  {inv.trips?.name} — {inv.trips?.destination}
                </p>
                <p className="text-xs text-[#5A655E] mt-0.5">
                  Invited by {inv.profiles?.full_name || inv.profiles?.email} as{' '}
                  <span className="capitalize font-semibold">{inv.role}</span>
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button size="sm" onClick={() => handleInviteAction(inv.id, 'accept')}>
                  <Check className="h-3.5 w-3.5" />
                  Accept
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleInviteAction(inv.id, 'reject')}
                >
                  <X className="h-3.5 w-3.5" />
                  Reject
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading notifications..." />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="You will receive updates here for trip invitations, new expenses, itinerary updates, and poll results."
        />
      ) : (
        <Card padding="p-0" className="divide-y divide-[#E5E9E2]">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                n.is_read ? 'bg-white' : 'bg-[#164E3B]/[0.03]'
              }`}
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  {!n.is_read && <span className="h-2 w-2 rounded-full bg-[#F59E0B] shrink-0" />}
                  <p className="font-display font-bold text-sm text-[#1D2420]">{n.title}</p>
                  <Badge tone="neutral">{n.type.replace('_', ' ')}</Badge>
                </div>
                <p className="text-sm text-[#49544D]">{n.message}</p>
                <p className="text-xs text-[#5A655E]">{formatDate(n.created_at)}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                {n.link && (
                  <Link
                    to={n.link}
                    onClick={() => !n.is_read && markRead(n.id)}
                    className="px-3 py-1.5 rounded-xl border border-[#DCE2D8] text-xs font-medium text-[#164E3B] hover:bg-[#F8F9F5]"
                  >
                    Open
                  </Link>
                )}
                {!n.is_read && (
                  <button
                    type="button"
                    onClick={() => markRead(n.id)}
                    title="Mark as read"
                    className="p-2 rounded-xl text-[#5A655E] hover:text-[#164E3B] hover:bg-[#F8F9F5] cursor-pointer"
                  >
                    <MailOpen className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
