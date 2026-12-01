import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Camera,
  CheckCircle2,
  AlertCircle,
  Lock,
  Luggage,
  Wallet,
  Compass,
} from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { Input, Select, Textarea } from '../components/ui/Input';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { supabase } from '../services/supabase';
import { formatCurrency, formatDateRange, getInitials } from '../utils/formatters';

export default function SettingsPage() {
  const { user, refreshProfile, updatePassword } = useAuth();
  const [loading, setLoading] = useState(true);
  const [travelStats, setTravelStats] = useState({
    totalTrips: 0,
    completedTrips: 0,
    upcomingTrips: 0,
    totalPaid: 0,
  });
  const [myTrips, setMyTrips] = useState([]);

  const [fullName, setFullName] = useState('');
  const [homeCity, setHomeCity] = useState('');
  const [bio, setBio] = useState('');
  const [preferredCurrency, setPreferredCurrency] = useState('INR');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passMsg, setPassMsg] = useState('');
  const [passErr, setPassErr] = useState('');
  const [savingPass, setSavingPass] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [profRes, tripsRes] = await Promise.all([
          api.get('/profile'),
          api.get('/trips'),
        ]);
        const p = profRes.profile || {};
        setFullName(p.full_name || '');
        setHomeCity(p.home_city || '');
        setBio(p.bio || '');
        setPreferredCurrency(p.preferred_currency || 'INR');
        setAvatarUrl(p.avatar_url || '');
        if (profRes.travelStats) setTravelStats(profRes.travelStats);
        setMyTrips(tripsRes.trips || []);
      } catch (err) {
        setProfileErr(err.message || 'Unable to load profile settings.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !supabase || !user) return;
    if (file.size > 3 * 1024 * 1024) {
      setProfileErr('Profile picture must be under 3 MB.');
      return;
    }

    setUploadingAvatar(true);
    setProfileErr('');
    setProfileMsg('');
    try {
      const ext = file.name.split('.').pop();
      const path = `${user.id}/avatar-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from('avatars').upload(path, file, {
        upsert: true,
      });
      if (upErr) throw upErr;
      const { data } = supabase.storage.from('avatars').getPublicUrl(path);
      if (data?.publicUrl) {
        setAvatarUrl(data.publicUrl);
        await api.put('/profile', { avatar_url: data.publicUrl });
        await refreshProfile();
        setProfileMsg('Profile picture updated!');
      }
    } catch (err) {
      setProfileErr(err.message || 'Unable to upload avatar.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileErr('');
    setProfileMsg('');
    if (fullName.trim().length < 2) {
      setProfileErr('Full name must be at least 2 characters.');
      return;
    }
    setSavingProfile(true);
    try {
      await api.put('/profile', {
        full_name: fullName.trim(),
        home_city: homeCity.trim(),
        bio: bio.trim(),
        preferred_currency: preferredCurrency,
        avatar_url: avatarUrl || null,
      });
      await refreshProfile();
      setProfileMsg('Profile settings saved.');
    } catch (err) {
      setProfileErr(err.message || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPassErr('');
    setPassMsg('');
    if (newPassword.length < 6) {
      setPassErr('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPassErr('Passwords do not match.');
      return;
    }
    setSavingPass(true);
    try {
      await updatePassword(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      setPassMsg('Password changed successfully.');
    } catch (err) {
      setPassErr(err.message || 'Unable to change password.');
    } finally {
      setSavingPass(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading profile & travel stats..." />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1D2420]">
          Profile &amp; Settings
        </h1>
        <p className="text-sm text-[#5A655E] mt-1">
          Manage your account details, security preferences, and personal travel stats.
        </p>
      </div>

      {/* Travel Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[#5A655E]">
              Total Trips Joined
            </p>
            <p className="font-display text-2xl font-bold text-[#1D2420] mt-1">
              {travelStats.totalTrips}
            </p>
          </div>
          <div className="h-11 w-11 rounded-2xl bg-[#164E3B]/10 text-[#164E3B] flex items-center justify-center">
            <Luggage className="h-5 w-5" />
          </div>
        </Card>

        <Card className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[#5A655E]">
              Completed Adventures
            </p>
            <p className="font-display text-2xl font-bold text-[#1D2420] mt-1">
              {travelStats.completedTrips}
            </p>
          </div>
          <div className="h-11 w-11 rounded-2xl bg-[#F59E0B]/15 text-[#B45309] flex items-center justify-center">
            <Compass className="h-5 w-5" />
          </div>
        </Card>

        <Card className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[#5A655E]">
              Total Expenses Paid
            </p>
            <p className="font-display text-2xl font-bold text-[#1D2420] mt-1">
              {formatCurrency(travelStats.totalPaid)}
            </p>
          </div>
          <div className="h-11 w-11 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <Wallet className="h-5 w-5" />
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Form */}
        <Card className="lg:col-span-2">
          <h2 className="font-display text-lg font-bold text-[#1D2420] mb-5">
            Personal Information
          </h2>

          {profileErr && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{profileErr}</span>
            </div>
          )}
          {profileMsg && (
            <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{profileMsg}</span>
            </div>
          )}

          <div className="flex items-center gap-4 mb-6">
            <div className="relative">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={fullName}
                  className="h-18 w-18 rounded-2xl object-cover border border-[#E5E9E2]"
                />
              ) : (
                <div className="h-18 w-18 rounded-2xl bg-[#164E3B] text-white text-xl font-bold flex items-center justify-center">
                  {getInitials(fullName || user?.email)}
                </div>
              )}
              {supabase && (
                <label
                  title="Upload profile picture"
                  className="absolute -bottom-1.5 -right-1.5 h-8 w-8 rounded-full bg-[#F59E0B] text-white flex items-center justify-center shadow-md cursor-pointer hover:bg-[#D97706]"
                >
                  <Camera className="h-4 w-4" />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    disabled={uploadingAvatar}
                    className="hidden"
                  />
                </label>
              )}
            </div>
            <div>
              <p className="font-display font-bold text-base text-[#1D2420]">
                {fullName || 'Traveler'}
              </p>
              <p className="text-xs text-[#5A655E]">{user?.email}</p>
              {uploadingAvatar && (
                <p className="text-xs text-[#164E3B] mt-1">Uploading profile picture...</p>
              )}
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
              <Input
                label="Home city"
                value={homeCity}
                onChange={(e) => setHomeCity(e.target.value)}
                placeholder="e.g., Bengaluru"
              />
            </div>

            <Select
              label="Preferred currency"
              value={preferredCurrency}
              onChange={(e) => setPreferredCurrency(e.target.value)}
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
              <option value="JPY">JPY (¥)</option>
            </Select>

            <Textarea
              label="Travel bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Window seat loyalist, coffee snob, loves mountain trails..."
              rows={3}
            />

            <Button type="submit" loading={savingProfile}>
              Save Profile Changes
            </Button>
          </form>
        </Card>

        {/* Security & Password */}
        <div className="space-y-6">
          <Card>
            <h2 className="font-display text-lg font-bold text-[#1D2420] mb-4">
              Change Password
            </h2>

            {passErr && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                {passErr}
              </div>
            )}
            {passMsg && (
              <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
                {passMsg}
              </div>
            )}

            <form onSubmit={handleChangePassword} className="space-y-3.5">
              <Input
                label="New password"
                type="password"
                icon={Lock}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
                required
              />
              <Input
                label="Confirm password"
                type="password"
                icon={Lock}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                required
              />
              <Button type="submit" variant="outline" loading={savingPass} className="w-full">
                Update Password
              </Button>
            </form>
          </Card>

          <Card>
            <h3 className="font-display text-base font-bold text-[#1D2420] mb-3">Your Trips</h3>
            {myTrips.length === 0 ? (
              <p className="text-xs text-[#5A655E]">No trips yet.</p>
            ) : (
              <div className="space-y-2.5">
                {myTrips.slice(0, 5).map((t) => (
                  <Link
                    key={t.id}
                    to={`/trips/${t.id}`}
                    className="block p-3 rounded-xl bg-[#F8F9F5] hover:bg-[#EEF2EB] transition-colors"
                  >
                    <p className="text-sm font-semibold text-[#1D2420] truncate">{t.name}</p>
                    <p className="text-xs text-[#5A655E] truncate">
                      {t.destination} • {formatDateRange(t.start_date, t.end_date)}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
