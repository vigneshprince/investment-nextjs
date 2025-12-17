import { RD_options } from "./consts";
import { differenceInDays, differenceInMonths, differenceInYears } from "date-fns";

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
