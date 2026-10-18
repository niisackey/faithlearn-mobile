import type { SubmitReason } from '../api/types'

/** How an attempt ended, in words a teacher (or learner) understands. */
export const reasonLabel: Record<SubmitReason, string> = {
  finished: 'Finished',
  time_up: 'Time ran out',
  left_app: 'Left the app',
  not_submitted: "Didn't submit (app closed)",
  closed: 'Test closed by teacher',
}

export function duration(seconds: number | null): string {
  if (seconds === null) return ''
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return m > 0 ? `${m}m ${String(s).padStart(2, '0')}s` : `${s}s`
}
