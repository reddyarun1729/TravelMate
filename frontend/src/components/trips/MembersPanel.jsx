import { useCallback, useEffect, useState } from 'react';
import {
  UserPlus,
  Link2,
  Copy,
  Check,
  Trash2,
  Shield,
  Crown,
  Mail,
  AlertCircle,
} from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import { Input, Select } from '../ui/Input';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { getInitials } from '../../utils/formatters';

export default function MembersPanel({ tripId, members = [], userRole, maxGroupSize, onChanged }) {
  const { user } = useAuth();
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('member');
  const [inviteLink, setInviteLink] = useState('');
  const [copied, setCopied] = useState(false);
  const [invitations, setInvitations] = useState([]);
  const [loadingInvite, setLoadingInvite] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const isManager = userRole === 'owner' || userRole === 'admin';
  const isOwner = userRole === 'owner';

  const loadInvitations = useCallback(async () => {
    if (!isManager) return;
    try {
      const data = await api.get(`/trips/${tripId}/invitations`);
      setInvitations(data.invitations || []);
    } catch {
      // Ignore if unauthorized
    }
  }, [isManager, tripId]);

  useEffect(() => {
    loadInvitations();
  }, [loadInvitations]);

  const handleSendEmailInvite = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!inviteEmail.trim()) {
      setError('Enter an email address or generate a shareable link below.');
      return;
    }
    setLoadingInvite(true);
    try {
      const res = await api.post(`/trips/${tripId}/invitations`, {
        email: inviteEmail.trim(),
        role: inviteRole,
      });
      setInviteEmail('');
      setInviteLink(res.inviteUrl);
      setSuccess(`Invitation sent! You can also share the generated invite link.`);
      await loadInvitations();
    } catch (err) {
      setError(err.message || 'Failed to send invitation.');
    } finally {
      setLoadingInvite(false);
    }
  };

  const handleGenerateLink = async () => {
    setError('');
    setSuccess('');
    setLoadingInvite(true);
    try {
      const res = await api.post(`/trips/${tripId}/invitations`, {
        email: '',
        role: inviteRole,
      });
      setInviteLink(res.inviteUrl);
      setSuccess('Shareable invitation link generated!');
      await loadInvitations();
    } catch (err) {
      setError(err.message || 'Failed to generate link.');
    } finally {
      setLoadingInvite(false);
    }
  };

  const handleCopyLink = async () => {
    if (!inviteLink) return;
    await navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRoleChange = async (memberId, newRole) => {
    setError('');
    try {
      await api.patch(`/trips/${tripId}/members/${memberId}`, { role: newRole });
      await onChanged?.();
    } catch (err) {
      setError(err.message || 'Unable to update member role.');
    }
  };

  const handleRemoveMember = async (member) => {
    const isSelf = member.user_id === user?.id;
    const confirmed = window.confirm(
      isSelf ? 'Leave this trip?' : `Remove ${member.full_name} from this trip?`
    );
    if (!confirmed) return;
    setError('');
    try {
      await api.delete(`/trips/${tripId}/members/${member.id}`);
      await onChanged?.();
    } catch (err) {
      setError(err.message || 'Unable to remove member.');
    }
  };

  const roleBadge = (role) => {
    if (role === 'owner') return <Badge tone="forest"><Crown className="h-3 w-3" /> Trip Owner</Badge>;
    if (role === 'admin') return <Badge tone="amber"><Shield className="h-3 w-3" /> Trip Admin</Badge>;
    return <Badge tone="neutral">Member</Badge>;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-4">
        <Card>
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-display text-lg font-bold text-[#1D2420]">
                Travel Group ({members.length} / {maxGroupSize})
              </h3>
              <p className="text-xs text-[#5A655E] mt-0.5">
                Roles control who can edit trip settings, invite friends, or manage members.
              </p>
            </div>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="divide-y divide-[#E5E9E2]">
            {members.map((m) => {
              const isSelf = m.user_id === user?.id;
              const canRemove =
                isSelf ||
                (isOwner && m.role !== 'owner') ||
                (userRole === 'admin' && m.role === 'member');

              return (
                <div
                  key={m.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {m.avatar_url ? (
                      <img
                        src={m.avatar_url}
                        alt={m.full_name}
                        className="h-10 w-10 rounded-full object-cover border border-[#E5E9E2]"
                      />
                    ) : (
                      <div className="h-10 w-10 rounded-full bg-[#164E3B] text-white text-xs font-bold flex items-center justify-center shrink-0">
                        {getInitials(m.full_name)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1D2420] truncate">
                        {m.full_name} {isSelf && <span className="text-xs text-[#5A655E]">(You)</span>}
                      </p>
                      <p className="text-xs text-[#5A655E] truncate">{m.email}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 self-end sm:self-auto">
                    {isOwner && !isSelf ? (
                      <select
                        value={m.role}
                        onChange={(e) => handleRoleChange(m.id, e.target.value)}
                        aria-label={`Role for ${m.full_name}`}
                        className="h-8 rounded-lg border border-[#DCE2D8] bg-white px-2.5 text-xs font-medium text-[#1D2420]"
                      >
                        <option value="owner">Trip Owner</option>
                        <option value="admin">Trip Admin</option>
                        <option value="member">Member</option>
                      </select>
                    ) : (
                      roleBadge(m.role)
                    )}

                    {canRemove && (
                      <button
                        type="button"
                        onClick={() => handleRemoveMember(m)}
                        title={isSelf ? 'Leave trip' : 'Remove member'}
                        className="p-1.5 rounded-lg text-[#5A655E] hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Invite Friends Sidebar */}
      <div className="space-y-4">
        <Card>
          <div className="flex items-center gap-2 mb-3">
            <div className="h-9 w-9 rounded-xl bg-[#164E3B]/10 text-[#164E3B] flex items-center justify-center">
              <UserPlus className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-[#1D2420]">Invite Friends</h3>
              <p className="text-xs text-[#5A655E]">Email invite or shareable link</p>
            </div>
          </div>

          {!isManager ? (
            <p className="text-sm text-[#5A655E] bg-[#F8F9F5] rounded-xl p-3.5">
              Only the Trip Owner or Trip Admins can send new invitations.
            </p>
          ) : (
            <div className="space-y-4">
              {success && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800">
                  {success}
                </div>
              )}

              <form onSubmit={handleSendEmailInvite} className="space-y-3">
                <Input
                  label="Friend's email"
                  type="email"
                  icon={Mail}
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="friend@example.com"
                />
                <Select
                  label="Assign role"
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                >
                  <option value="member">Member</option>
                  <option value="admin">Trip Admin</option>
                </Select>
                <Button type="submit" loading={loadingInvite} className="w-full">
                  Send Email Invitation
                </Button>
              </form>

              <div className="pt-3 border-t border-[#E5E9E2] space-y-2.5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleGenerateLink}
                  loading={loadingInvite}
                  className="w-full"
                >
                  <Link2 className="h-4 w-4" />
                  Generate Invite Link
                </Button>

                {inviteLink && (
                  <div className="flex items-center gap-2 bg-[#F8F9F5] border border-[#DCE2D8] rounded-xl p-2">
                    <input
                      type="text"
                      readOnly
                      value={inviteLink}
                      className="flex-1 text-xs bg-transparent text-[#1D2420] focus:outline-none truncate"
                    />
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="px-2.5 py-1.5 rounded-lg bg-[#164E3B] text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                )}
              </div>

              {invitations.length > 0 && (
                <div className="pt-3 border-t border-[#E5E9E2]">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#5A655E] mb-2">
                    Recent Invitations
                  </p>
                  <div className="space-y-2 max-h-44 overflow-y-auto">
                    {invitations.slice(0, 6).map((inv) => (
                      <div
                        key={inv.id}
                        className="flex items-center justify-between text-xs bg-[#F8F9F5] rounded-lg px-2.5 py-2"
                      >
                        <span className="truncate font-medium text-[#1D2420]">
                          {inv.invitee_email || 'Shareable link'}
                        </span>
                        <Badge
                          tone={
                            inv.status === 'accepted'
                              ? 'emerald'
                              : inv.status === 'rejected'
                              ? 'red'
                              : 'amber'
                          }
                        >
                          {inv.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
