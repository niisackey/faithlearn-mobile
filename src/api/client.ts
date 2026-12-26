import Constants from 'expo-constants'
import type {
  AgeGroup,
  AssessmentDetail,
  AssessmentSession,
  AssessmentSubmitted,
  AssessmentSummary,
  Assignment,
  AssignmentDetail,
  AttemptResult,
  AttendanceDetail,
  AttendanceSummary,
  ClassMember,
  Classroom,
  Guest,
  LeaderboardEntry,
  Lesson,
  LessonProgress,
  LessonSummary,
  MyAssessment,
  MyAssignment,
  Quiz,
  User,
} from './types'

/**
 * API base URL: EXPO_PUBLIC_API_URL if set, otherwise the dev machine running Metro on port 8000,
 * so a phone on the same Wi-Fi reaches the local backend without config.
 */
function resolveApiUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL
  if (fromEnv) return fromEnv.replace(/\/$/, '')
  const hostUri = Constants.expoConfig?.hostUri // e.g. "192.168.1.20:8081"
  const host = hostUri?.split(':')[0]
  return host ? `http://${host}:8000` : 'http://localhost:8000'
}

export const API_URL = resolveApiUrl()

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    /** The server's raw "detail", e.g. {code: "signup_required", ...} for social sign-in. */
    public detail?: unknown,
  ) {
    super(message)
  }
}

export interface Credentials {
  token: string | null
  guestId: string | null
}

let credentials: Credentials = { token: null, guestId: null }

export function setCredentials(next: Credentials) {
  credentials = next
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (init.body) headers['Content-Type'] = 'application/json'
  if (credentials.token) headers.Authorization = `Bearer ${credentials.token}`
  else if (credentials.guestId) headers['X-Guest-Id'] = credentials.guestId

  let res: Response
  try {
    res = await fetch(`${API_URL}${path}`, { ...init, headers: { ...headers, ...(init.headers as object) } })
  } catch {
    throw new ApiError(0, "Can't reach faithlearn. Check your internet connection.")
  }
  if (!res.ok) {
    let message = 'Something went wrong'
    let detail: unknown
    try {
      const data = await res.json()
      detail = data.detail
      if (typeof data.detail === 'string') message = data.detail
      else if (Array.isArray(data.detail)) message = data.detail[0]?.msg ?? message
    } catch {
      // keep default message
    }
    throw new ApiError(res.status, message, detail)
  }
  return res.status === 204 ? (undefined as T) : res.json()
}

const post = (body: unknown): RequestInit => ({ method: 'POST', body: JSON.stringify(body) })

export const api = {
  createGuest: (ageGroupId: number, name?: string) =>
    request<Guest>('/guests', post({ age_group_id: ageGroupId, name: name || null })),
  register: (body: {
    email: string
    password: string
    display_name: string
    age_group_id?: number
    guest_id?: string
    role?: 'learner' | 'teacher'
  }) =>
    request<{ access_token: string; user: User }>('/auth/register', post(body)),
  login: (email: string, password: string) =>
    request<{ access_token: string; user: User }>('/auth/login', post({ email, password })),
  socialAuth: (body: {
    provider: 'google' | 'apple'
    id_token: string
    display_name?: string
    role?: 'learner' | 'teacher'
    age_group_id?: number
    guest_id?: string
  }) => request<{ access_token: string; user: User }>('/auth/social', post(body)),
  me: () => request<User>('/me'),

  ageGroups: () => request<AgeGroup[]>('/age-groups'),
  lessons: () => request<LessonSummary[]>('/lessons'),
  lesson: (id: number) => request<Lesson>(`/lessons/${id}`),
  lessonQuiz: (lessonId: number) => request<Quiz>(`/lessons/${lessonId}/quiz`),
  completeLesson: (lessonId: number) => request<void>(`/lessons/${lessonId}/complete`, { method: 'POST' }),
  submitAttempt: (quizId: number, answers: { question_id: number; choice_id: number }[]) =>
    request<AttemptResult>(`/quizzes/${quizId}/attempts`, post({ answers })),

  globalLeaderboard: () => request<LeaderboardEntry[]>('/leaderboard/global'),
  classLeaderboard: (classroomId: number) => request<LeaderboardEntry[]>(`/leaderboard/class/${classroomId}`),
  myClassrooms: () => request<Classroom[]>('/classrooms/mine'),
  joinClassroom: (joinCode: string) => request<Classroom>('/classrooms/join', post({ join_code: joinCode })),
  // Teachers only
  createClassroom: (name: string) => request<Classroom>('/classrooms', post({ name })),
  deleteClassroom: (id: number) => request<void>(`/classrooms/${id}`, { method: 'DELETE' }),
  classMembers: (id: number) => request<ClassMember[]>(`/classrooms/${id}/members`),
  memberProgress: (id: number, userId: number) =>
    request<LessonProgress[]>(`/classrooms/${id}/members/${userId}/progress`),
  attendanceSessions: (id: number) => request<AttendanceSummary[]>(`/classrooms/${id}/attendance`),
  attendance: (id: number, day: string) => request<AttendanceDetail>(`/classrooms/${id}/attendance/${day}`),
  saveAttendance: (id: number, day: string, presentUserIds: number[]) =>
    request<AttendanceDetail>(`/classrooms/${id}/attendance/${day}`, {
      method: 'PUT',
      body: JSON.stringify({ present_user_ids: presentUserIds }),
    }),
  assignments: (id: number) => request<Assignment[]>(`/classrooms/${id}/assignments`),
  assignment: (id: number, assignmentId: number) =>
    request<AssignmentDetail>(`/classrooms/${id}/assignments/${assignmentId}`),
  createAssignment: (id: number, body: { lesson_id: number; due_date?: string | null; note?: string | null }) =>
    request<Assignment>(`/classrooms/${id}/assignments`, post(body)),
  deleteAssignment: (id: number, assignmentId: number) =>
    request<void>(`/classrooms/${id}/assignments/${assignmentId}`, { method: 'DELETE' }),
  myAssignments: () => request<MyAssignment[]>('/assignments/mine'),

  // Timed assessments: teacher
  assessments: (id: number) => request<AssessmentSummary[]>(`/classrooms/${id}/assessments`),
  assessment: (id: number, assessmentId: number) =>
    request<AssessmentDetail>(`/classrooms/${id}/assessments/${assessmentId}`),
  createAssessment: (id: number, body: { title: string; time_limit_minutes: number; lesson_ids: number[] }) =>
    request<AssessmentSummary>(`/classrooms/${id}/assessments`, post(body)),
  openAssessment: (id: number, assessmentId: number) =>
    request<AssessmentSummary>(`/classrooms/${id}/assessments/${assessmentId}/open`, { method: 'POST' }),
  closeAssessment: (id: number, assessmentId: number) =>
    request<AssessmentSummary>(`/classrooms/${id}/assessments/${assessmentId}/close`, { method: 'POST' }),
  deleteAssessment: (id: number, assessmentId: number) =>
    request<void>(`/classrooms/${id}/assessments/${assessmentId}`, { method: 'DELETE' }),
  // Timed assessments: learner
  myAssessments: () => request<MyAssessment[]>('/assessments/mine'),
  startAssessment: (assessmentId: number) => request<AssessmentSession>(`/assessments/${assessmentId}/start`, { method: 'POST' }),
  saveAssessmentAnswer: (assessmentId: number, questionId: number, choiceId: number) =>
    request<void>(`/assessments/${assessmentId}/answers`, {
      method: 'PUT',
      body: JSON.stringify({ question_id: questionId, choice_id: choiceId }),
    }),
  submitAssessment: (assessmentId: number, reason: 'finished' | 'time_up' | 'left_app') =>
    request<AssessmentSubmitted>(`/assessments/${assessmentId}/submit`, post({ reason })),
  removeMember: (id: number, userId: number) =>
    request<void>(`/classrooms/${id}/members/${userId}`, { method: 'DELETE' }),
}
