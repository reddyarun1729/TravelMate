import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Wallet,
  ArrowRight,
  Trash2,
  Receipt,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from 'recharts';
import Card from '../ui/Card';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import Modal from '../ui/Modal';
import EmptyState from '../ui/EmptyState';
import LoadingSpinner from '../ui/LoadingSpinner';
import { Input, Select, Textarea } from '../ui/Input';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency, formatDate, getInitials } from '../../utils/formatters';

const CATEGORIES = [
  'Transport',
  'Food',
  'Accommodation',
  'Activities',
  'Shopping',
  'Miscellaneous',
];

const CHART_COLORS = ['#164E3B', '#F59E0B', '#2E7D5B', '#0F3729', '#D97706', '#6B7A72'];

export default function ExpensesTab({ trip, members = [], userRole }) {
  const { user } = useAuth();
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState({
    totalExpenses: 0,
    memberBalances: [],
    settlements: [],
    categoryTotals: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    title: '',
    amount: '',
    category: 'Food',
    paid_by: user?.id || members[0]?.user_id || '',
    expense_date: new Date().toISOString().slice(0, 10),
    description: '',
    split_type: 'equal',
    participant_ids: members.map((m) => m.user_id),
    custom_splits: {},
  });

  const loadExpenses = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.get(`/trips/${trip.id}/expenses`);
      setExpenses(data.expenses || []);
      setSummary(
        data.summary || {
          totalExpenses: 0,
          memberBalances: [],
          settlements: [],
          categoryTotals: [],
        }
      );
    } catch (err) {
      setError(err.message || 'Could not load trip expenses.');
    } finally {
      setLoading(false);
    }
  }, [trip.id]);

  useEffect(() => {
    loadExpenses();
  }, [loadExpenses]);

  const openAddModal = () => {
    const allIds = members.map((m) => m.user_id);
    const defaultCustom = {};
    allIds.forEach((id) => {
      defaultCustom[id] = '';
    });
    setForm({
      title: '',
      amount: '',
      category: 'Food',
      paid_by: user?.id || allIds[0] || '',
      expense_date: new Date().toISOString().slice(0, 10),
      description: '',
      split_type: 'equal',
      participant_ids: allIds,
      custom_splits: defaultCustom,
    });
    setError('');
    setModalOpen(true);
  };

  const toggleParticipant = (uid) => {
    setForm((prev) => {
      const exists = prev.participant_ids.includes(uid);
      const nextIds = exists
        ? prev.participant_ids.filter((id) => id !== uid)
        : [...prev.participant_ids, uid];
      return { ...prev, participant_ids: nextIds };
    });
  };

  const customTotal = useMemo(() => {
    return Object.values(form.custom_splits).reduce((sum, v) => sum + (Number(v) || 0), 0);
  }, [form.custom_splits]);

  const handleSaveExpense = async (e) => {
    e.preventDefault();
    setError('');

    const amountNum = Number(form.amount);
    if (!form.title.trim()) {
      setError('Expense title is required.');
      return;
    }
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      setError('Enter a valid amount greater than zero.');
      return;
    }

    let payload = {
      title: form.title.trim(),
      amount: amountNum,
      category: form.category,
      paid_by: form.paid_by,
      expense_date: form.expense_date,
      description: form.description.trim(),
      split_type: form.split_type,
      participant_ids: form.participant_ids,
      custom_splits: [],
    };

    if (form.split_type === 'equal') {
      payload.participant_ids = members.map((m) => m.user_id);
    } else if (form.split_type === 'selected') {
      if (form.participant_ids.length === 0) {
        setError('Select at least one participant.');
        return;
      }
    } else if (form.split_type === 'custom') {
      if (Math.abs(customTotal - amountNum) > 0.02) {
        setError(
          `Custom split total (${formatCurrency(customTotal)}) must match expense amount (${formatCurrency(amountNum)}).`
        );
        return;
      }
      payload.custom_splits = Object.entries(form.custom_splits)
        .filter(([, val]) => Number(val) > 0)
        .map(([user_id, val]) => ({ user_id, share_amount: Number(val) }));
    }

    setSubmitting(true);
    try {
      await api.post(`/trips/${trip.id}/expenses`, payload);
      setModalOpen(false);
      await loadExpenses();
    } catch (err) {
      setError(err.message || 'Could not record expense.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteExpense = async (expenseId) => {
    if (!window.confirm('Delete this expense and recalculate group settlements?')) return;
    try {
      await api.delete(`/trips/${trip.id}/expenses/${expenseId}`);
      await loadExpenses();
    } catch (err) {
      setError(err.message || 'Unable to delete expense.');
    }
  };

  const budget = Number(trip?.total_budget || 0);
  const budgetPct = budget > 0 ? Math.min(100, Math.round((summary.totalExpenses / budget) * 100)) : 0;
  const perPersonAvg = members.length > 0 ? summary.totalExpenses / members.length : 0;

  if (loading) return <LoadingSpinner label="Calculating expenses & settlements..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#1D2420]">
            Expenses &amp; Smart Splitter
          </h2>
          <p className="text-sm text-[#5A655E]">
            Track shared costs and settle group balances in minimum transactions.
          </p>
        </div>
        <Button onClick={openAddModal}>
          <Plus className="h-4 w-4" />
          Add Expense
        </Button>
      </div>

      {error && !modalOpen && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Top Financial Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <p className="text-xs font-medium uppercase tracking-wider text-[#5A655E]">
            Total Trip Expenses
          </p>
          <p className="font-display text-2xl font-bold text-[#1D2420] mt-1">
            {formatCurrency(summary.totalExpenses)}
          </p>
          {budget > 0 && (
            <div className="mt-3">
              <div className="flex justify-between text-xs text-[#5A655E] mb-1">
                <span>{budgetPct}% of budget used</span>
                <span>{formatCurrency(budget)}</span>
              </div>
              <div className="h-2 rounded-full bg-[#EEF2EB] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    summary.totalExpenses > budget ? 'bg-red-500' : 'bg-[#164E3B]'
                  }`}
                  style={{ width: `${budgetPct}%` }}
                />
              </div>
            </div>
          )}
        </Card>

        <Card>
          <p className="text-xs font-medium uppercase tracking-wider text-[#5A655E]">
            Average Share / Person
          </p>
          <p className="font-display text-2xl font-bold text-[#1D2420] mt-1">
            {formatCurrency(perPersonAvg)}
          </p>
          <p className="text-xs text-[#5A655E] mt-2">
            Across {members.length} trip {members.length === 1 ? 'member' : 'members'}
          </p>
        </Card>

        <Card>
          <p className="text-xs font-medium uppercase tracking-wider text-[#5A655E]">
            Settlements Needed
          </p>
          <p className="font-display text-2xl font-bold text-[#164E3B] mt-1">
            {summary.settlements.length}{' '}
            <span className="text-sm font-normal text-[#5A655E]">
              {summary.settlements.length === 1 ? 'transfer' : 'transfers'}
            </span>
          </p>
          <p className="text-xs text-[#5A655E] mt-2">
            Optimized to minimum practical payments
          </p>
        </Card>
      </div>

      {/* Settlement Summary & Category Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <h3 className="font-display text-lg font-bold text-[#1D2420] mb-4">
            Settlement Summary
          </h3>

          {summary.settlements.length === 0 ? (
            <div className="rounded-2xl bg-[#F8F9F5] p-6 text-center">
              <CheckCircle2 className="h-8 w-8 text-[#164E3B] mx-auto mb-2" />
              <p className="font-medium text-sm text-[#1D2420]">Everyone is all settled up!</p>
              <p className="text-xs text-[#5A655E] mt-1">
                No pending balances between trip members.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {summary.settlements.map((s, idx) => (
                <div
                  key={`${s.from_user_id}-${s.to_user_id}-${idx}`}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-[#F8F9F5] border border-[#E5E9E2]"
                >
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-semibold text-sm text-[#1D2420]">{s.from_name}</span>
                    <span className="text-xs text-[#5A655E]">pays</span>
                    <ArrowRight className="h-4 w-4 text-[#F59E0B]" />
                    <span className="font-semibold text-sm text-[#164E3B]">{s.to_name}</span>
                  </div>
                  <span className="font-display font-bold text-base text-[#1D2420] bg-white px-3.5 py-1.5 rounded-xl border border-[#E5E9E2] self-start sm:self-auto">
                    {formatCurrency(s.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Individual Balances Table */}
          {summary.memberBalances.length > 0 && (
            <div className="mt-6 pt-5 border-t border-[#E5E9E2]">
              <h4 className="font-display text-sm font-bold uppercase tracking-wider text-[#5A655E] mb-3">
                Member Breakdown
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="text-xs text-[#5A655E] border-b border-[#E5E9E2]">
                      <th className="pb-2.5 font-medium">Member</th>
                      <th className="pb-2.5 font-medium text-right">Paid</th>
                      <th className="pb-2.5 font-medium text-right">Share</th>
                      <th className="pb-2.5 font-medium text-right">Net Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E9E2]">
                    {summary.memberBalances.map((mb) => (
                      <tr key={mb.user_id}>
                        <td className="py-3 flex items-center gap-2.5">
                          <div className="h-7 w-7 rounded-full bg-[#164E3B]/10 text-[#164E3B] text-[11px] font-bold flex items-center justify-center shrink-0">
                            {getInitials(mb.full_name)}
                          </div>
                          <span className="font-medium text-[#1D2420]">{mb.full_name}</span>
                        </td>
                        <td className="py-3 text-right font-medium text-[#1D2420]">
                          {formatCurrency(mb.paid)}
                        </td>
                        <td className="py-3 text-right text-[#5A655E]">
                          {formatCurrency(mb.share)}
                        </td>
                        <td className="py-3 text-right">
                          {mb.receives > 0 ? (
                            <Badge tone="emerald">Gets {formatCurrency(mb.receives)}</Badge>
                          ) : mb.owes > 0 ? (
                            <Badge tone="amber">Owes {formatCurrency(mb.owes)}</Badge>
                          ) : (
                            <Badge tone="neutral">Settled</Badge>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </Card>

        {/* Category Breakdown Chart */}
        <Card className="flex flex-col">
          <h3 className="font-display text-lg font-bold text-[#1D2420] mb-2">
            Spend by Category
          </h3>
          {summary.categoryTotals.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-center text-sm text-[#5A655E]">
              <Wallet className="h-8 w-8 text-[#164E3B]/40 mb-2" />
              Add expenses to see category distribution.
            </div>
          ) : (
            <>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={summary.categoryTotals}
                      dataKey="amount"
                      nameKey="category"
                      innerRadius={50}
                      outerRadius={78}
                      paddingAngle={3}
                    >
                      {summary.categoryTotals.map((entry, idx) => (
                        <Cell key={entry.category} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val) => formatCurrency(val)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 mt-2">
                {summary.categoryTotals.map((cat, idx) => (
                  <div key={cat.category} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                      />
                      <span className="text-[#49544D] font-medium">{cat.category}</span>
                    </div>
                    <span className="font-semibold text-[#1D2420]">
                      {formatCurrency(cat.amount)}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>
      </div>

      {/* Expense Ledger */}
      <div className="space-y-3">
        <h3 className="font-display text-lg font-bold text-[#1D2420]">Expense History</h3>
        {expenses.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title="No expenses added yet"
            description="Log shared transport, stays, meals, or activity tickets and choose how to split them."
            action={
              <Button onClick={openAddModal}>
                <Plus className="h-4 w-4" />
                Add First Expense
              </Button>
            }
          />
        ) : (
          <Card padding="p-0" className="divide-y divide-[#E5E9E2]">
            {expenses.map((exp) => {
              const canDelete =
                exp.created_by === user?.id || ['owner', 'admin'].includes(userRole);
              return (
                <div
                  key={exp.id}
                  className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F8F9F5] transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-display font-bold text-base text-[#1D2420]">
                        {exp.title}
                      </h4>
                      <Badge tone="forest">{exp.category}</Badge>
                      <Badge tone="neutral">{exp.split_type} split</Badge>
                    </div>
                    <p className="text-xs text-[#5A655E]">
                      Paid by <span className="font-semibold text-[#1D2420]">{exp.paid_by_name}</span> •{' '}
                      {formatDate(exp.expense_date)} • Split among {exp.splits?.length || 0} people
                    </p>
                    {exp.description && (
                      <p className="text-xs text-[#5A655E]">{exp.description}</p>
                    )}
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <span className="font-display font-bold text-lg text-[#1D2420]">
                      {formatCurrency(exp.amount)}
                    </span>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDeleteExpense(exp.id)}
                        aria-label="Delete expense"
                        className="p-2 rounded-xl text-[#5A655E] hover:text-red-600 hover:bg-white transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </Card>
        )}
      </div>

      {/* Add Expense Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Trip Expense"
        subtitle="Record who paid and select how the cost should be split."
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSaveExpense} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          <Input
            label="Expense title"
            value={form.title}
            onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
            placeholder="e.g., Hillside Villa Booking"
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Amount (₹)"
              type="number"
              min="1"
              step="0.01"
              value={form.amount}
              onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))}
              placeholder="18000"
              required
            />
            <Select
              label="Category"
              value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Paid by"
              value={form.paid_by}
              onChange={(e) => setForm((p) => ({ ...p, paid_by: e.target.value }))}
            >
              {members.map((m) => (
                <option key={m.user_id} value={m.user_id}>
                  {m.full_name}
                </option>
              ))}
            </Select>
            <Input
              label="Date"
              type="date"
              value={form.expense_date}
              onChange={(e) => setForm((p) => ({ ...p, expense_date: e.target.value }))}
              required
            />
          </div>

          <Textarea
            label="Description (optional)"
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            placeholder="Notes or receipt reference..."
            rows={2}
          />

          {/* Splitting options */}
          <div className="space-y-3 pt-2 border-t border-[#E5E9E2]">
            <label className="block text-sm font-medium text-[#1D2420]">Split option</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { key: 'equal', label: 'Equal Split' },
                { key: 'selected', label: 'Selected Members' },
                { key: 'custom', label: 'Custom Amounts' },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, split_type: opt.key }))}
                  className={`h-10 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    form.split_type === opt.key
                      ? 'bg-[#164E3B] text-white border-[#164E3B]'
                      : 'bg-white text-[#49544D] border-[#DCE2D8] hover:bg-[#F8F9F5]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {form.split_type === 'equal' && (
              <p className="text-xs text-[#5A655E] bg-[#F8F9F5] rounded-xl px-3.5 py-2.5">
                Split equally across all {members.length} trip members (
                {members.length > 0 && Number(form.amount) > 0
                  ? `${formatCurrency(Number(form.amount) / members.length)} / person`
                  : '₹0 / person'}
                ).
              </p>
            )}

            {form.split_type === 'selected' && (
              <div className="space-y-2 bg-[#F8F9F5] rounded-xl p-3">
                <p className="text-xs text-[#5A655E]">
                  Choose participants ({form.participant_ids.length} selected):
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {members.map((m) => {
                    const checked = form.participant_ids.includes(m.user_id);
                    return (
                      <label
                        key={m.user_id}
                        className="flex items-center gap-2 text-sm text-[#1D2420] cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleParticipant(m.user_id)}
                          className="rounded accent-[#164E3B]"
                        />
                        <span className="truncate">{m.full_name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {form.split_type === 'custom' && (
              <div className="space-y-2.5 bg-[#F8F9F5] rounded-xl p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#5A655E]">Enter share per member</span>
                  <span
                    className={`font-semibold ${
                      Math.abs(customTotal - (Number(form.amount) || 0)) <= 0.02
                        ? 'text-emerald-700'
                        : 'text-amber-700'
                    }`}
                  >
                    Total: {formatCurrency(customTotal)} / {formatCurrency(Number(form.amount) || 0)}
                  </span>
                </div>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {members.map((m) => (
                    <div key={m.user_id} className="flex items-center justify-between gap-3">
                      <span className="text-sm text-[#1D2420] truncate">{m.full_name}</span>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={form.custom_splits[m.user_id] || ''}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            custom_splits: { ...p.custom_splits, [m.user_id]: e.target.value },
                          }))
                        }
                        placeholder="0"
                        className="w-28 h-9 rounded-lg border border-[#DCE2D8] bg-white px-2.5 text-sm text-right"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="pt-3 flex justify-end gap-3 border-t border-[#E5E9E2]">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              Save Expense
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
