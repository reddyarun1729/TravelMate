import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Luggage,
  Calendar,
  Users,
  Wallet,
  Plus,
  ArrowRight,
  Compass,
  Clock,
  Receipt,
  Vote,
  MapPin,
} from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import EmptyState from '../components/ui/EmptyState';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { POPULAR_DESTINATIONS, FALLBACK_COVER } from '../assets/destinations';
import { formatCurrency, formatDate, formatDateRange, getTripStatus } from '../utils/formatters';

export default function DashboardPage() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const username =
    profile?.full_name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Traveler';

  useEffect(() => {
    let active = true;
    async function loadOverview() {
      setLoading(true);
      setError('');
      try {
        const res = await api.get('/dashboard/overview');
        if (active) setData(res);
      } catch (err) {
        if (active) setError(err.message || 'Unable to load dashboard overview');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadOverview();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <LoadingSpinner label="Preparing your travel workspace..." />;
  }

  const stats = data?.stats || {
    totalTrips: 0,
    upcomingTrips: 0,
    totalMembers: 0,
    totalExpenses: 0,
  };
  const upcomingTrips = data?.upcomingTrips || [];
  const recentActivities = data?.recentActivities || [];
  const recentExpenses = data?.recentExpenses || [];

  const statCards = [
    {
      label: 'Total Trips',
      value: stats.totalTrips,
      icon: Luggage,
      tone: 'bg-[#164E3B]/10 text-[#164E3B]',
    },
    {
      label: 'Upcoming Trips',
      value: stats.upcomingTrips,
      icon: Calendar,
      tone: 'bg-[#F59E0B]/15 text-[#B45309]',
    },
    {
      label: 'Total Members',
      value: stats.totalMembers,
      icon: Users,
      tone: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Total Expenses',
      value: formatCurrency(stats.totalExpenses),
      icon: Wallet,
      tone: 'bg-[#164E3B]/10 text-[#164E3B]',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1D2420]">
            Welcome back, {username}!
          </h1>
          <p className="text-sm sm:text-base text-[#5A655E] mt-1">
            Here is what your travel groups are planning, spending, and voting on.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" onClick={() => navigate('/explore')}>
            <Compass className="h-4 w-4" />
            Explore
          </Button>
          <Button onClick={() => navigate('/trips?create=1')}>
            <Plus className="h-4 w-4" />
            Create Trip
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {error}
        </div>
      )}

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.label} hover className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-[#5A655E]">
                  {card.label}
                </p>
                <p className="font-display text-2xl sm:text-3xl font-bold text-[#1D2420] mt-1.5">
                  {card.value}
                </p>
              </div>
              <div className={`h-12 w-12 rounded-2xl flex items-center justify-center ${card.tone}`}>
                <Icon className="h-6 w-6" />
              </div>
            </Card>
          );
        })}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upcoming Adventures */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-[#1D2420]">Upcoming Adventures</h2>
            <Link
              to="/trips"
              className="text-sm font-medium text-[#164E3B] hover:underline inline-flex items-center gap-1"
            >
              View all trips <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {upcomingTrips.length === 0 ? (
            <EmptyState
              icon={Luggage}
              title="No upcoming adventures yet"
              description="Create your first group trip or accept an invitation from a friend to start building itineraries and splitting costs."
              action={
                <Button onClick={() => navigate('/trips?create=1')}>
                  <Plus className="h-4 w-4" />
                  Plan Your First Trip
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {upcomingTrips.map((trip) => {
                const status = getTripStatus(trip);
                return (
                  <Link key={trip.id} to={`/trips/${trip.id}`} className="group block">
                    <Card padding="p-0" hover className="overflow-hidden h-full flex flex-col">
                      <div className="relative h-40 overflow-hidden">
                        <img
                          src={trip.cover_image || FALLBACK_COVER}
                          alt={trip.name}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                        <div className="absolute top-3 right-3">
                          <Badge tone={status === 'ongoing' ? 'amber' : 'forest'}>
                            {status === 'ongoing' ? 'Ongoing' : 'Upcoming'}
                          </Badge>
                        </div>
                        <div className="absolute bottom-3 left-4 right-4 text-white">
                          <p className="text-xs text-white/85 flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-[#F59E0B]" />
                            {trip.destination}
                          </p>
                          <h3 className="font-display font-bold text-lg truncate">{trip.name}</h3>
                        </div>
                      </div>
                      <div className="p-4 flex items-center justify-between text-xs text-[#5A655E]">
                        <span>{formatDateRange(trip.start_date, trip.end_date)}</span>
                        <span className="font-semibold text-[#1D2420]">
                          Budget: {formatCurrency(trip.total_budget)}
                        </span>
                      </div>
                    </Card>
                  </Link>
                );
              })}
            </div>
          )}

          {/* Recent Expenses */}
          <div className="pt-2 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#1D2420]">Recent Expenses</h2>
              <Link
                to="/expenses"
                className="text-sm font-medium text-[#164E3B] hover:underline inline-flex items-center gap-1"
              >
                Open splitter <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {recentExpenses.length === 0 ? (
              <Card className="py-8 text-center">
                <Receipt className="h-7 w-7 text-[#164E3B]/50 mx-auto mb-2" />
                <p className="text-sm font-medium text-[#1D2420]">No expenses recorded yet</p>
                <p className="text-xs text-[#5A655E] mt-1">
                  Add shared meals, stays, or transport inside any trip to track balances.
                </p>
              </Card>
            ) : (
              <Card padding="p-0" className="divide-y divide-[#E5E9E2]">
                {recentExpenses.map((exp) => (
                  <div
                    key={exp.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#F8F9F5] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1D2420] truncate">{exp.title}</p>
                      <p className="text-xs text-[#5A655E] truncate">
                        {exp.trip_name || 'Trip'} • {exp.category} • {formatDate(exp.expense_date)}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-display font-bold text-sm text-[#1D2420]">
                        {formatCurrency(exp.amount)}
                      </p>
                      <p className="text-[11px] text-[#5A655E]">
                        Paid by {exp.paid_by_name || 'Member'}
                      </p>
                    </div>
                  </div>
                ))}
              </Card>
            )}
          </div>
        </div>

        {/* Right Column: Quick Actions + Recent Activities */}
        <div className="space-y-6">
          <Card>
            <h2 className="font-display text-lg font-bold text-[#1D2420] mb-4">Quick Actions</h2>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => navigate('/trips?create=1')}
                className="p-3.5 rounded-2xl bg-[#164E3B] text-white text-left hover:bg-[#0F3729] transition-colors cursor-pointer"
              >
                <Plus className="h-5 w-5 mb-2" />
                <p className="text-xs font-semibold">New Trip</p>
              </button>
              <button
                type="button"
                onClick={() => navigate('/itinerary')}
                className="p-3.5 rounded-2xl bg-[#F8F9F5] hover:bg-[#EEF2EB] border border-[#E5E9E2] text-left transition-colors cursor-pointer"
              >
                <Clock className="h-5 w-5 text-[#164E3B] mb-2" />
                <p className="text-xs font-semibold text-[#1D2420]">Add Activity</p>
              </button>
              <button
                type="button"
                onClick={() => navigate('/expenses')}
                className="p-3.5 rounded-2xl bg-[#F8F9F5] hover:bg-[#EEF2EB] border border-[#E5E9E2] text-left transition-colors cursor-pointer"
              >
                <Wallet className="h-5 w-5 text-[#F59E0B] mb-2" />
                <p className="text-xs font-semibold text-[#1D2420]">Log Expense</p>
              </button>
              <button
                type="button"
                onClick={() => navigate('/polls')}
                className="p-3.5 rounded-2xl bg-[#F8F9F5] hover:bg-[#EEF2EB] border border-[#E5E9E2] text-left transition-colors cursor-pointer"
              >
                <Vote className="h-5 w-5 text-[#164E3B] mb-2" />
                <p className="text-xs font-semibold text-[#1D2420]">Create Poll</p>
              </button>
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-bold text-[#1D2420]">Recent Activities</h2>
              <Link to="/notifications" className="text-xs font-medium text-[#164E3B] hover:underline">
                See all
              </Link>
            </div>
            {recentActivities.length === 0 ? (
              <p className="text-sm text-[#5A655E] py-4 text-center">
                No recent group activity yet.
              </p>
            ) : (
              <div className="space-y-3.5">
                {recentActivities.map((act) => (
                  <div key={act.id} className="flex items-start gap-3">
                    <span className="h-2 w-2 rounded-full bg-[#F59E0B] mt-2 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-[#1D2420] leading-snug">{act.message}</p>
                      <p className="text-xs text-[#5A655E] mt-0.5">{formatDate(act.created_at)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Recommended Destinations */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-[#1D2420]">
              Recommended Destinations
            </h2>
            <p className="text-xs text-[#5A655E] mt-0.5">
              Start a new group itinerary with one click
            </p>
          </div>
          <Link
            to="/explore"
            className="text-sm font-medium text-[#164E3B] hover:underline inline-flex items-center gap-1"
          >
            Browse all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {POPULAR_DESTINATIONS.slice(0, 3).map((dest) => (
            <Card key={dest.id} padding="p-0" hover className="overflow-hidden flex flex-col">
              <div className="h-36 relative overflow-hidden">
                <img
                  src={dest.image}
                  alt={dest.name}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
                <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-white/90 text-[11px] font-semibold text-[#164E3B]">
                  {dest.tag}
                </span>
              </div>
              <div className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-display font-bold text-base text-[#1D2420] truncate">
                    {dest.name}
                  </h3>
                  <p className="text-xs text-[#5A655E]">
                    {dest.country} • {dest.days}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    navigate(`/trips?create=1&destination=${encodeURIComponent(`${dest.name}, ${dest.country}`)}`)
                  }
                >
                  Plan
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
