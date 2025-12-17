import { RD_options } from "./consts";
import { differenceInDays, differenceInMonths, differenceInYears } from "date-fns";
import { calculateRDTotalInvested } from "@/lib/rd_calculations";

export function getDuration(startDate, endDate, unit) {
  const start = new Date(startDate);
  const end = new Date(endDate);

  if (unit === 'Yearly') {
    return differenceInYears(end, start);
  } else if (unit === 'Monthly') {
    // months_diff in python was years_diff * 12 + months_diff
    return differenceInMonths(end, start);
  } else if (unit === 'Weekly') {
    const days = differenceInDays(end, start);
    return Math.floor(days / 7);
  } else if (unit === 'Daily') {
    return differenceInDays(end, start);
  }
  return 0;
}

export function calculateCumulativeInterest(invAmount, percent, matDate, invDate, freq, type) {
  const principal = Number(invAmount) || 0;
  const rate = Number(percent) / 100;
  const start = new Date(invDate);
  const end = new Date(matDate);

  // Guard: if dates are invalid
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return principal;

  if (type === 'FD') {
    // principal * (1 + (rate / n)) ** (n * time)
    // In python: time = mat_date.year - inv_date.year (Year difference!) 
    // Wait, python code: time = mat_date.year - inv_date.year
    // If it's less than a year, it might be 0? Python's logic seems to rely on integer year diff for FD?
    // Let's check python usage: `mat_date.year - inv_date.year`. Yes.
    // This might be imprecise for FDs less than a year, but mimicking python logic.
    // Actually, usually FD is year based in this logic.
    let time = end.getFullYear() - start.getFullYear();
    if (time === 0 && end > start) time = (end - start) / (1000 * 60 * 60 * 24 * 365); // Fallback if 0?
    // But strict porting:
    // Python: time = mat_date.year - inv_date.year
    // If inv_date is 2023-12-31 and mat_date is 2024-01-01, diff is 1.
    
    // To be safer and more accurate generally, we might want exact years, 
    // but to START with strict porting:
    time = end.getFullYear() - start.getFullYear();
    const n = 1;
    return Math.floor(principal * Math.pow((1 + (rate / n)), (n * time)));
  } else {
    // RD Logic
    // n = RD_options[freq]
    // rate_div = rate / n
    // total_frequency = get_duration(inv_date, mat_date, freq)
    // res = principal * (((1 + rate_div) ** total_frequency - 1) / rate_div) * (1 + rate_div)
    
    const n = RD_options[freq] || 12;
    const rateDiv = rate / n;
    
    // Recalculate duration using exact same logic as python
    const totalFrequency = getDuration(start, end, freq);
    
    if (rateDiv === 0) return principal * totalFrequency; // Avoid divide by zero

    return principal * (((Math.pow(1 + rateDiv, totalFrequency) - 1) / rateDiv) * (1 + rateDiv));
  }
}

/**
 * Calculates the current value of the investment as of today (compounded till now).
 * @param {Object} inv Investment object
 * @returns {number} Current compounded value
 */
export function calculateCurrentMaturity(inv) {
  if (!inv.invest_date || !inv.maturity_date || !inv.investment_value) return 0;

  const start = new Date(inv.invest_date);
  const end = new Date(Math.min(new Date(), new Date(inv.maturity_date)));
  
  if (start > end) return Number(inv.investment_value) || 0;

  const principal = Number(inv.investment_value) || 0;
  const rate = Number(inv.percent_return) / 100;

  if (rate === 0) {
    if (inv.type === 'FD') return principal;
    if (inv.type === 'RD') {
       return calculateRDTotalInvested(inv);
    }
  }

  if (inv.type === 'FD') {
    // Formula for FD compounded: P * (1 + r/n)^(n*t)
    // Assuming annual compounding if not specified, or match existing logic?
    // Existing logic assumes n=1 (Annual).
    const n = 1;
    // Time in years (exact float)
    const timeInYears = differenceInDays(end, start) / 365.0;
    
    return Math.floor(principal * Math.pow((1 + (rate / n)), (n * timeInYears)));

  } else if (inv.type === 'RD') {
    // For RD: Sum of FV of each installment paid so far.
    // This is more precise than using the RD formula for partial periods.
    // Or we can approximate: Treat as single RD created at start, with duration = time elapsed?
    // The standard RD formula calculates maturity for a generic duration.
    // Let's reuse the RD logic but with `end` as date.
    
    const freq = inv.freq || "Monthly";
    const n = RD_options[freq] || 12; // compounding freq
    const rateDiv = rate / n;
    
    // Total installments paid/due till now
    let installments = 0;
    
    // We need exact duration in terms of frequency units for the RD formula to work "as a block".
    // Alternatively, just calculate total accumulated amount if we stopped today?
    // RD logic in calculateCumulativeInterest uses `getDuration` which returns integer units.
    // Let's use getDuration for integer periods passed.
    
    const totalFrequency = getDuration(start, end, freq);
    
    // However, RD formula `P * (((1+r)^n - 1)/r) * (1+r)` calculates value of N installments.
    // If we have paid `totalFrequency` installments, this formula gives the value.
    // This assumes we paid regularly.
    
    if (rateDiv === 0) return principal * totalFrequency;
    
    return principal * (((Math.pow(1 + rateDiv, totalFrequency) - 1) / rateDiv) * (1 + rateDiv));
  }
  
  return 0;
}
