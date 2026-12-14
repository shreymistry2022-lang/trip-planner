/**
 * Centralized, decimal-safe financial calculation utilities for Trip Planner.
 * All monetary arithmetic rounds to 2 decimal places using integer-cent precision
 * to prevent floating-point drift and ensure consistent totals.
 */

export function roundCurrency(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function toCents(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100);
}

export function fromCents(cents: number): number {
  if (!Number.isFinite(cents)) return 0;
  return cents / 100;
}

export function convertCurrency(
  amount: number,
  exchangeRate: number
): number {
  if (!Number.isFinite(amount) || amount < 0) return 0;
  if (!Number.isFinite(exchangeRate) || exchangeRate <= 0) {
    throw new Error("Exchange rate must be a positive number");
  }
  return roundCurrency(amount * exchangeRate);
}

export interface BudgetSummary {
  plannedBudget: number;
  actualSpending: number;
  committedUpcoming: number;
  amountPaid: number;
  remainingBudget: number;
  percentUsed: number;
  isOverBudget: boolean;
}

export function calculateMonthlyBudgetSummary(params: {
  plannedBudget: number;
  expenses: Array<{
    base_amount: number;
    payment_status: string;
    is_deleted?: boolean;
  }>;
  committedBookings?: Array<{
    total_price: number;
    deposit_paid: number;
    status: string;
  }>;
}): BudgetSummary {
  const plannedBudget = roundCurrency(Math.max(0, params.plannedBudget));
  const activeExpenses = params.expenses.filter(
    (e) =>
      !e.is_deleted &&
      e.payment_status !== "cancelled" &&
      e.payment_status !== "refunded"
  );

  const actualSpending = roundCurrency(
    activeExpenses.reduce((sum, e) => sum + Math.max(0, e.base_amount), 0)
  );

  const amountPaid = roundCurrency(
    activeExpenses
      .filter((e) => e.payment_status === "paid")
      .reduce((sum, e) => sum + Math.max(0, e.base_amount), 0)
  );

  const committedUpcoming = roundCurrency(
    (params.committedBookings || [])
      .filter(
        (b) =>
          b.status !== "cancelled" &&
          b.status !== "completed" &&
          b.status !== "researching"
      )
      .reduce(
        (sum, b) => sum + Math.max(0, b.total_price - b.deposit_paid),
        0
      )
  );

  const remainingBudget = roundCurrency(plannedBudget - actualSpending);
  const percentUsed =
    plannedBudget > 0
      ? roundCurrency((actualSpending / plannedBudget) * 100)
      : 0;

  return {
    plannedBudget,
    actualSpending,
    committedUpcoming,
    amountPaid,
    remainingBudget,
    percentUsed,
    isOverBudget: actualSpending > plannedBudget && plannedBudget > 0,
  };
}

export interface OutstandingResult {
  totalCost: number;
  totalPaid: number;
  outstanding: number;
  overpaidCredit: number;
  status: "unpaid" | "partially_paid" | "paid" | "overpaid";
}

export function calculateOutstanding(
  recordedCost: number,
  paymentsRecorded: number[]
): OutstandingResult {
  const totalCost = roundCurrency(Math.max(0, recordedCost));
  const totalPaid = roundCurrency(
    paymentsRecorded.reduce((sum, p) => sum + Math.max(0, p), 0)
  );
  const diff = roundCurrency(totalCost - totalPaid);

  if (diff < 0) {
    return {
      totalCost,
      totalPaid,
      outstanding: 0,
      overpaidCredit: roundCurrency(Math.abs(diff)),
      status: "overpaid",
    };
  }
  if (diff === 0 && totalCost > 0) {
    return {
      totalCost,
      totalPaid,
      outstanding: 0,
      overpaidCredit: 0,
      status: "paid",
    };
  }
  if (totalPaid > 0 && diff > 0) {
    return {
      totalCost,
      totalPaid,
      outstanding: diff,
      overpaidCredit: 0,
      status: "partially_paid",
    };
  }
  return {
    totalCost,
    totalPaid,
    outstanding: totalCost,
    overpaidCredit: 0,
    status: "unpaid",
  };
}

export interface SplitParticipantInput {
  travellerId: string;
  customAmount?: number;
  percentage?: number;
  weight?: number;
  included?: boolean;
}

export interface SplitAllocation {
  travellerId: string;
  shareAmount: number;
  sharePercentage: number;
}

/**
 * Splits a shared expense across participants using exact cent distribution
 * so the sum of shares ALWAYS equals totalAmount to the exact cent.
 */
export function calculateExpenseSplit(
  totalAmount: number,
  method: "equal" | "custom" | "percentage" | "weighted" | "selected",
  participants: SplitParticipantInput[]
): SplitAllocation[] {
  const safeTotal = roundCurrency(Math.max(0, totalAmount));
  const totalCents = toCents(safeTotal);

  const active = participants.filter((p) => p.included !== false);
  if (active.length === 0 || totalCents === 0) {
    return participants.map((p) => ({
      travellerId: p.travellerId,
      shareAmount: 0,
      sharePercentage: 0,
    }));
  }

  if (method === "equal" || method === "selected") {
    const baseCents = Math.floor(totalCents / active.length);
    let remainder = totalCents - baseCents * active.length;
    const allocations = new Map<string, number>();

    for (const p of active) {
      const extra = remainder > 0 ? 1 : 0;
      if (remainder > 0) remainder -= 1;
      allocations.set(p.travellerId, baseCents + extra);
    }

    return participants.map((p) => {
      const cents = allocations.get(p.travellerId) ?? 0;
      const amt = fromCents(cents);
      return {
        travellerId: p.travellerId,
        shareAmount: amt,
        sharePercentage:
          safeTotal > 0 ? roundCurrency((amt / safeTotal) * 100) : 0,
      };
    });
  }

  if (method === "custom") {
    const sumCustom = roundCurrency(
      active.reduce((s, p) => s + Math.max(0, p.customAmount ?? 0), 0)
    );
    if (Math.abs(sumCustom - safeTotal) > 0.01) {
      throw new Error(
        `Custom split amounts (${sumCustom.toFixed(2)}) must equal the total expense (${safeTotal.toFixed(2)})`
      );
    }
    return participants.map((p) => {
      const amt =
        p.included === false ? 0 : roundCurrency(Math.max(0, p.customAmount ?? 0));
      return {
        travellerId: p.travellerId,
        shareAmount: amt,
        sharePercentage:
          safeTotal > 0 ? roundCurrency((amt / safeTotal) * 100) : 0,
      };
    });
  }

  if (method === "percentage") {
    const sumPct = roundCurrency(
      active.reduce((s, p) => s + Math.max(0, p.percentage ?? 0), 0)
    );
    if (Math.abs(sumPct - 100) > 0.01) {
      throw new Error(
        `Percentage splits (${sumPct.toFixed(2)}%) must total 100%`
      );
    }
    let allocatedCents = 0;
    const result = participants.map((p, idx) => {
      if (p.included === false) {
        return { travellerId: p.travellerId, shareAmount: 0, sharePercentage: 0 };
      }
      const pct = Math.max(0, p.percentage ?? 0);
      const isLastActive =
        active[active.length - 1].travellerId === p.travellerId &&
        participants.findIndex((x) => x.travellerId === p.travellerId) === idx;
      const cents = isLastActive
        ? totalCents - allocatedCents
        : Math.round((totalCents * pct) / 100);
      allocatedCents += cents;
      return {
        travellerId: p.travellerId,
        shareAmount: fromCents(cents),
        sharePercentage: roundCurrency(pct),
      };
    });
    return result;
  }

  // Weighted split
  const totalWeight = active.reduce(
    (s, p) => s + Math.max(0, p.weight ?? 1),
    0
  );
  if (totalWeight <= 0) {
    throw new Error("Total weight must be greater than zero");
  }
  let allocatedCents = 0;
  return participants.map((p) => {
    if (p.included === false) {
      return { travellerId: p.travellerId, shareAmount: 0, sharePercentage: 0 };
    }
    const w = Math.max(0, p.weight ?? 1);
    const isLast = active[active.length - 1].travellerId === p.travellerId;
    const cents = isLast
      ? totalCents - allocatedCents
      : Math.round((totalCents * w) / totalWeight);
    allocatedCents += cents;
    const amt = fromCents(cents);
    return {
      travellerId: p.travellerId,
      shareAmount: amt,
      sharePercentage:
        safeTotal > 0 ? roundCurrency((amt / safeTotal) * 100) : 0,
    };
  });
}

export interface TravellerBalance {
  travellerId: string;
  name: string;
  totalPaid: number;
  totalShare: number;
  settlementsSent: number;
  settlementsReceived: number;
  netBalance: number;
}

export interface SuggestedTransfer {
  fromTravellerId: string;
  fromName: string;
  toTravellerId: string;
  toName: string;
  amount: number;
}

/**
 * Calculates each traveller's net balance:
 * Net Balance = (Amount Paid - Assigned Share) + Settlements Sent - Settlements Received
 * Positive balance = owed money. Negative balance = owes money.
 */
export function calculateGroupSettlements(params: {
  travellers: Array<{ id: string; name: string }>;
  expenses: Array<{
    id: string;
    base_amount: number;
    paid_by_traveller_id: string | null;
    payment_status: string;
    is_deleted?: boolean;
  }>;
  shares: Array<{
    expense_id: string;
    traveller_id: string;
    share_amount: number;
    is_included: boolean;
  }>;
  settlements?: Array<{
    from_traveller_id: string;
    to_traveller_id: string;
    amount: number;
    status: "pending" | "paid";
  }>;
}): {
  balances: TravellerBalance[];
  suggestedTransfers: SuggestedTransfer[];
} {
  const paidMap = new Map<string, number>();
  const shareMap = new Map<string, number>();
  const sentMap = new Map<string, number>();
  const receivedMap = new Map<string, number>();

  const validExpenseIds = new Set<string>();
  for (const exp of params.expenses) {
    if (
      exp.is_deleted ||
      exp.payment_status === "cancelled" ||
      exp.payment_status === "refunded"
    ) {
      continue;
    }
    validExpenseIds.add(exp.id);
    if (exp.paid_by_traveller_id) {
      paidMap.set(
        exp.paid_by_traveller_id,
        (paidMap.get(exp.paid_by_traveller_id) ?? 0) + exp.base_amount
      );
    }
  }

  for (const sh of params.shares) {
    if (!validExpenseIds.has(sh.expense_id) || !sh.is_included) continue;
    shareMap.set(
      sh.traveller_id,
      (shareMap.get(sh.traveller_id) ?? 0) + sh.share_amount
    );
  }

  for (const st of params.settlements ?? []) {
    if (st.status !== "paid") continue;
    sentMap.set(
      st.from_traveller_id,
      (sentMap.get(st.from_traveller_id) ?? 0) + st.amount
    );
    receivedMap.set(
      st.to_traveller_id,
      (receivedMap.get(st.to_traveller_id) ?? 0) + st.amount
    );
  }

  const balances: TravellerBalance[] = params.travellers.map((t) => {
    const totalPaid = roundCurrency(paidMap.get(t.id) ?? 0);
    const totalShare = roundCurrency(shareMap.get(t.id) ?? 0);
    const settlementsSent = roundCurrency(sentMap.get(t.id) ?? 0);
    const settlementsReceived = roundCurrency(receivedMap.get(t.id) ?? 0);
    const netBalance = roundCurrency(
      totalPaid - totalShare + settlementsSent - settlementsReceived
    );
    return {
      travellerId: t.id,
      name: t.name,
      totalPaid,
      totalShare,
      settlementsSent,
      settlementsReceived,
      netBalance,
    };
  });

  // Greedy min-transfer algorithm
  const creditors = balances
    .filter((b) => b.netBalance > 0.009)
    .map((b) => ({ ...b, remaining: toCents(b.netBalance) }))
    .sort((a, b) => b.remaining - a.remaining);

  const debtors = balances
    .filter((b) => b.netBalance < -0.009)
    .map((b) => ({ ...b, remaining: toCents(Math.abs(b.netBalance)) }))
    .sort((a, b) => b.remaining - a.remaining);

  const suggestedTransfers: SuggestedTransfer[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const transferCents = Math.min(debtor.remaining, creditor.remaining);

    if (transferCents > 0) {
      suggestedTransfers.push({
        fromTravellerId: debtor.travellerId,
        fromName: debtor.name,
        toTravellerId: creditor.travellerId,
        toName: creditor.name,
        amount: fromCents(transferCents),
      });
    }

    debtor.remaining -= transferCents;
    creditor.remaining -= transferCents;

    if (debtor.remaining === 0) i += 1;
    if (creditor.remaining === 0) j += 1;
  }

  return { balances, suggestedTransfers };
}

export function calculateCostPerTraveller(
  totalTripCost: number,
  travellerCount: number
): number {
  if (travellerCount <= 0) return 0;
  return roundCurrency(Math.max(0, totalTripCost) / travellerCount);
}
