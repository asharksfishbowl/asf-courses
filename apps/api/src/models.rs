use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Course {
    pub id: String,
    pub title: String,
    pub description: String,
    pub level: String,
    pub duration_hours: f64,
    pub created_at: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub modules: Option<Vec<Module>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Module {
    pub id: String,
    pub course_id: String,
    pub title: String,
    pub sort_order: i32,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub lessons: Option<Vec<Lesson>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Lesson {
    pub id: String,
    pub module_id: String,
    pub title: String,
    pub body_markdown: String,
    pub sort_order: i32,
    pub duration_minutes: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Enrollment {
    pub id: String,
    pub course_id: String,
    pub learner_name: String,
    pub learner_email: String,
    pub progress_percent: f64,
    pub enrolled_at: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub course_title: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct CreateCourse {
    pub title: String,
    pub description: String,
    #[serde(default = "default_level")]
    pub level: String,
    #[serde(default)]
    pub duration_hours: f64,
}

fn default_level() -> String {
    "Beginner".into()
}

#[derive(Debug, Deserialize)]
pub struct UpdateCourse {
    pub title: Option<String>,
    pub description: Option<String>,
    pub level: Option<String>,
    pub duration_hours: Option<f64>,
}

#[derive(Debug, Deserialize)]
pub struct CreateModule {
    pub title: String,
    #[serde(default)]
    pub sort_order: Option<i32>,
}

#[derive(Debug, Deserialize)]
pub struct CreateLesson {
    pub module_id: String,
    pub title: String,
    #[serde(default)]
    pub body_markdown: String,
    #[serde(default)]
    pub sort_order: Option<i32>,
    #[serde(default = "default_duration")]
    pub duration_minutes: i32,
}

fn default_duration() -> i32 {
    15
}

#[derive(Debug, Deserialize)]
pub struct UpdateLesson {
    pub title: Option<String>,
    pub body_markdown: Option<String>,
    pub duration_minutes: Option<i32>,
}

#[derive(Debug, Deserialize)]
pub struct CreateEnrollment {
    pub course_id: String,
    pub learner_name: String,
    pub learner_email: String,
}

#[derive(Debug, Deserialize)]
pub struct UpdateProgress {
    pub progress_percent: f64,
}

#[derive(Debug, Serialize)]
pub struct HealthResponse {
    pub status: String,
    pub service: String,
    pub version: String,
}
