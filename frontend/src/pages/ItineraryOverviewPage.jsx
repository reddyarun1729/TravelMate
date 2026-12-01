import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, Plus } from 'lucide-react';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import ItineraryTab from '../components/itinerary/ItineraryTab';
import { api } from '../services/api';

export default function ItineraryOverviewPage() {
  const [trips, setTrips] = useState([]);
  const [selectedTripId, setSelectedTripId] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await api.get('/trips');
        const list = res.trips || [];
        setTrips(list);
        if (list.length > 0) setSelectedTripId(list[0].id);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <LoadingSpinner label="Loading your trips..." />;

  if (trips.length === 0) {
    return (
      <EmptyState
        icon={CalendarDays}
        title="No trips to plan yet"
        description="Create a trip first, then build your collaborative day-wise itinerary here."
        action={
          <Button onClick={() => navigate('/trips?create=1')}>
            <Plus className="h-4 w-4" />
            Create Trip
          </Button>
        }
      />
    );
  }

  const selectedTrip = trips.find((t) => t.id === selectedTripId) || trips[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1D2420]">
            Itinerary Planner
          </h1>
          <p className="text-sm text-[#5A655E] mt-1">
            Switch between your trips to organize daily activities and timeslots.
          </p>
        </div>

        <select
          value={selectedTrip.id}
          onChange={(e) => setSelectedTripId(e.target.value)}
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

      <ItineraryTab trip={selectedTrip} userRole={selectedTrip.user_role} />
    </div>
  );
}
