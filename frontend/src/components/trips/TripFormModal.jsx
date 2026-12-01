import { useEffect, useState } from 'react';
import { Image as ImageIcon, Upload, AlertCircle } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { Input, Textarea } from '../ui/Input';
import { CURATED_COVERS } from '../../assets/destinations';
import { supabase } from '../../services/supabase';
import { useAuth } from '../../context/AuthContext';

const INITIAL_FORM = {
  name: '',
  destination: '',
  start_date: '',
  end_date: '',
  total_budget: '',
  description: '',
  cover_image: CURATED_COVERS[0].url,
  max_group_size: '8',
};

export default function TripFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialTrip = null,
  defaultDestination = '',
}) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialTrip) {
      setForm({
        name: initialTrip.name || '',
        destination: initialTrip.destination || '',
        start_date: initialTrip.start_date || '',
        end_date: initialTrip.end_date || '',
        total_budget: String(initialTrip.total_budget ?? ''),
        description: initialTrip.description || '',
        cover_image: initialTrip.cover_image || CURATED_COVERS[0].url,
        max_group_size: String(initialTrip.max_group_size ?? 8),
      });
    } else {
      setForm({
        ...INITIAL_FORM,
        destination: defaultDestination || '',
        name: defaultDestination ? `${defaultDestination.split(',')[0]} Group Trip` : '',
      });
    }
  }, [isOpen, initialTrip, defaultDestination]);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !supabase || !user) return;
    if (file.size > 5 * 1024 * 1024) {
      setError('Cover image must be under 5 MB.');
      return;
    }
    setUploadingCover(true);
    setError('');
    try {
      const ext = file.name.split('.').pop();
      const path = `${user.id}/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from('trip-covers').upload(path, file, {
        upsert: true,
      });
      if (upErr) throw upErr;
      const { data } = supabase.storage.from('trip-covers').getPublicUrl(path);
      if (data?.publicUrl) {
        setForm((prev) => ({ ...prev, cover_image: data.publicUrl }));
      }
    } catch (err) {
      setError(err.message || 'Unable to upload cover image.');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.name.trim().length < 2) {
      setError('Trip name must be at least 2 characters.');
      return;
    }
    if (form.destination.trim().length < 2) {
      setError('Please enter a destination.');
      return;
    }
    if (!form.start_date || !form.end_date) {
      setError('Please select both starting and ending dates.');
      return;
    }
    if (new Date(form.end_date) < new Date(form.start_date)) {
      setError('Ending date cannot be earlier than starting date.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        name: form.name.trim(),
        destination: form.destination.trim(),
        start_date: form.start_date,
        end_date: form.end_date,
        total_budget: Number(form.total_budget) || 0,
        description: form.description.trim(),
        cover_image: form.cover_image.trim(),
        max_group_size: Number(form.max_group_size) || 8,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save trip.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialTrip ? 'Edit Trip Details' : 'Create a New Group Trip'}
      subtitle="Set your destination, dates, shared budget, and squad capacity."
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Trip name"
            value={form.name}
            onChange={handleChange('name')}
            placeholder="e.g., Coorg Monsoon Escape"
            required
          />
          <Input
            label="Destination"
            value={form.destination}
            onChange={handleChange('destination')}
            placeholder="e.g., Madikeri, India"
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Starting date"
            type="date"
            value={form.start_date}
            onChange={handleChange('start_date')}
            required
          />
          <Input
            label="Ending date"
            type="date"
            value={form.end_date}
            onChange={handleChange('end_date')}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Total budget (₹)"
            type="number"
            min="0"
            step="100"
            value={form.total_budget}
            onChange={handleChange('total_budget')}
            placeholder="30000"
          />
          <Input
            label="Maximum group size"
            type="number"
            min="1"
            max="100"
            value={form.max_group_size}
            onChange={handleChange('max_group_size')}
            required
          />
        </div>

        <Textarea
          label="Trip description"
          value={form.description}
          onChange={handleChange('description')}
          placeholder="Outline the vibe, must-see spots, or travel notes for your friends..."
          rows={3}
        />

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-[#1D2420] flex items-center gap-1.5">
              <ImageIcon className="h-4 w-4 text-[#164E3B]" />
              Cover image
            </label>
            {supabase && (
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#164E3B] hover:underline cursor-pointer">
                <Upload className="h-3.5 w-3.5" />
                {uploadingCover ? 'Uploading...' : 'Upload photo'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleCoverUpload}
                  disabled={uploadingCover}
                  className="hidden"
                />
              </label>
            )}
          </div>
          <Input
            value={form.cover_image}
            onChange={handleChange('cover_image')}
            placeholder="https://images.unsplash.com/..."
          />
          <div className="grid grid-cols-4 gap-2 pt-1">
            {CURATED_COVERS.map((c) => (
              <button
                key={c.label}
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, cover_image: c.url }))}
                className={`relative h-14 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                  form.cover_image === c.url ? 'border-[#164E3B] ring-2 ring-[#164E3B]/25' : 'border-transparent'
                }`}
              >
                <img src={c.url} alt={c.label} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        <div className="pt-3 flex items-center justify-end gap-3 border-t border-[#E5E9E2]">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            {initialTrip ? 'Save Changes' : 'Create Trip'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
