// API Client for DSir

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "";

interface RequestOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  auth?: boolean;
}

class ApiError extends Error {
  status: number;
  detail: string;

  constructor(status: number, detail: string) {
    super(detail);
    this.status = status;
    this.detail = detail;
    this.name = "ApiError";
  }
}

async function request<T = any>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, headers = {}, auth = true } = options;

  const config: RequestInit = {
    method,
    headers: { "Content-Type": "application/json", ...headers },
  };

  if (auth && typeof window !== "undefined") {
    const token = localStorage.getItem("access_token");
    if (token) (config.headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;
  }

  if (body) config.body = JSON.stringify(body);

  const res = await fetch(`${API_BASE}${endpoint}`, config);

  // If the response carries new auth tokens (e.g. after change-password),
  // store them so the user stays logged in.
  if (res.ok && typeof window !== "undefined") {
    // 204 responses (deletes, toggles with no body) carry no JSON.
    if (res.status === 204) return undefined as T;
    const data = await res.json();
    if (data.access_token) localStorage.setItem("access_token", data.access_token);
    if (data.refresh_token) localStorage.setItem("refresh_token", data.refresh_token);
    // Return the relevant part of the response body (fall back to full data).
    return (data as T) ?? (data.detail ? data as T : data) as T;
  }

  if (res.status === 401 && auth && typeof window !== "undefined") {
    const refreshed = await tryRefreshToken();
    if (refreshed) {
      const retryConfig = { ...config };
      const token = localStorage.getItem("access_token");
      if (token) (retryConfig.headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;
      const retryRes = await fetch(`${API_BASE}${endpoint}`, retryConfig);
      if (!retryRes.ok) {
        const error = await retryRes.json().catch(() => ({}));
        throw new ApiError(retryRes.status, error.message || error.detail || "Request failed");
      }
      return (retryRes.json() as T);
    }
    // Refresh failed — clear stale tokens and fall through to the error handler.
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
  }

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new ApiError(res.status, error.message || error.detail || "Request failed");
  }

  if (res.status === 204) return undefined as T;
  return res.json() as T;
}

async function tryRefreshToken(): Promise<boolean> {
  try {
    const refreshToken = localStorage.getItem("refresh_token");
    if (!refreshToken) return false;
    const res = await fetch(`${API_BASE}/api/v1/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
    if (!res.ok) {
      localStorage.removeItem("access_token");
      localStorage.removeItem("refresh_token");
      return false;
    }
    const data = await res.json();
    localStorage.setItem("access_token", data.access_token);
    localStorage.setItem("refresh_token", data.refresh_token);
    return true;
  } catch {
    return false;
  }
}

// Auth

export const auth = {
  signup: (data: { email: string; username: string; display_name: string; password: string }) =>
    request<{ access_token: string; refresh_token: string }>("/api/v1/auth/signup", { method: "POST", body: data, auth: false }),
  login: (data: { email: string; password: string }) =>
    request<{ access_token: string; refresh_token: string }>("/api/v1/auth/login", { method: "POST", body: data, auth: false }),
  logout: () => request("/api/v1/auth/logout", { method: "POST" }),
  me: () => request<import("./types").User>("/api/v1/auth/me"),
  refresh: (refresh_token: string) =>
    request<{ access_token: string; refresh_token: string }>("/api/v1/auth/refresh", { method: "POST", body: { refresh_token }, auth: false }),
  changePassword: (data: { current_password: string; new_password: string }) =>
    request("/api/v1/auth/change-password", { method: "POST", body: data }),
  forgotPassword: (email: string) =>
    request<{ detail: string; reset_token?: string; reset_link?: string }>("/api/v1/auth/forgot-password", { method: "POST", body: { email }, auth: false }),
  resetPassword: (token: string, new_password: string) =>
    request("/api/v1/auth/reset-password", { method: "POST", body: { token, new_password }, auth: false }),
  verifyEmail: (token: string) =>
    request("/api/v1/auth/verify-email", { method: "POST", body: {}, auth: false }),
  resendVerification: () =>
    request("/api/v1/auth/resend-verification", { method: "POST" }),
};

// Users

export const users = {
  getDashboard: () => request<import("./types").Dashboard>("/api/v1/users/me/dashboard"),
  getStats: () => request<import("./types").UserStats>("/api/v1/users/me/stats"),
  getEnrollments: () => request<import("./types").Enrollment[]>("/api/v1/users/me/enrollments"),
  enroll: (courseId: string) => request(`/api/v1/users/me/enrollments/${courseId}`, { method: "POST" }),
  getCertificates: () => request<import("./types").Certificate[]>("/api/v1/users/me/certificates"),
  updateProfile: (data: Partial<import("./types").User>) =>
    request<import("./types").User>("/api/v1/users/me", { method: "PATCH", body: data }),
  getBookmarks: () => request("/api/v1/users/me/bookmarks"),
  createBookmark: (data: { lesson_id?: string; exercise_id?: string; note?: string }) =>
    request("/api/v1/users/me/bookmarks", { method: "POST", body: data }),
  deleteBookmark: (id: string) => request(`/api/v1/users/me/bookmarks/${id}`, { method: "DELETE" }),
  getNotes: (lessonId?: string) => request<import("./types").UserNote[]>(`/api/v1/users/me/notes${lessonId ? `?lesson_id=${lessonId}` : ""}`),
  createNote: (data: { lesson_id: string; content: string }) =>
    request("/api/v1/users/me/notes", { method: "POST", body: data }),
  getNotifications: (page = 1, unreadOnly = false) =>
    request(`/api/v1/users/me/notifications?page=${page}&size=20${unreadOnly ? "&unread_only=true" : ""}`),
  markNotificationRead: (id: string) =>
    request(`/api/v1/users/me/notifications/${id}/read`, { method: "POST" }),
  markAllNotificationsRead: () => request(`/api/v1/users/me/notifications/read-all`, { method: "POST" }),
  updateDailyGoal: (data: { target_minutes: number; target_lessons: number; target_exercises: number }) =>
    request(`/api/v1/users/me/daily-goal`, { method: "PUT", body: data }),
  getKnowledge: () => request<import("./types").KnowledgeItem[]>("/api/v1/users/me/knowledge"),
  getAchievements: () => request<import("./types").Achievement[]>("/api/v1/users/me/achievements"),
};

// Courses

export const courses = {
  list: (params: Record<string, string> = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request<import("./types").PaginatedResponse<import("./types").CourseListItem>>(`/api/v1/courses/?${qs}`, { auth: false });
  },
  get: (slug: string) => request<import("./types").Course>(`/api/v1/courses/${slug}`),
  getFeatured: () => request<import("./types").CourseListItem[]>("/api/v1/courses/featured", { auth: false }),
  getModules: (slug: string) => request<import("./types").Module[]>(`/api/v1/courses/${slug}/modules`),
  // Returns the full course structure (modules with their lessons). The
  // backend exposes this as /courses/{slug}/modules.
  getLessons: (slug: string) => request<import("./types").CourseStructure[]>(`/api/v1/courses/${slug}/modules`),
  getReviews: (slug: string) =>
    request<import("./types").PaginatedResponse<import("./types").Review>>(`/api/v1/courses/${slug}/reviews`, { auth: false }),
  createReview: (slug: string, data: { rating: number; review?: string }) =>
    request<import("./types").Review>(`/api/v1/courses/${slug}/reviews`, { method: "POST", body: data }),
  delete: (slug: string) => request(`/api/v1/courses/${slug}`, { method: "DELETE" }),
};

// Learning

export const learning = {
  getLesson: (courseSlug: string, moduleSlug: string, lessonSlug: string) =>
    request<import("./types").Lesson>(`/api/v1/learn/${courseSlug}/${moduleSlug}/${lessonSlug}`),
  getProgress: (courseSlug: string, moduleSlug: string, lessonSlug: string) =>
    request(`/api/v1/learn/${courseSlug}/${moduleSlug}/${lessonSlug}/progress`),
  updateProgress: (courseSlug: string, moduleSlug: string, lessonSlug: string, data: Record<string, unknown>) =>
    request(`/api/v1/learn/${courseSlug}/${moduleSlug}/${lessonSlug}/progress`, { method: "PUT", body: data }),
  getRecentlyViewed: () => request("/api/v1/learn/me/recently-viewed"),
  getCourseProgress: (courseSlug: string) =>
    request<{ next_lesson: { lesson_slug: string } | null; completed_lessons: number; total_lessons: number }>(
      `/api/v1/learn/me/course-progress/${courseSlug}`
    ),
  getExercises: (courseSlug: string, moduleSlug: string, lessonSlug: string) =>
    request<import("./types").Exercise[]>(`/api/v1/learn/${courseSlug}/${moduleSlug}/${lessonSlug}/exercises`),
};

// Practice

export const practice = {
  listExercises: (params: Record<string, string> = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request<import("./types").PaginatedResponse<import("./types").Exercise>>(`/api/v1/practice/exercises?${qs}`);
  },
  getExercise: (id: string) => request(`/api/v1/practice/exercises/${id}`),
  submit: (exerciseId: string, code: string, language: string) =>
    request<import("./types").Submission>(`/api/v1/practice/exercises/${exerciseId}/submit`, { method: "POST", body: { code, language } }),
  getMistakes: (params: { due_only?: boolean; limit?: number } = {}) => {
    const qs = new URLSearchParams({
      due_only: String(params.due_only ?? true),
      limit: String(params.limit ?? 50),
    }).toString();
    return request<import("./types").Mistake[]>(`/api/v1/practice/mistakes?${qs}`);
  },
  getSubmissions: (page = 1, exerciseId?: string) =>
    request(`/api/v1/practice/submissions?page=${page}&size=20${exerciseId ? `&exercise_id=${exerciseId}` : ""}`),
  listSnippets: () => request<import("./types").SavedSnippet[]>("/api/v1/practice/snippets"),
  createSnippet: (data: { title: string; code: string; stdin?: string }) =>
    request<import("./types").SavedSnippet>("/api/v1/practice/snippets", { method: "POST", body: data }),
  updateSnippet: (id: string, data: { title?: string; code?: string; stdin?: string }) =>
    request<import("./types").SavedSnippet>(`/api/v1/practice/snippets/${id}`, { method: "PUT", body: data }),
  deleteSnippet: (id: string) =>
    request(`/api/v1/practice/snippets/${id}`, { method: "DELETE" }),
};

// Revision

export const revision = {
  getFlashcards: (page = 1) =>
    request<import("./types").PaginatedResponse<import("./types").Flashcard>>(`/api/v1/revision/flashcards?page=${page}&size=50`),
  getDueFlashcards: () => request<import("./types").Flashcard[]>("/api/v1/revision/flashcards/due?limit=20"),
  createFlashcard: (data: { front_content: string; back_content: string; lesson_id?: string }) =>
    request("/api/v1/revision/flashcards", { method: "POST", body: data }),
  reviewFlashcard: (cardId: string, quality: number) =>
    request(`/api/v1/revision/flashcards/${cardId}/review`, { method: "POST", body: { quality } }),
  getStats: () => request("/api/v1/revision/stats"),
};

// AI

export const ai = {
  getConversations: () => request<import("./types").AIConversation[]>("/api/v1/ai/conversations"),
  createConversation: (data: { assistant_type: string; title?: string }) =>
    request<import("./types").AIConversation>("/api/v1/ai/conversations", { method: "POST", body: data }),
  getMessages: (convId: string) => request<import("./types").AIMessage[]>(`/api/v1/ai/conversations/${convId}/messages`),
  sendMessage: (convId: string, content: string) =>
    request<import("./types").AIMessage>(`/api/v1/ai/conversations/${convId}/messages`, { method: "POST", body: { content } }),
  deleteConversation: (convId: string) => request(`/api/v1/ai/conversations/${convId}`, { method: "DELETE" }),
};

// Quizzes

export const quizzes = {
  list: (params: Record<string, string> = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request<import("./types").PaginatedResponse<import("./types").QuizListItem>>(`/api/v1/quizzes/?${qs}`);
  },
  getDetail: (quizId: string) =>
    request<import("./types").QuizDetail>(`/api/v1/quizzes/${quizId}`),
  startAttempt: (quizId: string) =>
    request<import("./types").QuizAttemptStart>(`/api/v1/quizzes/${quizId}/attempts`, { method: "POST" }),
  submit: (quizId: string, payload: {
    answers: Record<string, unknown>;
    attempt_id?: string;
    question_times?: Record<string, number>;
  }) =>
    request<import("./types").QuizResult>(`/api/v1/quizzes/${quizId}/submit`, { method: "POST", body: payload }),
  getResults: (quizId: string) =>
    request<import("./types").QuizResult>(`/api/v1/quizzes/${quizId}/results`),
};

// Projects

export const projects = {
  list: (params: Record<string, string> = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request<import("./types").PaginatedResponse<any>>(`/api/v1/practice/projects?${qs}`);
  },
  get: (projectId: string) =>
    request<import("./types").ProjectDetail>(`/api/v1/practice/projects/${projectId}`),
  submit: (projectId: string, codeFiles: Record<string, unknown>) =>
    request<import("./types").ProjectSubmission>(`/api/v1/practice/projects/${projectId}/submit`, { method: "POST", body: { code_files: codeFiles } }),
  getSubmissions: (page = 1) =>
    request<import("./types").PaginatedResponse<import("./types").ProjectSubmission>>(`/api/v1/practice/projects/submissions?page=${page}&size=20`),
};

// Discussions

export const discussions = {
  list: (params: Record<string, string> = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request<import("./types").PaginatedResponse<import("./types").Discussion>>(`/api/v1/discussions?${qs}`);
  },
  create: (data: { title: string; content: string; lesson_id?: string }) =>
    request<import("./types").Discussion>(`/api/v1/discussions`, { method: "POST", body: data }),
  get: (discussionId: string) =>
    request<import("./types").Discussion>(`/api/v1/discussions/${discussionId}`),
  addReply: (discussionId: string, data: { content: string; parent_id?: string }) =>
    request<import("./types").DiscussionReply>(`/api/v1/discussions/${discussionId}/replies`, { method: "POST", body: data }),
  markSolution: (replyId: string) =>
    request(`/api/v1/discussions/replies/${replyId}/solution`, { method: "PUT" }),
  voteReply: (replyId: string, direction: "up" | "down") =>
    request(`/api/v1/discussions/replies/${replyId}/vote`, { method: "POST", body: { direction } }),
};

// Leaderboard

export const leaderboard = {
  get: (period: "daily" | "weekly" | "monthly" | "all_time" = "weekly") =>
    request<import("./types").LeaderboardEntry[]>(`/api/v1/leaderboard?period=${period}`),
  getMyRank: (period: "daily" | "weekly" | "monthly" | "all_time" = "weekly") =>
    request<import("./types").UserRank>(`/api/v1/leaderboard/me?period=${period}`),
};

// Admin

export const admin = {
  getDashboard: () => request("/api/v1/admin/dashboard"),
  getUsers: (page = 1) => request(`/api/v1/admin/users?page=${page}&size=20`),
  getCourses: (page = 1) => request(`/api/v1/admin/courses?page=${page}&size=20`),
  deleteCourse: (id: string) => request(`/api/v1/admin/courses/${id}`, { method: "DELETE" }),
};

// Also add quizzes + projects + leaderboard to the generic api object
// (the named exports above are the primary interface)

export { ApiError };

// Generic client. All backend routes are mounted under /api/v1 (see backend/app/main.py).
// Normalize call sites that pass a bare path (e.g. "/learn/...") so they resolve correctly.
const API_PREFIX = "/api/v1";

function withPrefix(endpoint: string): string {
  if (endpoint.startsWith(API_PREFIX)) return endpoint;
  return `${API_PREFIX}${endpoint}`;
}

export const api = {
  get: <T = any>(endpoint: string) => request<T>(withPrefix(endpoint)),
  post: <T = any>(endpoint: string, body?: unknown) => request<T>(withPrefix(endpoint), { method: "POST", body }),
  put: <T = any>(endpoint: string, body?: unknown) => request<T>(withPrefix(endpoint), { method: "PUT", body }),
  patch: <T = any>(endpoint: string, body?: unknown) => request<T>(withPrefix(endpoint), { method: "PATCH", body }),
  delete: <T = any>(endpoint: string) => request<T>(withPrefix(endpoint), { method: "DELETE" }),
};

// Classroom / school life

export const classroom = {
  feed: (params: { page?: number; course_id?: string; scope?: "course" | "school" } = {}) => {
    const qs = new URLSearchParams();
    qs.set("page", String(params.page ?? 1));
    if (params.course_id) qs.set("course_id", params.course_id);
    if (params.scope) qs.set("scope", params.scope);
    return request<import("./types").PaginatedResponse<import("./types").FeedPost>>(
      `/api/v1/classroom/feed?${qs.toString()}`
    );
  },
  createPost: (data: {
    body: string;
    title?: string;
    course_id?: string;
    scope?: "course" | "school";
    is_pinned?: boolean;
    attachment_url?: string;
  }) => request<import("./types").FeedPost>("/api/v1/classroom/feed", { method: "POST", body: data }),
  getPost: (id: string) =>
    request<import("./types").FeedPost>(`/api/v1/classroom/feed/${id}`),
  comment: (id: string, body: string) =>
    request<import("./types").FeedComment>(`/api/v1/classroom/feed/${id}/comments`, {
      method: "POST",
      body: { body },
    }),
  react: (id: string, reaction = "like") =>
    request<{ reacted: boolean; reaction_count: number }>(
      `/api/v1/classroom/feed/${id}/reactions`,
      { method: "POST", body: { reaction } }
    ),
  deletePost: (id: string) =>
    request(`/api/v1/classroom/feed/${id}`, { method: "DELETE" }),

  threads: () =>
    request<import("./types").PaginatedResponse<import("./types").MessageThread>>(
      "/api/v1/classroom/threads"
    ),
  createThread: (data: { participant_ids: string[]; title?: string; course_id?: string }) =>
    request<import("./types").MessageThread>("/api/v1/classroom/threads", {
      method: "POST",
      body: data,
    }),
  messages: (threadId: string) =>
    request<import("./types").ChatMessage[]>(
      `/api/v1/classroom/threads/${threadId}/messages`
    ),
  sendMessage: (threadId: string, body: string) =>
    request<import("./types").ChatMessage>(
      `/api/v1/classroom/threads/${threadId}/messages`,
      { method: "POST", body: { body } }
    ),
  unreadMessages: () =>
    request<{ unread_count: number }>("/api/v1/classroom/threads/unread-count"),
  people: (q = "") =>
    request<import("./types").PaginatedResponse<import("./types").PersonItem>>(
      `/api/v1/classroom/people?q=${encodeURIComponent(q)}`
    ),

  calendar: (params: { start?: string; end?: string; course_id?: string } = {}) => {
    const qs = new URLSearchParams();
    if (params.start) qs.set("start", params.start);
    if (params.end) qs.set("end", params.end);
    if (params.course_id) qs.set("course_id", params.course_id);
    return request<import("./types").CalendarEventItem[]>(
      `/api/v1/classroom/calendar?${qs.toString()}`
    );
  },
  createEvent: (data: {
    title: string;
    starts_at: string;
    ends_at?: string;
    description?: string;
    event_type: "class" | "exam" | "assignment" | "holiday" | "event";
    course_id?: string;
    location?: string;
    is_all_day?: boolean;
  }) =>
    request<import("./types").CalendarEventItem>("/api/v1/classroom/calendar", {
      method: "POST",
      body: data,
    }),

  assignments: (params: { status?: string; course_id?: string } = {}) => {
    const qs = new URLSearchParams();
    qs.set("status", params.status ?? "all");
    if (params.course_id) qs.set("course_id", params.course_id);
    return request<import("./types").PaginatedResponse<import("./types").AssignmentItem>>(
      `/api/v1/classroom/assignments?${qs.toString()}`
    );
  },
  assignment: (id: string) =>
    request<import("./types").AssignmentItem>(`/api/v1/classroom/assignments/${id}`),
  createAssignment: (data: {
    course_id: string;
    title: string;
    instructions: string;
    due_at: string;
    max_points?: number;
    allow_late?: boolean;
    module_id?: string;
  }) =>
    request<import("./types").AssignmentItem>("/api/v1/classroom/assignments", {
      method: "POST",
      body: data,
    }),
  submitAssignment: (id: string, data: { content?: string; attachment_url?: string }) =>
    request<import("./types").AssignmentSubmissionItem>(
      `/api/v1/classroom/assignments/${id}/submit`,
      { method: "POST", body: data }
    ),
  gradeSubmission: (submissionId: string, data: { score: number; feedback?: string }) =>
    request<import("./types").AssignmentSubmissionItem>(
      `/api/v1/classroom/assignments/submissions/${submissionId}/grade`,
      { method: "PUT", body: data }
    ),
  grantResubmission: (submissionId: string, data: { note?: string } = {}) =>
    request<import("./types").AssignmentSubmissionItem>(
      `/api/v1/classroom/assignments/submissions/${submissionId}/resubmission`,
      { method: "POST", body: data }
    ),

  resources: (params: { q?: string; resource_type?: string } = {}) => {
    const qs = new URLSearchParams();
    if (params.q) qs.set("q", params.q);
    if (params.resource_type) qs.set("resource_type", params.resource_type);
    return request<import("./types").PaginatedResponse<import("./types").LibraryResourceItem>>(
      `/api/v1/classroom/resources?${qs.toString()}`
    );
  },
  createResource: (data: {
    title: string;
    description?: string;
    resource_type: "link" | "pdf" | "note" | "video" | "dataset";
    course_id?: string;
    url?: string;
    content?: string;
    tags?: string[];
  }) =>
    request<import("./types").LibraryResourceItem>("/api/v1/classroom/resources", {
      method: "POST",
      body: data,
    }),

  absences: (scope: "mine" | "review" = "mine") =>
    request<import("./types").AbsenceItem[]>(
      `/api/v1/classroom/absences?scope=${scope}`
    ),
  createAbsence: (data: { date_from: string; date_to: string; reason: string }) =>
    request<import("./types").AbsenceItem>("/api/v1/classroom/absences", {
      method: "POST",
      body: data,
    }),
  reviewAbsence: (id: string, data: { status: "approved" | "rejected"; note?: string }) =>
    request<import("./types").AbsenceItem>(`/api/v1/classroom/absences/${id}/review`, {
      method: "PUT",
      body: data,
    }),
};
