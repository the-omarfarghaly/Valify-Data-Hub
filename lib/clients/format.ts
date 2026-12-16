/** Number formats for the Clients pages: thousands separators, percentages without decimals unless under 10. */

const COUNT = new Intl.NumberFormat("en-US");

export function formatCount(n: number): string {
  return COUNT.format(Math.round(n));
}

/** 38.4 -> "38%", 4.13 -> "4.1%". `value` is already in percent. */
export function formatPercent(value: number): string {
  const abs = Math.abs(value);
  const oneDecimal = Math.round(abs * 10) / 10;
  const text = oneDecimal === 0 ? "0" : oneDecimal < 10 ? String(oneDecimal) : String(Math.round(abs));
  return `${value < 0 && text !== "0" ? "-" : ""}${text}%`;
}

/** 6.2 -> "+6%", -38.4 -> "-38%", a change that rounds to zero -> "0%". */
export function formatChange(value: number): string {
  const text = formatPercent(value);
  return text === "0%" || text.startsWith("-") ? text : `+${text}`;
}

/** A share of a total: like formatPercent, but a share above zero never reads "0%". */
export function formatShare(value: number): string {
  return value > 0 && value < 0.05 ? "Under 0.1%" : formatPercent(value);
}
