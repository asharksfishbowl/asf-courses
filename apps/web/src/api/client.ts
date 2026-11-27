import type {
  Course,
  CreateCourseInput,
  CreateEnrollmentInput,
  CreateLessonInput,
  CreateModuleInput,
  Enrollment,
  Lesson,
  Module,
} from "./types";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    ...init,
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      /* ignore */
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export const api = {
  health: () => request<{ status: string }>("/api/health"),
  listCourses: () => request<Course[]>("/api/courses"),
  getCourse: (id: string) => request<Course>(`/api/courses/${id}`),
  createCourse: (body: CreateCourseInput) =>
    request<Course>("/api/courses", { method: "POST", body: JSON.stringify(body) }),
  createModule: (courseId: string, body: CreateModuleInput) =>
    request<Module>(`/api/courses/${courseId}/modules`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  createLesson: (body: CreateLessonInput) =>
    request<Lesson>("/api/lessons", { method: "POST", body: JSON.stringify(body) }),
  listEnrollments: () => request<Enrollment[]>("/api/enrollments"),
  createEnrollment: (body: CreateEnrollmentInput) =>
    request<Enrollment>("/api/enrollments", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updateProgress: (id: string, progress_percent: number) =>
    request<Enrollment>(`/api/enrollments/${id}/progress`, {
      method: "PUT",
      body: JSON.stringify({ progress_percent }),
    }),
};
