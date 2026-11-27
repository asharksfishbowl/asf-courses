use crate::error::{AppError, AppResult};
use crate::models::*;
use crate::Db;
use axum::{
    extract::{Path, Query, State},
    Json,
};
use chrono::Utc;
use rusqlite::params;
use serde::Deserialize;
use uuid::Uuid;

pub async fn health() -> Json<HealthResponse> {
    Json(HealthResponse {
        status: "ok".into(),
        service: "asf-courses-api".into(),
        version: env!("CARGO_PKG_VERSION").into(),
    })
}

pub async fn list_courses(State(db): State<Db>) -> AppResult<Json<Vec<Course>>> {
    let conn = db.lock().map_err(|e| AppError::Internal(e.to_string()))?;
    let mut stmt = conn.prepare(
        "SELECT id, title, description, level, duration_hours, created_at FROM courses ORDER BY created_at DESC",
    )?;
    let rows = stmt.query_map([], |row| {
        Ok(Course {
            id: row.get(0)?,
            title: row.get(1)?,
            description: row.get(2)?,
            level: row.get(3)?,
            duration_hours: row.get(4)?,
            created_at: row.get(5)?,
            modules: None,
        })
    })?;
    let mut courses = Vec::new();
    for r in rows {
        courses.push(r?);
    }
    Ok(Json(courses))
}

pub async fn get_course(State(db): State<Db>, Path(id): Path<String>) -> AppResult<Json<Course>> {
    let conn = db.lock().map_err(|e| AppError::Internal(e.to_string()))?;
    let mut course = conn
        .query_row(
            "SELECT id, title, description, level, duration_hours, created_at FROM courses WHERE id = ?1",
            [&id],
            |row| {
                Ok(Course {
                    id: row.get(0)?,
                    title: row.get(1)?,
                    description: row.get(2)?,
                    level: row.get(3)?,
                    duration_hours: row.get(4)?,
                    created_at: row.get(5)?,
                    modules: None,
                })
            },
        )
        .map_err(|_| AppError::NotFound(format!("course {id}")))?;

    let mut mod_stmt = conn.prepare(
        "SELECT id, course_id, title, sort_order FROM modules WHERE course_id = ?1 ORDER BY sort_order, title",
    )?;
    let mod_rows = mod_stmt.query_map([&id], |row| {
        Ok(Module {
            id: row.get(0)?,
            course_id: row.get(1)?,
            title: row.get(2)?,
            sort_order: row.get(3)?,
            lessons: None,
        })
    })?;

    let mut modules = Vec::new();
    for m in mod_rows {
        let mut module = m?;
        let mut les_stmt = conn.prepare(
            "SELECT id, module_id, title, body_markdown, sort_order, duration_minutes FROM lessons WHERE module_id = ?1 ORDER BY sort_order, title",
        )?;
        let les_rows = les_stmt.query_map([&module.id], |row| {
            Ok(Lesson {
                id: row.get(0)?,
                module_id: row.get(1)?,
                title: row.get(2)?,
                body_markdown: row.get(3)?,
                sort_order: row.get(4)?,
                duration_minutes: row.get(5)?,
            })
        })?;
        let mut lessons = Vec::new();
        for l in les_rows {
            lessons.push(l?);
        }
        module.lessons = Some(lessons);
        modules.push(module);
    }
    course.modules = Some(modules);
    Ok(Json(course))
}

pub async fn create_course(
    State(db): State<Db>,
    Json(body): Json<CreateCourse>,
) -> AppResult<Json<Course>> {
    if body.title.trim().is_empty() {
        return Err(AppError::BadRequest("title is required".into()));
    }
    let id = Uuid::new_v4().to_string();
    let now = Utc::now().to_rfc3339();
    let conn = db.lock().map_err(|e| AppError::Internal(e.to_string()))?;
    conn.execute(
        "INSERT INTO courses (id, title, description, level, duration_hours, created_at) VALUES (?1,?2,?3,?4,?5,?6)",
        (
            &id,
            body.title.trim(),
            body.description.trim(),
            body.level.trim(),
            body.duration_hours,
            &now,
        ),
    )?;
    Ok(Json(Course {
        id,
        title: body.title.trim().into(),
        description: body.description.trim().into(),
        level: body.level.trim().into(),
        duration_hours: body.duration_hours,
        created_at: now,
        modules: Some(vec![]),
    }))
}

pub async fn update_course(
    State(db): State<Db>,
    Path(id): Path<String>,
    Json(body): Json<UpdateCourse>,
) -> AppResult<Json<Course>> {
    let conn = db.lock().map_err(|e| AppError::Internal(e.to_string()))?;
    let existing: Course = conn
        .query_row(
            "SELECT id, title, description, level, duration_hours, created_at FROM courses WHERE id = ?1",
            [&id],
            |row| {
                Ok(Course {
                    id: row.get(0)?,
                    title: row.get(1)?,
                    description: row.get(2)?,
                    level: row.get(3)?,
                    duration_hours: row.get(4)?,
                    created_at: row.get(5)?,
                    modules: None,
                })
            },
        )
        .map_err(|_| AppError::NotFound(format!("course {id}")))?;

    let title = body.title.unwrap_or(existing.title);
    let description = body.description.unwrap_or(existing.description);
    let level = body.level.unwrap_or(existing.level);
    let duration_hours = body.duration_hours.unwrap_or(existing.duration_hours);

    conn.execute(
        "UPDATE courses SET title=?1, description=?2, level=?3, duration_hours=?4 WHERE id=?5",
        params![title, description, level, duration_hours, id],
    )?;

    Ok(Json(Course {
        id,
        title,
        description,
        level,
        duration_hours,
        created_at: existing.created_at,
        modules: None,
    }))
}

pub async fn delete_course(State(db): State<Db>, Path(id): Path<String>) -> AppResult<Json<serde_json::Value>> {
    let conn = db.lock().map_err(|e| AppError::Internal(e.to_string()))?;
    let n = conn.execute("DELETE FROM courses WHERE id = ?1", [&id])?;
    if n == 0 {
        return Err(AppError::NotFound(format!("course {id}")));
    }
    Ok(Json(serde_json::json!({ "deleted": true, "id": id })))
}

pub async fn create_module(
    State(db): State<Db>,
    Path(course_id): Path<String>,
    Json(body): Json<CreateModule>,
) -> AppResult<Json<Module>> {
    if body.title.trim().is_empty() {
        return Err(AppError::BadRequest("title is required".into()));
    }
    let conn = db.lock().map_err(|e| AppError::Internal(e.to_string()))?;
    let exists: i64 = conn.query_row(
        "SELECT COUNT(*) FROM courses WHERE id = ?1",
        [&course_id],
        |r| r.get(0),
    )?;
    if exists == 0 {
        return Err(AppError::NotFound(format!("course {course_id}")));
    }

    let sort_order = match body.sort_order {
        Some(o) => o,
        None => {
            let max: i32 = conn
                .query_row(
                    "SELECT COALESCE(MAX(sort_order), -1) FROM modules WHERE course_id = ?1",
                    [&course_id],
                    |r| r.get(0),
                )
                .unwrap_or(-1);
            max + 1
        }
    };

    let id = Uuid::new_v4().to_string();
    conn.execute(
        "INSERT INTO modules (id, course_id, title, sort_order) VALUES (?1,?2,?3,?4)",
        (&id, &course_id, body.title.trim(), sort_order),
    )?;

    Ok(Json(Module {
        id,
        course_id,
        title: body.title.trim().into(),
        sort_order,
        lessons: Some(vec![]),
    }))
}

#[derive(Deserialize)]
pub struct LessonQuery {
    pub module_id: Option<String>,
}

pub async fn list_lessons(
    State(db): State<Db>,
    Query(q): Query<LessonQuery>,
) -> AppResult<Json<Vec<Lesson>>> {
    let conn = db.lock().map_err(|e| AppError::Internal(e.to_string()))?;
    let mut lessons = Vec::new();
    if let Some(module_id) = q.module_id {
        let mut stmt = conn.prepare(
            "SELECT id, module_id, title, body_markdown, sort_order, duration_minutes FROM lessons WHERE module_id = ?1 ORDER BY sort_order",
        )?;
        let rows = stmt.query_map([&module_id], map_lesson)?;
        for r in rows {
            lessons.push(r?);
        }
    } else {
        let mut stmt = conn.prepare(
            "SELECT id, module_id, title, body_markdown, sort_order, duration_minutes FROM lessons ORDER BY sort_order",
        )?;
        let rows = stmt.query_map([], map_lesson)?;
        for r in rows {
            lessons.push(r?);
        }
    }
    Ok(Json(lessons))
}

fn map_lesson(row: &rusqlite::Row<'_>) -> rusqlite::Result<Lesson> {
    Ok(Lesson {
        id: row.get(0)?,
        module_id: row.get(1)?,
        title: row.get(2)?,
        body_markdown: row.get(3)?,
        sort_order: row.get(4)?,
        duration_minutes: row.get(5)?,
    })
}

pub async fn get_lesson(State(db): State<Db>, Path(id): Path<String>) -> AppResult<Json<Lesson>> {
    let conn = db.lock().map_err(|e| AppError::Internal(e.to_string()))?;
    let lesson = conn
        .query_row(
            "SELECT id, module_id, title, body_markdown, sort_order, duration_minutes FROM lessons WHERE id = ?1",
            [&id],
            map_lesson,
        )
        .map_err(|_| AppError::NotFound(format!("lesson {id}")))?;
    Ok(Json(lesson))
}

pub async fn create_lesson(
    State(db): State<Db>,
    Json(body): Json<CreateLesson>,
) -> AppResult<Json<Lesson>> {
    if body.title.trim().is_empty() {
        return Err(AppError::BadRequest("title is required".into()));
    }
    if body.module_id.trim().is_empty() {
        return Err(AppError::BadRequest("module_id is required".into()));
    }
    let conn = db.lock().map_err(|e| AppError::Internal(e.to_string()))?;
    let exists: i64 = conn.query_row(
        "SELECT COUNT(*) FROM modules WHERE id = ?1",
        [&body.module_id],
        |r| r.get(0),
    )?;
    if exists == 0 {
        return Err(AppError::NotFound(format!("module {}", body.module_id)));
    }

    let sort_order = match body.sort_order {
        Some(o) => o,
        None => {
            let max: i32 = conn
                .query_row(
                    "SELECT COALESCE(MAX(sort_order), -1) FROM lessons WHERE module_id = ?1",
                    [&body.module_id],
                    |r| r.get(0),
                )
                .unwrap_or(-1);
            max + 1
        }
    };

    let id = Uuid::new_v4().to_string();
    conn.execute(
        "INSERT INTO lessons (id, module_id, title, body_markdown, sort_order, duration_minutes) VALUES (?1,?2,?3,?4,?5,?6)",
        (
            &id,
            &body.module_id,
            body.title.trim(),
            &body.body_markdown,
            sort_order,
            body.duration_minutes,
        ),
    )?;

    Ok(Json(Lesson {
        id,
        module_id: body.module_id,
        title: body.title.trim().into(),
        body_markdown: body.body_markdown,
        sort_order,
        duration_minutes: body.duration_minutes,
    }))
}

pub async fn update_lesson(
    State(db): State<Db>,
    Path(id): Path<String>,
    Json(body): Json<UpdateLesson>,
) -> AppResult<Json<Lesson>> {
    let conn = db.lock().map_err(|e| AppError::Internal(e.to_string()))?;
    let existing = conn
        .query_row(
            "SELECT id, module_id, title, body_markdown, sort_order, duration_minutes FROM lessons WHERE id = ?1",
            [&id],
            map_lesson,
        )
        .map_err(|_| AppError::NotFound(format!("lesson {id}")))?;

    let title = body.title.unwrap_or(existing.title);
    let body_markdown = body.body_markdown.unwrap_or(existing.body_markdown);
    let duration_minutes = body.duration_minutes.unwrap_or(existing.duration_minutes);

    conn.execute(
        "UPDATE lessons SET title=?1, body_markdown=?2, duration_minutes=?3 WHERE id=?4",
        params![title, body_markdown, duration_minutes, id],
    )?;

    Ok(Json(Lesson {
        id,
        module_id: existing.module_id,
        title,
        body_markdown,
        sort_order: existing.sort_order,
        duration_minutes,
    }))
}

pub async fn list_enrollments(State(db): State<Db>) -> AppResult<Json<Vec<Enrollment>>> {
    let conn = db.lock().map_err(|e| AppError::Internal(e.to_string()))?;
    let mut stmt = conn.prepare(
        "SELECT e.id, e.course_id, e.learner_name, e.learner_email, e.progress_percent, e.enrolled_at, c.title
         FROM enrollments e
         JOIN courses c ON c.id = e.course_id
         ORDER BY e.enrolled_at DESC",
    )?;
    let rows = stmt.query_map([], |row| {
        Ok(Enrollment {
            id: row.get(0)?,
            course_id: row.get(1)?,
            learner_name: row.get(2)?,
            learner_email: row.get(3)?,
            progress_percent: row.get(4)?,
            enrolled_at: row.get(5)?,
            course_title: row.get(6)?,
        })
    })?;
    let mut enrollments = Vec::new();
    for r in rows {
        enrollments.push(r?);
    }
    Ok(Json(enrollments))
}

pub async fn create_enrollment(
    State(db): State<Db>,
    Json(body): Json<CreateEnrollment>,
) -> AppResult<Json<Enrollment>> {
    if body.learner_name.trim().is_empty() || body.learner_email.trim().is_empty() {
        return Err(AppError::BadRequest(
            "learner_name and learner_email are required".into(),
        ));
    }
    let conn = db.lock().map_err(|e| AppError::Internal(e.to_string()))?;
    let course_title: String = conn
        .query_row(
            "SELECT title FROM courses WHERE id = ?1",
            [&body.course_id],
            |r| r.get(0),
        )
        .map_err(|_| AppError::NotFound(format!("course {}", body.course_id)))?;

    let id = Uuid::new_v4().to_string();
    let now = Utc::now().to_rfc3339();
    conn.execute(
        "INSERT INTO enrollments (id, course_id, learner_name, learner_email, progress_percent, enrolled_at) VALUES (?1,?2,?3,?4,0,?5)",
        (
            &id,
            &body.course_id,
            body.learner_name.trim(),
            body.learner_email.trim(),
            &now,
        ),
    )?;

    Ok(Json(Enrollment {
        id,
        course_id: body.course_id,
        learner_name: body.learner_name.trim().into(),
        learner_email: body.learner_email.trim().into(),
        progress_percent: 0.0,
        enrolled_at: now,
        course_title: Some(course_title),
    }))
}

pub async fn update_progress(
    State(db): State<Db>,
    Path(id): Path<String>,
    Json(body): Json<UpdateProgress>,
) -> AppResult<Json<Enrollment>> {
    let pct = body.progress_percent.clamp(0.0, 100.0);
    let conn = db.lock().map_err(|e| AppError::Internal(e.to_string()))?;
    let n = conn.execute(
        "UPDATE enrollments SET progress_percent = ?1 WHERE id = ?2",
        params![pct, id],
    )?;
    if n == 0 {
        return Err(AppError::NotFound(format!("enrollment {id}")));
    }
    let enrollment = conn.query_row(
        "SELECT e.id, e.course_id, e.learner_name, e.learner_email, e.progress_percent, e.enrolled_at, c.title
         FROM enrollments e JOIN courses c ON c.id = e.course_id WHERE e.id = ?1",
        [&id],
        |row| {
            Ok(Enrollment {
                id: row.get(0)?,
                course_id: row.get(1)?,
                learner_name: row.get(2)?,
                learner_email: row.get(3)?,
                progress_percent: row.get(4)?,
                enrolled_at: row.get(5)?,
                course_title: row.get(6)?,
            })
        },
    )?;
    Ok(Json(enrollment))
}
