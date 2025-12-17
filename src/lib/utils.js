import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function formatINR(number) {
  if (number === undefined || number === null || isNaN(number)) return "₹0";
  const isNegative = number < 0;
  const absNumber = Math.abs(number);
  
  // Convert to string and split integer/decimal
  const [integerPart, decimalPart] = absNumber.toString().split(".");
  
  // Format integer part with Indian system (2,2,3)
  // Last 3 digits
  let lastThree = integerPart.substring(integerPart.length - 3);
  let otherNumbers = integerPart.substring(0, integerPart.length - 3);
  
  if (otherNumbers !== "") {
    lastThree = "," + lastThree;
  }
  
  // Regex to insert commas every 2 digits for the rest
  const formattedInteger = otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + lastThree;
  
  let result = formattedInteger;
  if (decimalPart) {
    result += "." + decimalPart.substring(0, 2); // Limit to 2 decimal places
  }
  
  return (isNegative ? "-" : "") + "₹" + result;
}
