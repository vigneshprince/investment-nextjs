import { differenceInMonths, differenceInWeeks, differenceInDays, differenceInYears } from "date-fns";

/**
 * Calculates the total accumulated investment amount for an RD based on frequency and dates.
 * @param {Object} inv The investment object containing invest_date, maturity_date, freq, investment_value.
 * @returns {number} The total calculated deposited amount.
 */
export function calculateRDTotalInvested(inv) {
  if (inv.type !== 'RD' || !inv.invest_date) {
    return Number(inv.investment_value) || 0;
  }

  const start = new Date(inv.invest_date);
  // Cap at maturity date or today, whichever is earlier
  const end = inv.maturity_date ? new Date(Math.min(new Date(), new Date(inv.maturity_date))) : new Date();
  
  // If start is in future, invested is 0 (or maybe just initial? usually 0 if not started)
  if (start > end) return 0;

  let installments = 0;
  const freq = inv.freq || "Monthly";

  if (freq === "Monthly") {
    installments = differenceInMonths(end, start);
    if (end >= start) installments += 1;
  } else if (freq === "Weekly") {
    installments = differenceInWeeks(end, start);
    if (end >= start) installments += 1;
  } else if (freq === "Daily") {
    installments = differenceInDays(end, start);
    if (end >= start) installments += 1;
  } else if (freq === "Quarterly") {
    installments = Math.floor(differenceInMonths(end, start) / 3);
    if (end >= start) installments += 1;
  } else if (freq === "Yearly") {
    installments = differenceInYears(end, start);
    if (end >= start) installments += 1;
  } else {
    // Default to Monthly
    installments = differenceInMonths(end, start) + 1;
  }
  
  installments = Math.max(1, installments);
  return (Number(inv.investment_value) || 0) * installments;
}
