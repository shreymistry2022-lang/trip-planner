import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  roundCurrency,
  convertCurrency,
  calculateMonthlyBudgetSummary,
  calculateOutstanding,
  calculateExpenseSplit,
  calculateGroupSettlements,
  calculateCostPerTraveller,
} from "../finance.ts";

describe("Financial Calculation Engine", () => {
  it("rounds monetary values safely to 2 decimal places", () => {
    assert.equal(roundCurrency(10.005), 10.01);
    assert.equal(roundCurrency(0.1 + 0.2), 0.3);
    assert.equal(roundCurrency(NaN), 0);
  });

  it("converts currencies accurately and guards invalid rates", () => {
    assert.equal(convertCurrency(100, 0.92), 92);
    assert.equal(convertCurrency(33.33, 1.5), 50);
    assert.throws(() => convertCurrency(100, 0));
    assert.throws(() => convertCurrency(100, -1.2));
  });

  it("calculates monthly budget summary excluding cancelled/refunded/deleted expenses", () => {
    const summary = calculateMonthlyBudgetSummary({
      plannedBudget: 1500,
      expenses: [
        { base_amount: 400, payment_status: "paid" },
        { base_amount: 300, payment_status: "partially_paid" },
        { base_amount: 200, payment_status: "cancelled" },
        { base_amount: 150, payment_status: "refunded" },
        { base_amount: 500, payment_status: "paid", is_deleted: true },
      ],
      committedBookings: [
        { total_price: 1000, deposit_paid: 300, status: "partially_paid" },
        { total_price: 500, deposit_paid: 0, status: "cancelled" },
      ],
    });

    assert.equal(summary.actualSpending, 700);
    assert.equal(summary.amountPaid, 400);
    assert.equal(summary.committedUpcoming, 700);
    assert.equal(summary.remainingBudget, 800);
    assert.equal(summary.percentUsed, 46.67);
    assert.equal(summary.isOverBudget, false);
  });

  it("tracks partial payments and overpayments accurately", () => {
    const step1 = calculateOutstanding(1000, [300]);
    assert.equal(step1.outstanding, 700);
    assert.equal(step1.status, "partially_paid");

    const step2 = calculateOutstanding(1000, [300, 400]);
    assert.equal(step2.outstanding, 300);

    const step3 = calculateOutstanding(1000, [300, 400, 300]);
    assert.equal(step3.outstanding, 0);
    assert.equal(step3.status, "paid");

    const overpaid = calculateOutstanding(1000, [1200]);
    assert.equal(overpaid.outstanding, 0);
    assert.equal(overpaid.overpaidCredit, 200);
    assert.equal(overpaid.status, "overpaid");
  });

  it("splits expenses equally with exact cent remainder distribution", () => {
    const shares = calculateExpenseSplit(100, "equal", [
      { travellerId: "a" },
      { travellerId: "b" },
      { travellerId: "c" },
    ]);
    const total = roundCurrency(
      shares.reduce((s, x) => s + x.shareAmount, 0)
    );
    assert.equal(total, 100);
    assert.equal(shares[0].shareAmount, 33.34);
    assert.equal(shares[1].shareAmount, 33.33);
    assert.equal(shares[2].shareAmount, 33.33);
  });

  it("validates custom, percentage, and weighted splits", () => {
    assert.throws(() =>
      calculateExpenseSplit(100, "custom", [
        { travellerId: "a", customAmount: 40 },
        { travellerId: "b", customAmount: 40 },
      ])
    );

    const pct = calculateExpenseSplit(250, "percentage", [
      { travellerId: "a", percentage: 60 },
      { travellerId: "b", percentage: 40 },
    ]);
    assert.equal(pct[0].shareAmount, 150);
    assert.equal(pct[1].shareAmount, 100);

    const weighted = calculateExpenseSplit(300, "weighted", [
      { travellerId: "a", weight: 2 },
      { travellerId: "b", weight: 1 },
    ]);
    assert.equal(weighted[0].shareAmount, 200);
    assert.equal(weighted[1].shareAmount, 100);
  });

  it("calculates group settlement balances and minimizes transfers", () => {
    const { balances, suggestedTransfers } = calculateGroupSettlements({
      travellers: [
        { id: "a", name: "Person A" },
        { id: "b", name: "Person B" },
        { id: "c", name: "Person C" },
        { id: "d", name: "Person D" },
      ],
      expenses: [
        { id: "e1", base_amount: 2000, paid_by_traveller_id: "a", payment_status: "paid" },
        { id: "e2", base_amount: 500, paid_by_traveller_id: "b", payment_status: "paid" },
        { id: "e3", base_amount: 500, paid_by_traveller_id: "c", payment_status: "paid" },
        { id: "e4", base_amount: 1000, paid_by_traveller_id: "d", payment_status: "paid" },
      ],
      shares: [
        { expense_id: "e1", traveller_id: "a", share_amount: 500, is_included: true },
        { expense_id: "e1", traveller_id: "b", share_amount: 500, is_included: true },
        { expense_id: "e1", traveller_id: "c", share_amount: 500, is_included: true },
        { expense_id: "e1", traveller_id: "d", share_amount: 500, is_included: true },
        { expense_id: "e2", traveller_id: "a", share_amount: 125, is_included: true },
        { expense_id: "e2", traveller_id: "b", share_amount: 125, is_included: true },
        { expense_id: "e2", traveller_id: "c", share_amount: 125, is_included: true },
        { expense_id: "e2", traveller_id: "d", share_amount: 125, is_included: true },
        { expense_id: "e3", traveller_id: "a", share_amount: 125, is_included: true },
        { expense_id: "e3", traveller_id: "b", share_amount: 125, is_included: true },
        { expense_id: "e3", traveller_id: "c", share_amount: 125, is_included: true },
        { expense_id: "e3", traveller_id: "d", share_amount: 125, is_included: true },
        { expense_id: "e4", traveller_id: "a", share_amount: 250, is_included: true },
        { expense_id: "e4", traveller_id: "b", share_amount: 250, is_included: true },
        { expense_id: "e4", traveller_id: "c", share_amount: 250, is_included: true },
        { expense_id: "e4", traveller_id: "d", share_amount: 250, is_included: true },
      ],
    });

    assert.equal(balances.find((x) => x.travellerId === "a")?.netBalance, 1000);
    assert.equal(balances.find((x) => x.travellerId === "b")?.netBalance, -500);
    assert.equal(balances.find((x) => x.travellerId === "c")?.netBalance, -500);
    assert.equal(balances.find((x) => x.travellerId === "d")?.netBalance, 0);
    assert.equal(suggestedTransfers.length, 2);
  });

  it("guards against division by zero in per-person cost", () => {
    assert.equal(calculateCostPerTraveller(4000, 4), 1000);
    assert.equal(calculateCostPerTraveller(4000, 0), 0);
    assert.equal(calculateCostPerTraveller(4000, -2), 0);
  });
});
