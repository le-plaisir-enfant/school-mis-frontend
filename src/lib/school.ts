/** Facts taken from the school's own documents (registration form and payment structure 2026-2027). */

/** Accounts printed on the payment structure. Shown when recording a bank payment. */
export const SCHOOL_ACCOUNTS = [
  "BK 000460775745618",
  "Equity Bank 4026201077536",
  "Goshen Finance 673100764235",
  "BK 100003222165 (Transport)",
].map((a) => ({ value: a, label: a }));

export const PAYMENT_METHODS = ["CASH", "BANK", "MOBILE_MONEY"];

export const FEE_CATEGORIES = ["Tuition", "Meals", "Coaching", "Books", "Supplies", "Uniform", "Registration", "Insurance", "ICT", "Transport", "Other"].map((c) => ({ value: c, label: c }));

export const FEE_FREQUENCIES = [
  { value: "TERMLY", label: "Every term" },
  { value: "YEARLY", label: "Once a year" },
  { value: "ONCE", label: "Once only" },
];

/** Choices listed on the registration form under "Child's personality". */
export const PERSONALITIES = ["Shy", "Dynamic", "Sociable", "Slow", "Adapts quickly"].map((p) => ({ value: p, label: p }));

export const LEGAL_REPRESENTATIVES = [
  { value: "FATHER", label: "Father" },
  { value: "MOTHER", label: "Mother" },
  { value: "GUARDIAN", label: "Guardian" },
];

export const PROVINCES = ["Kigali City", "Northern", "Southern", "Eastern", "Western"].map((p) => ({ value: p, label: p }));
