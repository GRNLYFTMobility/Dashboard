/**
 * Format a date string to a localized format
 * @param dateString Date string to format
 * @param locale Locale to use, defaults to 'en-IN'
 * @param options DateTimeFormatOptions
 * @returns Formatted date string
 */
export function formatDate(
  dateString: string, 
  locale: string = 'en-IN', 
  options: Intl.DateTimeFormatOptions = { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  }
): string {
  if (!dateString) return '';
  return new Date(dateString).toLocaleDateString(locale, options);
}

/**
 * Format a number as currency
 * @param amount Number to format
 * @param locale Locale to use, defaults to 'en-IN'
 * @param currency Currency code, defaults to 'INR'
 * @returns Formatted currency string
 */
export function formatCurrency(
  amount: number | null | undefined, 
  locale: string = 'en-IN', 
  currency: string = 'INR'
): string {
  if (amount === null || amount === undefined) return '';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount);
} 
