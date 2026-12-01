import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { MapPin, Calendar, Check, X, AlertCircle } from 'lucide-react';
import Logo from '../components/ui/Logo';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { api } from '../services/api';
import { FALLBACK_COVER } from '../assets/destinations';
import { formatDateRange } from '../utils/formatters';

export default function InviteAcceptPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [invitation, setInvitation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError('');
      try {
        const res = await api.get(`/invitations/token/${token}`);
        setInvitation(res.invitation);
      } catch (err) {
        setError(err.message || 'Invalid or expired invitation link.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [token]);

  const handleAction = async (action) => {
    setSubmitting(true);
    setError('');
    try {
      const res = await api.post(`/invitations/token/${token}/${action}`, {});
      if (action === 'accept' && res.tripId) {
        navigate(`/trips/${res.tripId}`, { replace: true });
      } else {
        navigate('/trips', { replace: true });
      }
    } catch (err) {
      setError(err.message || `Could not ${action} invitation.`);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen label="Loading trip invitation..." />;

  const trip = invitation?.trips;

  return (
    <div className="min-h-screen bg-[#F8F9F5] flex flex-col items-center justify-center p-4">
      <div className="mb-8">
        <Logo showTagline />
      </div>

      <Card padding="p-0" className="w-full max-w-lg overflow-hidden">
        {error ? (
          <div className="p-8 text-center space-y-4">
            <AlertCircle className="h-10 w-10 text-red-500 mx-auto" />
            <h1 className="font-display text-xl font-bold text-[#1D2420]">Invitation Unavailable</h1>
            <p className="text-sm text-[#5A655E]">{error}</p>
            <Button onClick={() => navigate('/dashboard')}>Go to Dashboard</Button>
          </div>
        ) : (
          <>
            <div className="relative h-48">
              <img
                src={trip?.cover_image || FALLBACK_COVER}
                alt={trip?.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-6 right-6 text-white">
                <p className="text-xs uppercase tracking-wider text-[#F59E0B] font-bold">
                  Trip Invitation
                </p>
                <h1 className="font-display text-2xl font-bold">{trip?.name}</h1>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-[#49544D]">
                <span className="font-semibold text-[#1D2420]">
                  {invitation?.profiles?.full_name || invitation?.profiles?.email || 'A friend'}
                </span>{' '}
                invited you to join this trip as a{' '}
                <span className="font-semibold capitalize">{invitation?.role}</span>.
              </p>

              <div className="rounded-2xl bg-[#F8F9F5] p-4 space-y-2 text-sm text-[#49544D]">
                <p className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[#164E3B]" />
                  {trip?.destination}
                </p>
                <p className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-[#164E3B]" />
                  {formatDateRange(trip?.start_date, trip?.end_date)}
                </p>
              </div>

              {invitation?.status !== 'pending' ? (
                <div className="space-y-3 pt-2">
                  <p className="text-sm font-medium text-[#5A655E]">
                    This invitation is currently <span className="font-bold">{invitation?.status}</span>.
                  </p>
                  <Button onClick={() => navigate('/trips')} className="w-full">
                    Go to My Trips
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-3 pt-2">
                  <Button
                    onClick={() => handleAction('accept')}
                    loading={submitting}
                    className="flex-1"
                  >
                    <Check className="h-4 w-4" />
                    Accept &amp; Join Trip
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => handleAction('reject')}
                    loading={submitting}
                  >
                    <X className="h-4 w-4" />
                    Decline
                  </Button>
                </div>
              )}
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
