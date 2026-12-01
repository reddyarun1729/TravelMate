import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Wallet, Plus } from 'lucide-react';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import ExpensesTab from '../components/expenses/ExpensesTab';
import { api } from '../services/api';

export default function ExpensesOverviewPage() {
  const [trips, setTrips] = useState([]);
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await api.get('/trips');
        const list = res.trips || [];
        setTrips(list);
        if (list.length > 0) {
          const detail = await api.get(`/trips/${list[0].id}`);
          setSelectedTrip(detail.trip);
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleSelectTrip = async (tripId) => {
    setLoading(true);
    try {
      const detail = await api.get(`/trips/${tripId}`);
      setSelectedTrip(detail.trip);
    } finally {
      setLoading(false);
    }
  };

  if (loading && trips.length === 0) {
    return <LoadingSpinner label="Loading expense splitter..." />;
  }

  if (trips.length === 0) {
    return (
      <EmptyState
        icon={Wallet}
        title="No trips for expense splitting yet"
        description="Create a trip and invite your friends to log shared expenses and calculate settlements."
        action={
          <Button onClick={() => navigate('/trips?create=1')}>
            <Plus className="h-4 w-4" />
            Create Trip
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1D2420]">
            Expenses &amp; Settlements
          </h1>
          <p className="text-sm text-[#5A655E] mt-1">
            Select a trip to log expenses, check shares, and settle group balances.
          </p>
        </div>

        <select
          value={selectedTrip?.id || trips[0].id}
          onChange={(e) => handleSelectTrip(e.target.value)}
          aria-label="Select trip"
          className="h-11 rounded-xl border border-[#DCE2D8] bg-white px-4 text-sm font-medium text-[#1D2420]"
        >
          {trips.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name} ({t.destination})
            </option>
          ))}
        </select>
      </div>

      {loading || !selectedTrip ? (
        <LoadingSpinner label="Loading trip balances..." />
      ) : (
        <ExpensesTab
          trip={selectedTrip}
          members={selectedTrip.members || []}
          userRole={selectedTrip.user_role}
        />
      )}
    </div>
  );
}
