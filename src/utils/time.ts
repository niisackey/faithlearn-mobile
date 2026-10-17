/** "today", "yesterday", "3 days ago", "2 weeks ago" or a date. Good enough for "last active". */
export function timeAgo(iso: string | null): string {
  if (!iso) return 'never'
  const then = new Date(iso)
  const days = Math.floor((Date.now() - then.getTime()) / 86_400_000)
  if (days <= 0) return 'today'
  if (days === 1) return 'yesterday'
  if (days < 7) return `${days} days ago`
  if (days < 35) return `${Math.floor(days / 7)} week${days < 14 ? '' : 's'} ago`
  return then.toLocaleDateString()
}
