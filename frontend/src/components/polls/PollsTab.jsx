import { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Vote,
  Lock,
  CheckCircle2,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
} from 'recharts';
import Card from '../ui/Card';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import Modal from '../ui/Modal';
import EmptyState from '../ui/EmptyState';
import LoadingSpinner from '../ui/LoadingSpinner';
import { Input, Select } from '../ui/Input';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const POLL_CATEGORIES = [
  { value: 'destination', label: 'Destination' },
  { value: 'dates', label: 'Travel Dates' },
  { value: 'hotel', label: 'Hotel / Stay' },
  { value: 'activity', label: 'Activity' },
  { value: 'other', label: 'Other' },
];

export default function PollsTab({ tripId, userRole }) {
  const { user } = useAuth();
  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [question, setQuestion] = useState('');
  const [category, setCategory] = useState('destination');
  const [options, setOptions] = useState(['', '']);

  const loadPolls = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.get(`/trips/${tripId}/polls`);
      setPolls(data.polls || []);
    } catch (err) {
      setError(err.message || 'Unable to load polls.');
    } finally {
      setLoading(false);
    }
  }, [tripId]);

  useEffect(() => {
    loadPolls();
  }, [loadPolls]);

  const handleAddOptionField = () => {
    if (options.length >= 10) return;
    setOptions((prev) => [...prev, '']);
  };

  const handleOptionChange = (idx, value) => {
    setOptions((prev) => prev.map((o, i) => (i === idx ? value : o)));
  };

  const handleRemoveOptionField = (idx) => {
    if (options.length <= 2) return;
    setOptions((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleCreatePoll = async (e) => {
    e.preventDefault();
    setError('');
    const cleanOpts = options.map((o) => o.trim()).filter(Boolean);
    if (question.trim().length < 3) {
      setError('Enter a poll question.');
      return;
    }
    if (cleanOpts.length < 2) {
      setError('Provide at least two poll options.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post(`/trips/${tripId}/polls`, {
        question: question.trim(),
        category,
        options: cleanOpts,
      });
      setModalOpen(false);
      setQuestion('');
      setCategory('destination');
      setOptions(['', '']);
      await loadPolls();
    } catch (err) {
      setError(err.message || 'Could not create poll.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVote = async (pollId, optionId) => {
    setError('');
    try {
      await api.post(`/polls/${pollId}/vote`, { option_id: optionId });
      await loadPolls();
    } catch (err) {
      setError(err.message || 'Could not submit vote.');
    }
  };

  const handleClosePoll = async (pollId) => {
    if (!window.confirm('Close this poll? Members will no longer be able to vote.')) return;
    setError('');
    try {
      await api.post(`/polls/${pollId}/close`, {});
      await loadPolls();
    } catch (err) {
      setError(err.message || 'Could not close poll.');
    }
  };

  if (loading) return <LoadingSpinner label="Loading group polls..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#1D2420]">Group Polls</h2>
          <p className="text-sm text-[#5A655E]">
            Vote on destinations, travel dates, and stays — one vote per member.
          </p>
        </div>
        <Button
          onClick={() => {
            setError('');
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Create Poll
        </Button>
      </div>

      {error && !modalOpen && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {polls.length === 0 ? (
        <EmptyState
          icon={Vote}
          title="No polls created yet"
          description="Let your group vote on hotels, dates, or restaurants instead of debating in chat."
          action={
            <Button onClick={() => setModalOpen(true)}>
              <Plus className="h-4 w-4" />
              Create First Poll
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {polls.map((poll) => {
            const hasVoted = Boolean(poll.user_voted_option_id);
            const canClose =
              !poll.is_closed &&
              (poll.created_by === user?.id || ['owner', 'admin'].includes(userRole));

            const chartData = poll.options.map((o) => ({
              name: o.option_text.length > 18 ? `${o.option_text.slice(0, 18)}…` : o.option_text,
              votes: o.vote_count,
              isSelected: o.id === poll.user_voted_option_id,
            }));

            return (
              <Card key={poll.id} className="flex flex-col justify-between gap-5">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge tone="forest">{poll.category}</Badge>
                        {poll.is_closed ? (
                          <Badge tone="neutral">
                            <Lock className="h-3 w-3" /> Closed
                          </Badge>
                        ) : (
                          <Badge tone="amber">Open</Badge>
                        )}
                      </div>
                      <h3 className="font-display text-lg font-bold text-[#1D2420] pt-1">
                        {poll.question}
                      </h3>
                      <p className="text-xs text-[#5A655E]">
                        By {poll.created_by_name} • {poll.total_votes}{' '}
                        {poll.total_votes === 1 ? 'vote' : 'votes'}
                      </p>
                    </div>
                    {canClose && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleClosePoll(poll.id)}
                      >
                        Close Poll
                      </Button>
                    )}
                  </div>

                  {/* Voting Options */}
                  <div className="mt-4 space-y-2.5">
                    {poll.options.map((opt) => {
                      const isUserChoice = poll.user_voted_option_id === opt.id;
                      const disabled = hasVoted || poll.is_closed;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={disabled}
                          onClick={() => handleVote(poll.id, opt.id)}
                          className={`w-full text-left relative overflow-hidden rounded-xl border p-3 transition-all ${
                            isUserChoice
                              ? 'border-[#164E3B] bg-[#164E3B]/5'
                              : disabled
                              ? 'border-[#E5E9E2] bg-[#F8F9F5]'
                              : 'border-[#DCE2D8] bg-white hover:border-[#164E3B] cursor-pointer'
                          }`}
                        >
                          <div
                            className="absolute inset-y-0 left-0 bg-[#164E3B]/10 transition-all duration-500"
                            style={{ width: `${opt.percentage}%` }}
                          />
                          <div className="relative z-10 flex items-center justify-between gap-3">
                            <span className="text-sm font-medium text-[#1D2420] flex items-center gap-2">
                              {isUserChoice && (
                                <CheckCircle2 className="h-4 w-4 text-[#164E3B] shrink-0" />
                              )}
                              {opt.option_text}
                            </span>
                            <span className="text-xs font-bold text-[#164E3B] shrink-0">
                              {opt.vote_count} ({opt.percentage}%)
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Results Bar Chart */}
                {poll.total_votes > 0 && (
                  <div className="pt-4 border-t border-[#E5E9E2]">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#5A655E] mb-2">
                      Results Breakdown
                    </p>
                    <div className="h-36 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData} layout="vertical" margin={{ left: 0, right: 16 }}>
                          <XAxis type="number" allowDecimals={false} hide />
                          <YAxis
                            type="category"
                            dataKey="name"
                            width={110}
                            tick={{ fontSize: 11, fill: '#49544D' }}
                          />
                          <Tooltip />
                          <Bar dataKey="votes" radius={[0, 8, 8, 0]} barSize={18}>
                            {chartData.map((entry, idx) => (
                              <Cell
                                key={idx}
                                fill={entry.isSelected ? '#F59E0B' : '#164E3B'}
                              />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Create Poll Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Group Poll"
        subtitle="Ask your travel squad to vote on key trip decisions."
      >
        <form onSubmit={handleCreatePoll} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          <Select
            label="Poll category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {POLL_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </Select>

          <Input
            label="Question"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="e.g., Which hotel should we book in Kyoto?"
            required
          />

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-[#1D2420]">Options</label>
              {options.length < 10 && (
                <button
                  type="button"
                  onClick={handleAddOptionField}
                  className="text-xs font-semibold text-[#164E3B] hover:underline cursor-pointer"
                >
                  + Add option
                </button>
              )}
            </div>
            <div className="space-y-2">
              {options.map((opt, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) => handleOptionChange(idx, e.target.value)}
                    placeholder={`Option ${idx + 1}`}
                    required={idx < 2}
                    className="flex-1 h-10 rounded-xl border border-[#DCE2D8] bg-white px-3 text-sm text-[#1D2420] focus:outline-none focus:border-[#164E3B]"
                  />
                  {options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveOptionField(idx)}
                      className="p-2 text-[#5A655E] hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 flex justify-end gap-3 border-t border-[#E5E9E2]">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              Launch Poll
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
