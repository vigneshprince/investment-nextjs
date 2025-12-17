export const RD_options = {
  "Daily": 365,
  "Weekly": 7,
  "Monthly": 12,
  "Yearly": 1
};

export const RD_options_list = Object.keys(RD_options);

export const months = [
  "", "January", "February", "March", "April", "May", "June", 
  "July", "August", "September", "October", "November", "December"
];

// Provide default people, but this should likely be dynamic or fetched if possible, 
// using the hardcoded list from python for now as requested.
export const people = ["Vignesh", "Maheswari", "Ravikumar", "Shivani"];

export const yrs_options = ["Inf", ...Array.from({ length: 14 }, (_, i) => (i + 1).toString())];

export const types_data = ["FD", "RD", "MF/Stock"];

export const inv_filter_ways = ["Default", "Investment", "Maturity"];
