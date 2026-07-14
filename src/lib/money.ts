/**
 * Money utilities — the ONLY place currency is formatted or converted.
 * All amounts are stored and computed as integer paise (CLAUDE.md §8);
 * floats never touch currency math. Percentages are expressed in basis
 * points (1% = 100 bps) so discount/tax math stays in integers too.
 */

export function assertPaise(value: number, label = "amount"): void {
  if (!Number.isSafeInteger(value)) {
    throw new TypeError(`${label} must be an integer number of paise, got ${value}`);
  }
}

export function rupeesToPaise(rupees: number): number {
  const paise = Math.round(rupees * 100);
  assertPaise(paise, "converted amount");
  return paise;
}

export function paiseToRupees(paise: number): number {
  assertPaise(paise);
  return paise / 100;
}

/** Formats integer paise as Indian-locale INR, e.g. 250000 → "₹2,500". */
export function formatPaise(paise: number): string {
  assertPaise(paise);
  const wholeRupees = paise % 100 === 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: wholeRupees ? 0 : 2,
    maximumFractionDigits: wholeRupees ? 0 : 2,
  }).format(paise / 100);
}

/** Integer basis-point application with half-up rounding: (amount * bps) / 10000. */
export function applyBps(paise: number, bps: number): number {
  assertPaise(paise);
  if (!Number.isSafeInteger(bps) || bps < 0) {
    throw new TypeError(`bps must be a non-negative integer, got ${bps}`);
  }
  return Math.round((paise * bps) / 10_000);
}

export function addPaise(...amounts: number[]): number {
  return amounts.reduce((sum, a) => {
    assertPaise(a);
    return sum + a;
  }, 0);
}

export function multiplyPaise(unitPaise: number, quantity: number): number {
  assertPaise(unitPaise, "unit price");
  if (!Number.isSafeInteger(quantity) || quantity < 0) {
    throw new TypeError(`quantity must be a non-negative integer, got ${quantity}`);
  }
  return unitPaise * quantity;
}
