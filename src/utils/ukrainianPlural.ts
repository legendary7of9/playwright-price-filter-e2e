/**
 * Ukrainian plural form of «товар» used by the product counter: 1 товар, 2 товари, 5 товарів.
 */
export function productsWord(count: number): 'товар' | 'товари' | 'товарів' {
  const n = Math.abs(Math.trunc(count))
  const lastTwo = n % 100
  const last = n % 10
  if (lastTwo >= 11 && lastTwo <= 14) return 'товарів'
  if (last === 1) return 'товар'
  if (last >= 2 && last <= 4) return 'товари'
  return 'товарів'
}

/** Full counter text, e.g. "28588 товарів". */
export function productCounterText(count: number): string {
  return `${count} ${productsWord(count)}`
}
