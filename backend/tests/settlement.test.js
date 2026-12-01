import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSplitRows, calculateTripBalances } from '../utils/settlement.js';

test('buildSplitRows splits ₹18,000 equally among 6 friends at ₹3,000 each', () => {
  const friends = ['u1', 'u2', 'u3', 'u4', 'u5', 'u6'];
  const rows = buildSplitRows({
    amount: 18000,
    splitType: 'equal',
    participantIds: friends,
  });

  assert.equal(rows.length, 6);
  for (const row of rows) {
    assert.equal(row.share_amount, 3000);
  }
});

test('buildSplitRows preserves exact sum when amount has indivisible remainder', () => {
  const rows = buildSplitRows({
    amount: 100,
    splitType: 'equal',
    participantIds: ['u1', 'u2', 'u3'],
  });

  const sum = Number(rows.reduce((acc, r) => acc + r.share_amount, 0).toFixed(2));
  assert.equal(sum, 100);
  assert.deepEqual(
    rows.map((r) => r.share_amount),
    [33.34, 33.33, 33.33]
  );
});

test('buildSplitRows rejects mismatched custom split total', () => {
  assert.throws(
    () =>
      buildSplitRows({
        amount: 1000,
        splitType: 'custom',
        customSplits: [
          { user_id: 'u1', share_amount: 400 },
          { user_id: 'u2', share_amount: 500 },
        ],
      }),
    /must equal expense amount/
  );
});

test('calculateTripBalances matches prompt example: 6 friends spend ₹18,000', () => {
  const members = [
    { user_id: 'u1', full_name: 'Aarav' },
    { user_id: 'u2', full_name: 'Maya' },
    { user_id: 'u3', full_name: 'Rohan' },
    { user_id: 'u4', full_name: 'Priya' },
    { user_id: 'u5', full_name: 'Kabir' },
    { user_id: 'u6', full_name: 'Ananya' },
  ];

  // Aarav paid 12,000; Maya paid 6,000 -> total 18,000 -> 3,000 share each
  const expenses = [
    {
      amount: 12000,
      category: 'Accommodation',
      paid_by: 'u1',
      expense_splits: members.map((m) => ({ user_id: m.user_id, share_amount: 2000 })),
    },
    {
      amount: 6000,
      category: 'Transport',
      paid_by: 'u2',
      expense_splits: members.map((m) => ({ user_id: m.user_id, share_amount: 1000 })),
    },
  ];

  const result = calculateTripBalances({ members, expenses });
  assert.equal(result.totalExpenses, 18000);

  const aarav = result.memberBalances.find((m) => m.user_id === 'u1');
  const maya = result.memberBalances.find((m) => m.user_id === 'u2');
  const rohan = result.memberBalances.find((m) => m.user_id === 'u3');

  assert.equal(aarav.paid, 12000);
  assert.equal(aarav.share, 3000);
  assert.equal(aarav.receives, 9000);

  assert.equal(maya.paid, 6000);
  assert.equal(maya.share, 3000);
  assert.equal(maya.receives, 3000);

  assert.equal(rohan.paid, 0);
  assert.equal(rohan.share, 3000);
  assert.equal(rohan.owes, 3000);

  // 4 debtors each owe 3,000 -> 4 minimum settlements total (3 pay Aarav, 1 pays Maya)
  assert.equal(result.settlements.length, 4);
  const totalSettled = result.settlements.reduce((sum, s) => sum + s.amount, 0);
  assert.equal(totalSettled, 12000);
});
