import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Users,
  Wallet,
  Pencil,
  Trash2,
  CalendarDays,
  Vote,
  LayoutGrid,
} from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import TripFormModal from '../components/trips/TripFormModal';
import MembersPanel from '../components/trips/MembersPanel';
import ItineraryTab from '../components/itinerary/ItineraryTab';
import ExpensesTab from '../components/expenses/ExpensesTab';
import PollsTab from '../components/polls/PollsTab';
import { api } from '../services/api';
import { FALLBACK_COVER } from '../assets/destinations';
import {
  formatCurrency,
  formatDateRange,
  getTripDurationDays,
  getTripStatus,
} from '../utils/formatters';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'itinerary', label: 'Itinerary', icon: CalendarDays },
  { id: 'expenses', label: 'Expenses & Split', icon: Wallet },
  { id: 'polls', label: 'Group Polls', icon: Vote },
  { id: 'members', label: 'Members & Invites', icon: Users },
];

export default function TripDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editOpen, setEditOpen] = useState(false);

  const activeTab = searchParams.get('tab') || 'overview';

  const loadTrip = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.get(`/trips/${id}`);
      setTrip(data.trip);
    } catch (err) {
      setError(err.message || 'Unable to load trip details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadTrip();
  }, [loadTrip]);

  const handleUpdateTrip = async (payload) => {
    await api.put(`/trips/${id}`, payload);
    await loadTrip();
  };

  const handleDeleteTrip = async () => {
    if (
      !window.confirm(
        `Delete "${trip.name}" permanently? This removes all itinerary items, expenses, and polls.`
      )
    ) {
      return;
    }
    try {
      await api.delete(`/trips/${id}`);
      navigate('/trips', { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to delete trip.');
    }
  };

  if (loading) return <LoadingSpinner label="Loading trip workspace..." />;

  if (error || !trip) {
    return (
      <Card className="p-8 text-center space-y-4">
        <p className="font-display font-bold text-lg text-[#1D2420]">
          {error || 'Trip not found'}
        </p>
        <Button variant="outline" onClick={() => navigate('/trips')}>
          <ArrowLeft className="h-4 w-4" />
          Back to My Trips
        </Button>
      </Card>
    );
  }

  const canManage = ['owner', 'admin'].includes(trip.user_role);
  const isOwner = trip.user_role === 'owner';
  const status = getTripStatus(trip);
  const days = getTripDurationDays(trip.start_date, trip.end_date);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/trips"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5A655E] hover:text-[#164E3B]"
        >
          <ArrowLeft className="h-4 w-4" />
          All Trips
        </Link>

        <div className="flex items-center gap-2">
          {canManage && (
            <Button size="sm" variant="outline" onClick={() => setEditOpen(true)}>
              <Pencil className="h-3.5 w-3.5" />
              Edit Trip
            </Button>
          )}
          {isOwner && (
            <Button size="sm" variant="danger" onClick={handleDeleteTrip}>
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </Button>
          )}
        </div>
      </div>

      {/* Trip Hero Header */}
      <div className="relative rounded-3xl overflow-hidden shadow-soft min-h-[240px] flex items-end">
        <img
          src={trip.cover_image || FALLBACK_COVER}
          alt={trip.name}
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0F3729]/95 via-[#164E3B]/55 to-transparent" />
        <div className="relative z-10 w-full p-6 sm:p-8 text-white flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2.5">
              <Badge tone="amber">{status.toUpperCase()}</Badge>
              <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-xs font-medium capitalize">
                Role: {trip.user_role}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-4xl font-extrabold">{trip.name}</h1>
            <p className="text-sm sm:text-base text-white/90 mt-1 flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[#F59E0B]" />
                {trip.destination}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-[#F59E0B]" />
                {formatDateRange(trip.start_date, trip.end_date)} ({days} days)
              </span>
            </p>
          </div>

          <div className="flex items-center gap-4 bg-white/15 backdrop-blur-md border border-white/20 rounded-2xl px-4 py-3 shrink-0">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-white/75">Total Budget</p>
              <p className="font-display font-bold text-lg">{formatCurrency(trip.total_budget)}</p>
            </div>
            <div className="h-8 w-px bg-white/20" />
            <div>
              <p className="text-[11px] uppercase tracking-wider text-white/75">Group Size</p>
              <p className="font-display font-bold text-lg">
                {trip.members?.length || 1} / {trip.max_group_size}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSearchParams({ tab: tab.id })}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all cursor-pointer ${
                active
                  ? 'bg-[#164E3B] text-white shadow-sm'
                  : 'bg-white text-[#49544D] border border-[#E5E9E2] hover:bg-[#F8F9F5]'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2 space-y-4">
            <h2 className="font-display text-xl font-bold text-[#1D2420]">About this Trip</h2>
            <p className="text-sm sm:text-base text-[#49544D] leading-relaxed whitespace-pre-line">
              {trip.description || 'No description added yet. Click Edit Trip to share trip notes with your crew.'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-[#E5E9E2]">
              <button
                type="button"
                onClick={() => setSearchParams({ tab: 'itinerary' })}
                className="p-4 rounded-2xl bg-[#F8F9F5] hover:bg-[#EEF2EB] text-left transition-colors cursor-pointer"
              >
                <CalendarDays className="h-5 w-5 text-[#164E3B] mb-2" />
                <p className="font-display font-bold text-sm text-[#1D2420]">Open Itinerary</p>
                <p className="text-xs text-[#5A655E] mt-0.5">Plan Day 1 to Day {days}</p>
              </button>
              <button
                type="button"
                onClick={() => setSearchParams({ tab: 'expenses' })}
                className="p-4 rounded-2xl bg-[#F8F9F5] hover:bg-[#EEF2EB] text-left transition-colors cursor-pointer"
              >
                <Wallet className="h-5 w-5 text-[#F59E0B] mb-2" />
                <p className="font-display font-bold text-sm text-[#1D2420]">Split Expenses</p>
                <p className="text-xs text-[#5A655E] mt-0.5">Track shares &amp; settle up</p>
              </button>
              <button
                type="button"
                onClick={() => setSearchParams({ tab: 'polls' })}
                className="p-4 rounded-2xl bg-[#F8F9F5] hover:bg-[#EEF2EB] text-left transition-colors cursor-pointer"
              >
                <Vote className="h-5 w-5 text-[#164E3B] mb-2" />
                <p className="font-display font-bold text-sm text-[#1D2420]">Group Polls</p>
                <p className="text-xs text-[#5A655E] mt-0.5">Vote on stays &amp; plans</p>
              </button>
            </div>
          </Card>

          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#1D2420]">Squad Members</h3>
              <button
                type="button"
                onClick={() => setSearchParams({ tab: 'members' })}
                className="text-xs font-semibold text-[#164E3B] hover:underline cursor-pointer"
              >
                Manage
              </button>
            </div>
            <div className="space-y-3">
              {(trip.members || []).map((m) => (
                <div key={m.id} className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#1D2420] truncate">{m.full_name}</p>
                    <p className="text-xs text-[#5A655E] truncate">{m.email}</p>
                  </div>
                  <Badge tone={m.role === 'owner' ? 'forest' : m.role === 'admin' ? 'amber' : 'neutral'}>
                    {m.role}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {activeTab === 'itinerary' && <ItineraryTab trip={trip} userRole={trip.user_role} />}

      {activeTab === 'expenses' && (
        <ExpensesTab trip={trip} members={trip.members || []} userRole={trip.user_role} />
      )}

      {activeTab === 'polls' && <PollsTab tripId={trip.id} userRole={trip.user_role} />}

      {activeTab === 'members' && (
        <MembersPanel
          tripId={trip.id}
          members={trip.members || []}
          userRole={trip.user_role}
          maxGroupSize={trip.max_group_size}
          onChanged={loadTrip}
        />
      )}

      <TripFormModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        onSubmit={handleUpdateTrip}
        initialTrip={trip}
      />
    </div>
  );
}
