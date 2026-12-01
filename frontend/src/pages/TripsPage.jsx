import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  MapPin,
  Users,
  Calendar,
  Luggage,
  MailCheck,
  Check,
  X,
} from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import TripFormModal from '../components/trips/TripFormModal';
import { api } from '../services/api';
import { FALLBACK_COVER } from '../assets/destinations';
import { formatCurrency, formatDateRange, getTripStatus } from '../utils/formatters';

export default function TripsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [trips, setTrips] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const destinationPrefill = searchParams.get('destination') || '';

  useEffect(() => {
    if (searchParams.get('create') === '1') {
      setCreateOpen(true);
    }
  }, [searchParams]);

  const loadTripsAndInvites = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (filter !== 'all') params.set('status', filter);
      if (query.trim()) params.set('q', query.trim());

      const [tripsRes, invRes] = await Promise.all([
        api.get(`/trips?${params.toString()}`),
        api.get('/invitations/mine'),
      ]);
      setTrips(tripsRes.trips || []);
      setInvitations(invRes.invitations || []);
    } catch (err) {
      setError(err.message || 'Unable to load trips.');
    } finally {
      setLoading(false);
    }
  }, [filter, query]);

  useEffect(() => {
    loadTripsAndInvites();
  }, [loadTripsAndInvites]);

  const handleCreateTrip = async (payload) => {
    await api.post('/trips', payload);
    if (searchParams.has('create') || searchParams.has('destination')) {
      setSearchParams({});
    }
    await loadTripsAndInvites();
  };

  const handleRespondInvite = async (invitationId, action) => {
    try {
      await api.post(`/invitations/${invitationId}/${action}`, {});
      await loadTripsAndInvites();
    } catch (err) {
      setError(err.message || `Could not ${action} invitation.`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1D2420]">My Trips</h1>
          <p className="text-sm text-[#5A655E] mt-1">
            Manage upcoming adventures, budgets, and past travel memories.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          Create Trip
        </Button>
      </div>

      {/* Pending Invitations */}
      {invitations.length > 0 && (
        <div className="space-y-3">
          {invitations.map((inv) => (
            <Card
              key={inv.id}
              className="border-[#F59E0B]/40 bg-[#FEF3C7]/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-xl bg-[#F59E0B] text-white flex items-center justify-center shrink-0">
                  <MailCheck className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-display font-bold text-sm text-[#1D2420]">
                    Invitation to join {inv.trips?.name}
                  </p>
                  <p className="text-xs text-[#5A655E] mt-0.5">
                    {inv.trips?.destination} • Invited by{' '}
                    {inv.profiles?.full_name || inv.profiles?.email || 'a friend'} as{' '}
                    <span className="font-semibold capitalize">{inv.role}</span>
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button size="sm" onClick={() => handleRespondInvite(inv.id, 'accept')}>
                  <Check className="h-3.5 w-3.5" />
                  Accept
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleRespondInvite(inv.id, 'reject')}
                >
                  <X className="h-3.5 w-3.5" />
                  Decline
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-[#E5E9E2] self-start">
          {[
            { key: 'all', label: 'All Trips' },
            { key: 'upcoming', label: 'Upcoming' },
            { key: 'completed', label: 'Completed' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                filter === tab.key
                  ? 'bg-[#164E3B] text-white'
                  : 'text-[#5A655E] hover:text-[#1D2420]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="h-4 w-4 text-[#5A655E] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by trip or destination..."
            className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-[#DCE2D8] bg-white text-sm text-[#1D2420] focus:outline-none focus:border-[#164E3B]"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading your trips..." />
      ) : trips.length === 0 ? (
        <EmptyState
          icon={Luggage}
          title={query || filter !== 'all' ? 'No matching trips found' : 'No trips yet'}
          description={
            query || filter !== 'all'
              ? 'Try adjusting your search or filter.'
              : 'Create a shared trip to start planning itineraries, polls, and group expenses.'
          }
          action={
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Create Your First Trip
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {trips.map((trip) => {
            const status = getTripStatus(trip);
            return (
              <Link key={trip.id} to={`/trips/${trip.id}`} className="group block">
                <Card padding="p-0" hover className="overflow-hidden h-full flex flex-col">
                  <div className="relative h-48 overflow-hidden">
                    <img
                      src={trip.cover_image || FALLBACK_COVER}
                      alt={trip.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
                    <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between">
                      <Badge
                        tone={
                          status === 'completed'
                            ? 'neutral'
                            : status === 'ongoing'
                            ? 'amber'
                            : 'forest'
                        }
                      >
                        {status === 'completed'
                          ? 'Completed'
                          : status === 'ongoing'
                          ? 'Ongoing'
                          : 'Upcoming'}
                      </Badge>
                      <span className="px-2.5 py-0.5 rounded-full bg-black/45 backdrop-blur-xs text-[11px] font-medium text-white capitalize">
                        {trip.user_role}
                      </span>
                    </div>
                    <div className="absolute bottom-3.5 left-4 right-4 text-white">
                      <p className="text-xs text-white/85 flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-[#F59E0B]" />
                        {trip.destination}
                      </p>
                      <h2 className="font-display text-xl font-bold truncate mt-0.5">{trip.name}</h2>
                    </div>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <p className="text-sm text-[#5A655E] line-clamp-2">
                      {trip.description || 'Collaborative group trip workspace.'}
                    </p>
                    <div className="pt-3 border-t border-[#E5E9E2] flex items-center justify-between text-xs text-[#5A655E]">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-[#164E3B]" />
                        {formatDateRange(trip.start_date, trip.end_date)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-[#164E3B]" />
                        {trip.member_count || 1}/{trip.max_group_size}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs bg-[#F8F9F5] rounded-xl px-3 py-2">
                      <span className="text-[#5A655E]">Spent / Budget</span>
                      <span className="font-display font-bold text-[#1D2420]">
                        {formatCurrency(trip.spent_amount || 0)} / {formatCurrency(trip.total_budget)}
                      </span>
                    </div>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}

      <TripFormModal
        isOpen={createOpen}
        onClose={() => {
          setCreateOpen(false);
          if (searchParams.has('create') || searchParams.has('destination')) {
            setSearchParams({});
          }
        }}
        onSubmit={handleCreateTrip}
        defaultDestination={destinationPrefill}
      />
    </div>
  );
}
