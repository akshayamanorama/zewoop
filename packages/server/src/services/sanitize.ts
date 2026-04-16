/**
 * Strip HTML tags from user input to prevent XSS.
 */
export function sanitize(str: string): string {
  return str.replace(/<[^>]*>/g, '').trim();
}

/**
 * Escape special characters for SQL ILIKE patterns.
 * Prevents wildcard injection by escaping % and _ characters.
 */
export function escapeIlike(str: string): string {
  return str.replace(/%/g, '\\%').replace(/_/g, '\\_');
}
