/** Rates are shown as "ร้อยละต่อปี": bare numbers with at least two decimals (1.5% -> 1.50). */
export function rateText(value) {
  return String(value ?? '')
    .replace(/%/g, '')
    .replace(/\s*ต่อปี/g, '')
    .replace(/\d+(\.\d+)?/g, (n) => Number(n).toFixed(Math.max(2, (n.split('.')[1] || '').length)))
    .trim();
}
