import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Plus,
  MapPin,
  Clock,
  Pencil,
  Trash2,
  CalendarDays,
  IndianRupee,
  AlertCircle,
} from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import Modal from '../ui/Modal';
import EmptyState from '../ui/EmptyState';
import LoadingSpinner from '../ui/LoadingSpinner';
import { Input, Select, Textarea } from '../ui/Input';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  formatCurrency,
  formatDate,
  formatTime12h,
  getTripDurationDays,
} from '../../utils/formatters';

export default function ItineraryTab({ trip, userRole }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const totalDays = useMemo(
    () => getTripDurationDays(trip?.start_date, trip?.end_date),
    [trip?.start_date, trip?.end_date]
  );

  const computeDateForDay = useCallback(
    (dayNum) => {
      if (!trip?.start_date) return '';
      const d = new Date(trip.start_date);
      d.setDate(d.getDate() + (Number(dayNum) - 1));
      return d.toISOString().slice(0, 10);
    },
    [trip?.start_date]
  );

  const [form, setForm] = useState({
    day_number: '1',
    activity_date: trip?.start_date || '',
    start_time: '09:00',
    end_time: '11:00',
    title: '',
    location: '',
    estimated_cost: '0',
    description: '',
  });

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.get(`/trips/${trip.id}/itinerary`);
      setItems(data.items || []);
    } catch (err) {
      setError(err.message || 'Could not load itinerary.');
    } finally {
      setLoading(false);
    }
  }, [trip.id]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const openAddModal = (defaultDay = 1) => {
    setEditingItem(null);
    setForm({
      day_number: String(defaultDay),
      activity_date: computeDateForDay(defaultDay) || trip?.start_date || '',
      start_time: '09:00',
      end_time: '11:00',
      title: '',
      location: '',
      estimated_cost: '0',
      description: '',
    });
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setForm({
      day_number: String(item.day_number),
      activity_date: item.activity_date || '',
      start_time: (item.start_time || '').slice(0, 5),
      end_time: item.end_time ? item.end_time.slice(0, 5) : '',
      title: item.title || '',
      location: item.location || '',
      estimated_cost: String(item.estimated_cost ?? 0),
      description: item.description || '',
    });
    setError('');
    setModalOpen(true);
  };

  const handleDayChange = (val) => {
    setForm((prev) => ({
      ...prev,
      day_number: val,
      activity_date: computeDateForDay(val) || prev.activity_date,
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    if (form.title.trim().length < 2) {
      setError('Activity title is required.');
      return;
    }
    if (form.end_time && form.end_time < form.start_time) {
      setError('End time must be after start time.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        day_number: Number(form.day_number),
        activity_date: form.activity_date,
        start_time: form.start_time,
        end_time: form.end_time || null,
        title: form.title.trim(),
        location: form.location.trim(),
        estimated_cost: Number(form.estimated_cost) || 0,
        description: form.description.trim(),
      };
      if (editingItem) {
        await api.put(`/trips/${trip.id}/itinerary/${editingItem.id}`, payload);
      } else {
        await api.post(`/trips/${trip.id}/itinerary`, payload);
      }
      setModalOpen(false);
      await loadItems();
    } catch (err) {
      setError(err.message || 'Failed to save activity.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (itemId) => {
    if (!window.confirm('Remove this activity from the itinerary?')) return;
    try {
      await api.delete(`/trips/${trip.id}/itinerary/${itemId}`);
      await loadItems();
    } catch (err) {
      setError(err.message || 'Unable to delete activity.');
    }
  };

  const groupedDays = useMemo(() => {
    const map = new Map();
    for (const item of items) {
      const day = Number(item.day_number) || 1;
      if (!map.has(day)) map.set(day, []);
      map.get(day).push(item);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [items]);

  const totalEstimatedCost = useMemo(
    () => items.reduce((sum, i) => sum + Number(i.estimated_cost || 0), 0),
    [items]
  );

  if (loading) return <LoadingSpinner label="Loading day-wise itinerary..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#1D2420]">
            Collaborative Itinerary
          </h2>
          <p className="text-sm text-[#5A655E]">
            {items.length} planned {items.length === 1 ? 'activity' : 'activities'} across{' '}
            {totalDays} {totalDays === 1 ? 'day' : 'days'} • Est. activity cost:{' '}
            <span className="font-semibold text-[#1D2420]">
              {formatCurrency(totalEstimatedCost)}
            </span>
          </p>
        </div>
        <Button onClick={() => openAddModal(1)}>
          <Plus className="h-4 w-4" />
          Add Activity
        </Button>
      </div>

      {error && !modalOpen && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {groupedDays.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No activities planned yet"
          description="Start building your Day 1 timeline — add breakfast stops, sightseeing, transfers, and check-ins."
          action={
            <Button onClick={() => openAddModal(1)}>
              <Plus className="h-4 w-4" />
              Add Day 1 Activity
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          {groupedDays.map(([dayNumber, dayItems]) => (
            <Card key={dayNumber} className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-[#E5E9E2]">
                <div className="flex items-center gap-3">
                  <span className="px-3.5 py-1.5 rounded-xl bg-[#164E3B] text-white font-display text-xs font-bold tracking-wider">
                    DAY {dayNumber}
                  </span>
                  <span className="text-sm font-medium text-[#5A655E]">
                    {formatDate(dayItems[0]?.activity_date || computeDateForDay(dayNumber), {
                      weekday: 'long',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                </div>
                <Button size="sm" variant="outline" onClick={() => openAddModal(dayNumber)}>
                  <Plus className="h-3.5 w-3.5" />
                  Add to Day {dayNumber}
                </Button>
              </div>

              <div className="relative pl-6 sm:pl-8 space-y-5 before:content-[''] before:absolute before:left-2.5 sm:before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-[#DCE2D8]">
                {dayItems.map((item) => {
                  const canDelete =
                    item.created_by === user?.id || ['owner', 'admin'].includes(userRole);
                  return (
                    <div key={item.id} className="relative group">
                      <span className="absolute -left-[19px] sm:-left-[25px] top-1.5 h-3.5 w-3.5 rounded-full bg-[#F59E0B] ring-4 ring-white" />
                      <div className="rounded-2xl bg-[#F8F9F5] border border-[#E5E9E2] p-4 hover:border-[#164E3B]/30 transition-colors">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="space-y-1.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#164E3B] bg-[#164E3B]/10 px-2.5 py-0.5 rounded-lg">
                                <Clock className="h-3 w-3" />
                                {formatTime12h(item.start_time)}
                                {item.end_time ? ` – ${formatTime12h(item.end_time)}` : ''}
                              </span>
                              {item.location && (
                                <Badge tone="neutral">
                                  <MapPin className="h-3 w-3 text-[#F59E0B]" />
                                  {item.location}
                                </Badge>
                              )}
                              {Number(item.estimated_cost) > 0 && (
                                <Badge tone="amber">
                                  {formatCurrency(item.estimated_cost)}
                                </Badge>
                              )}
                            </div>

                            <h4 className="font-display font-bold text-base text-[#1D2420]">
                              {item.title}
                            </h4>
                            {item.description && (
                              <p className="text-sm text-[#5A655E] leading-relaxed">
                                {item.description}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-start">
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              aria-label="Edit activity"
                              className="p-2 rounded-xl text-[#5A655E] hover:text-[#164E3B] hover:bg-white transition-colors cursor-pointer"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => handleDelete(item.id)}
                                aria-label="Delete activity"
                                className="p-2 rounded-xl text-[#5A655E] hover:text-red-600 hover:bg-white transition-colors cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Add / Edit Activity Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingItem ? 'Edit Itinerary Activity' : 'Add Itinerary Activity'}
        subtitle="Everyone on the trip can view and coordinate around this schedule."
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Assign to Day"
              value={form.day_number}
              onChange={(e) => handleDayChange(e.target.value)}
            >
              {Array.from({ length: Math.max(totalDays, Number(form.day_number) || 1) }, (_, idx) => (
                <option key={idx + 1} value={idx + 1}>
                  Day {idx + 1}
                </option>
              ))}
            </Select>
            <Input
              label="Activity date"
              type="date"
              value={form.activity_date}
              onChange={(e) => setForm((p) => ({ ...p, activity_date: e.target.value }))}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Start time"
              type="time"
              value={form.start_time}
              onChange={(e) => setForm((p) => ({ ...p, start_time: e.target.value }))}
              required
            />
            <Input
              label="End time (optional)"
              type="time"
              value={form.end_time}
              onChange={(e) => setForm((p) => ({ ...p, end_time: e.target.value }))}
            />
          </div>

          <Input
            label="Activity title"
            value={form.title}
            onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
            placeholder="e.g., Visit waterfalls"
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Location"
              icon={MapPin}
              value={form.location}
              onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
              placeholder="e.g., Abbey Falls"
            />
            <Input
              label="Estimated cost (₹)"
              type="number"
              min="0"
              icon={IndianRupee}
              value={form.estimated_cost}
              onChange={(e) => setForm((p) => ({ ...p, estimated_cost: e.target.value }))}
            />
          </div>

          <Textarea
            label="Description / notes"
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            placeholder="Meeting spot, dress code, booking reference..."
            rows={3}
          />

          <div className="pt-3 flex justify-end gap-3 border-t border-[#E5E9E2]">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              {editingItem ? 'Save Activity' : 'Add Activity'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
