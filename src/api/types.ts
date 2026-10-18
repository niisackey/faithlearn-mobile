export type LessonKind = 'story' | 'video' | 'song'

export interface AgeGroup {
  id: number
  name: string
  min_age: number
  max_age: number
}

export interface Guest {
  id: string
  age_group: AgeGroup
}

export interface User {
  id: number
  email: string
  display_name: string
  role: 'learner' | 'teacher' | 'admin'
  age_group_id: number | null
}

export interface LessonSummary {
  id: number
  title: string
  kind: LessonKind
  bible_passage: string | null
  sequence: number
  age_group_id: number
  has_quiz: boolean
  // The viewer's own progress
  completed: boolean
  best_score: number | null
  max_score: number | null
}

export interface Lesson extends LessonSummary {
  memory_verse: string | null
  body: string | null
  media_url: string | null
  source_url: string | null
}

export interface Quiz {
  id: number
  lesson_id: number
  questions: { id: number; prompt: string; choices: { id: number; text: string }[] }[]
}

export interface AttemptResult {
  attempt_id: number
  score: number
  max_score: number
  results: { question_id: number; chosen_choice_id: number | null; correct_choice_id: number; correct: boolean }[]
}

export interface LeaderboardEntry {
  rank: number
  user_id: number
  display_name: string
  total_score: number // leaderboard points
  quiz_points: number
  lessons_completed: number
  sessions_attended: number
  test_points: number // correct timed-test answers (class boards only)
}

export interface ClassMember {
  user_id: number
  display_name: string
  joined_at: string
  lessons_completed: number
  quizzes_taken: number
  total_score: number
  average_percent: number | null
  last_active: string | null
  sessions_attended: number
  sessions_total: number
  test_points: number
  points: number // same formula as the class leaderboard
}

export type AttemptStatus = 'not_started' | 'in_progress' | 'submitted'
export type SubmitReason = 'finished' | 'time_up' | 'left_app' | 'not_submitted' | 'closed'

export interface AssessmentSummary {
  id: number
  classroom_id: number
  title: string
  time_limit_minutes: number
  status: 'draft' | 'open' | 'closed'
  question_count: number
  submitted_count: number
  member_count: number
  created_at: string
  opened_at: string | null
  closed_at: string | null
}

export interface AssessmentDetail extends AssessmentSummary {
  questions: { id: number; prompt: string; order: number; choices: { id: number; text: string; is_correct: boolean }[] }[]
  results: {
    user_id: number
    display_name: string
    status: AttemptStatus
    score: number | null
    max_score: number | null
    started_at: string | null
    submitted_at: string | null
    seconds_taken: number | null
    submit_reason: SubmitReason | null
  }[]
}

export interface MyAssessment {
  id: number
  classroom_name: string
  title: string
  time_limit_minutes: number
  question_count: number
  status: 'open' | 'closed'
  my_status: AttemptStatus
  score: number | null
  max_score: number | null
  submit_reason: SubmitReason | null
  submitted_at: string | null
}

export interface AssessmentSession {
  assessment_id: number
  title: string
  deadline: string
  server_time: string
  questions: { id: number; prompt: string; choices: { id: number; text: string }[] }[]
  answers: Record<string, number>
}

export interface AssessmentSubmitted {
  score: number
  max_score: number
  submit_reason: SubmitReason
}

export interface AssignedLesson {
  id: number
  title: string
  kind: LessonKind
  bible_passage: string | null
}

export interface Assignment {
  id: number
  classroom_id: number
  lesson: AssignedLesson
  due_date: string | null // YYYY-MM-DD
  note: string | null
  created_at: string
  done_count: number
  total: number
}

export interface AssignmentDetail extends Assignment {
  learners: {
    user_id: number
    display_name: string
    done: boolean
    completed_at: string | null
    late: boolean
    quiz_score: number | null
    quiz_max: number | null
  }[]
}

export interface MyAssignment {
  id: number
  classroom_id: number
  classroom_name: string
  lesson: AssignedLesson
  due_date: string | null
  note: string | null
  done: boolean
  overdue: boolean
}

export interface AttendanceSummary {
  date: string // YYYY-MM-DD
  present_count: number
  total: number
}

export interface AttendanceDetail {
  date: string
  saved: boolean
  entries: { user_id: number; display_name: string; present: boolean | null }[]
}

export interface LessonProgress {
  lesson_id: number
  title: string
  kind: LessonKind
  completed_at: string | null
  best_score: number | null
  max_score: number | null
  attempts: number
  last_attempt_at: string | null
}

export interface Classroom {
  id: number
  name: string
  join_code: string
  teacher_id: number | null
  member_count: number | null
}
