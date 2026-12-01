import { AppError } from '../middleware/errorHandler.js';

const toCents = (val) => Math.round(Number(val) * 100);
const fromCents = (cents) => Number((cents / 100).toFixed(2));

export function buildSplitRows({ amount, splitType, participantIds, customSplits }) {
  const totalCents = toCents(amount);
  if (!Number.isFinite(totalCents) || totalCents <= 0) {
    throw new AppError('Expense amount must be greater than zero.', 400);
  }

  if (splitType === 'custom') {
    if (!Array.isArray(customSplits) || customSplits.length === 0) {
      throw new AppError('Custom split requires participant share amounts.', 400);
    }

    const deduped = new Map();
    for (const item of customSplits) {
      const shareCents = toCents(item.share_amount);
      if (shareCents < 0) {
        throw new AppError('Custom split share cannot be negative.', 400);
      }
      deduped.set(item.user_id, (deduped.get(item.user_id) || 0) + shareCents);
    }

    const sumCents = Array.from(deduped.values()).reduce((acc, v) => acc + v, 0);
    if (Math.abs(sumCents - totalCents) > 1) {
      throw new AppError(
        `Custom split total (${fromCents(sumCents)}) must equal expense amount (${fromCents(totalCents)}).`,
        400
      );
    }

    const rows = Array.from(deduped.entries())
      .filter(([, cents]) => cents > 0)
      .map(([user_id, cents]) => ({ user_id, share_amount: fromCents(cents) }));

    if (rows.length === 0) {
      throw new AppError('At least one participant must have a positive share.', 400);
    }
    return rows;
  }

  // 'equal' or 'selected'
  const uniqueIds = Array.from(new Set(participantIds || [])).filter(Boolean);
  if (uniqueIds.length === 0) {
    throw new AppError('Select at least one participant to split the expense.', 400);
  }

  const count = uniqueIds.length;
  const baseShare = Math.floor(totalCents / count);
  const remainder = totalCents - baseShare * count;

  return uniqueIds.map((user_id, index) => ({
    user_id,
    share_amount: fromCents(baseShare + (index < remainder ? 1 : 0)),
  }));
}

export function calculateTripBalances({ members = [], expenses = [] }) {
  const memberMap = new Map();

  for (const m of members) {
    const uid = m.user_id || m.id;
    memberMap.set(uid, {
      user_id: uid,
      full_name: m.full_name || m.profiles?.full_name || m.email || 'Member',
      email: m.email || m.profiles?.email || '',
      avatar_url: m.avatar_url || m.profiles?.avatar_url || null,
      paidCents: 0,
      shareCents: 0,
    });
  }

  const categoryTotalsCents = {};
  let totalCents = 0;

  for (const exp of expenses) {
    const amountCents = toCents(exp.amount);
    totalCents += amountCents;

    const cat = exp.category || 'Miscellaneous';
    categoryTotalsCents[cat] = (categoryTotalsCents[cat] || 0) + amountCents;

    if (exp.paid_by) {
      if (!memberMap.has(exp.paid_by)) {
        memberMap.set(exp.paid_by, {
          user_id: exp.paid_by,
          full_name: exp.paid_by_name || 'Former Member',
          email: '',
          avatar_url: null,
          paidCents: 0,
          shareCents: 0,
        });
      }
      memberMap.get(exp.paid_by).paidCents += amountCents;
    }

    const splits = exp.expense_splits || exp.splits || [];
    for (const split of splits) {
      const uid = split.user_id;
      if (!memberMap.has(uid)) {
        memberMap.set(uid, {
          user_id: uid,
          full_name: split.full_name || 'Former Member',
          email: '',
          avatar_url: null,
          paidCents: 0,
          shareCents: 0,
        });
      }
      memberMap.get(uid).shareCents += toCents(split.share_amount);
    }
  }

  const creditors = [];
  const debtors = [];
  const memberBalances = [];

  for (const entry of memberMap.values()) {
    const netCents = entry.paidCents - entry.shareCents;
    memberBalances.push({
      user_id: entry.user_id,
      full_name: entry.full_name,
      email: entry.email,
      avatar_url: entry.avatar_url,
      paid: fromCents(entry.paidCents),
      share: fromCents(entry.shareCents),
      netBalance: fromCents(netCents),
      owes: netCents < 0 ? fromCents(Math.abs(netCents)) : 0,
      receives: netCents > 0 ? fromCents(netCents) : 0,
    });

    if (netCents > 0) {
      creditors.push({ user_id: entry.user_id, full_name: entry.full_name, cents: netCents });
    } else if (netCents < 0) {
      debtors.push({ user_id: entry.user_id, full_name: entry.full_name, cents: -netCents });
    }
  }

  // Sort largest balances first to minimize number of transactions
  creditors.sort((a, b) => b.cents - a.cents);
  debtors.sort((a, b) => b.cents - a.cents);

  const settlements = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const settleCents = Math.min(debtor.cents, creditor.cents);

    if (settleCents > 0) {
      settlements.push({
        from_user_id: debtor.user_id,
        from_name: debtor.full_name,
        to_user_id: creditor.user_id,
        to_name: creditor.full_name,
        amount: fromCents(settleCents),
      });
    }

    debtor.cents -= settleCents;
    creditor.cents -= settleCents;

    if (debtor.cents === 0) i += 1;
    if (creditor.cents === 0) j += 1;
  }

  const categoryTotals = Object.entries(categoryTotalsCents).map(([category, cents]) => ({
    category,
    amount: fromCents(cents),
  }));

  return {
    totalExpenses: fromCents(totalCents),
    memberBalances,
    settlements,
    categoryTotals,
  };
}
