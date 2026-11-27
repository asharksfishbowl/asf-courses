export interface Course {
  id: string;
  title: string;
  description: string;
  level: string;
  duration_hours: number;
  created_at: string;
  modules?: Module[];
}

export interface Module {
  id: string;
  course_id: string;
  title: string;
  sort_order: number;
  lessons?: Lesson[];
}

export interface Lesson {
  id: string;
  module_id: string;
  title: string;
  body_markdown: string;
  sort_order: number;
  duration_minutes: number;
}

export interface Enrollment {
  id: string;
  course_id: string;
  learner_name: string;
  learner_email: string;
  progress_percent: number;
  enrolled_at: string;
  course_title?: string;
}

export interface CreateCourseInput {
  title: string;
  description: string;
  level?: string;
  duration_hours?: number;
}

export interface CreateModuleInput {
  title: string;
  sort_order?: number;
}

export interface CreateLessonInput {
  module_id: string;
  title: string;
  body_markdown?: string;
  duration_minutes?: number;
}

export interface CreateEnrollmentInput {
  course_id: string;
  learner_name: string;
  learner_email: string;
}
