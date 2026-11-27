import { FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import type { Course, Module } from "../api/types";
import { ErrorState, LoadingState } from "../components/States";

export default function BuilderPage() {
  const [courses, setCourses] = useState<Course[] | null>(null);
  const [selectedId, setSelectedId] = useState<string>("");
  const [detail, setDetail] = useState<Course | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const [courseForm, setCourseForm] = useState({
    title: "",
    description: "",
    level: "Beginner",
    duration_hours: "4",
  });
  const [moduleTitle, setModuleTitle] = useState("");
  const [lessonForm, setLessonForm] = useState({
    module_id: "",
    title: "",
    body_markdown: "",
    duration_minutes: "15",
  });

  async function refreshCourses(preferId?: string) {
    const list = await api.listCourses();
    setCourses(list);
    const nextId = preferId || selectedId || list[0]?.id || "";
    setSelectedId(nextId);
    if (nextId) {
      const full = await api.getCourse(nextId);
      setDetail(full);
      const firstMod = full.modules?.[0]?.id ?? "";
      setLessonForm((f) => ({ ...f, module_id: f.module_id || firstMod }));
    } else {
      setDetail(null);
    }
  }

  useEffect(() => {
    let cancelled = false;
    api
      .listCourses()
      .then(async (list) => {
        if (cancelled) return;
        setCourses(list);
        if (list[0]) {
          setSelectedId(list[0].id);
          const full = await api.getCourse(list[0].id);
          if (!cancelled) {
            setDetail(full);
            setLessonForm((f) => ({
              ...f,
              module_id: full.modules?.[0]?.id ?? "",
            }));
          }
        }
      })
      .catch((err: Error) => {
        if (!cancelled) setLoadError(err.message || "Failed to load");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function onSelectCourse(id: string) {
    setSelectedId(id);
    setToast(null);
    try {
      const full = await api.getCourse(id);
      setDetail(full);
      setLessonForm((f) => ({
        ...f,
        module_id: full.modules?.[0]?.id ?? "",
      }));
    } catch (err) {
      setToast({ kind: "err", text: err instanceof Error ? err.message : "Load failed" });
    }
  }

  async function createCourse(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setToast(null);
    try {
      const created = await api.createCourse({
        title: courseForm.title.trim(),
        description: courseForm.description.trim(),
        level: courseForm.level,
        duration_hours: Number(courseForm.duration_hours) || 0,
      });
      setCourseForm({ title: "", description: "", level: "Beginner", duration_hours: "4" });
      await refreshCourses(created.id);
      setToast({ kind: "ok", text: `Created “${created.title}”. Add a module next.` });
    } catch (err) {
      setToast({ kind: "err", text: err instanceof Error ? err.message : "Create failed" });
    } finally {
      setBusy(false);
    }
  }

  async function addModule(e: FormEvent) {
    e.preventDefault();
    if (!selectedId) return;
    setBusy(true);
    setToast(null);
    try {
      const mod = await api.createModule(selectedId, { title: moduleTitle.trim() });
      setModuleTitle("");
      await onSelectCourse(selectedId);
      setLessonForm((f) => ({ ...f, module_id: mod.id }));
      setToast({ kind: "ok", text: `Module “${mod.title}” added.` });
    } catch (err) {
      setToast({ kind: "err", text: err instanceof Error ? err.message : "Module failed" });
    } finally {
      setBusy(false);
    }
  }

  async function addLesson(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setToast(null);
    try {
      const lesson = await api.createLesson({
        module_id: lessonForm.module_id,
        title: lessonForm.title.trim(),
        body_markdown: lessonForm.body_markdown,
        duration_minutes: Number(lessonForm.duration_minutes) || 15,
      });
      setLessonForm((f) => ({
        ...f,
        title: "",
        body_markdown: "",
        duration_minutes: "15",
      }));
      if (selectedId) await onSelectCourse(selectedId);
      setToast({ kind: "ok", text: `Lesson “${lesson.title}” saved.` });
    } catch (err) {
      setToast({ kind: "err", text: err instanceof Error ? err.message : "Lesson failed" });
    } finally {
      setBusy(false);
    }
  }

  if (loadError) {
    return (
      <ErrorState
        title="Builder needs the API"
        message={`${loadError}. Run the Axum service on port 3867.`}
        action={
          <button className="btn btn--ghost" type="button" onClick={() => window.location.reload()}>
            Retry
          </button>
        }
      />
    );
  }

  if (courses === null) {
    return <LoadingState title="Opening builder…" />;
  }

  const modules: Module[] = detail?.modules ?? [];

  return (
    <>
      <section className="hero" style={{ paddingBottom: "1.25rem" }}>
        <p className="hero__eyebrow">Authoring</p>
        <h1>Course builder</h1>
        <p className="hero__lead">
          Create a course, stack modules, then write lessons with markdown bodies. Keep copy
          instructional — outcomes, exercises, and artifacts — not slide outlines.
        </p>
      </section>

      {toast ? <div className={`toast toast--${toast.kind}`}>{toast.text}</div> : null}

      <div className="builder-stack" style={{ marginTop: "1.25rem" }}>
        <form className="form-panel" onSubmit={createCourse}>
          <h2 style={{ fontSize: "1.2rem", marginBottom: "1rem" }}>New course</h2>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="course-title">Title</label>
              <input
                id="course-title"
                required
                value={courseForm.title}
                onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                placeholder="e.g. Observability for shipping teams"
              />
            </div>
            <div className="field">
              <label htmlFor="course-desc">Description</label>
              <textarea
                id="course-desc"
                required
                value={courseForm.description}
                onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
                placeholder="What skill will learners leave with?"
              />
            </div>
            <div className="field">
              <label htmlFor="course-level">Level</label>
              <select
                id="course-level"
                value={courseForm.level}
                onChange={(e) => setCourseForm({ ...courseForm, level: e.target.value })}
              >
                <option>Beginner</option>
                <option>Intermediate</option>
                <option>Advanced</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="course-hours">Duration (hours)</label>
              <input
                id="course-hours"
                type="number"
                min="0"
                step="0.5"
                value={courseForm.duration_hours}
                onChange={(e) => setCourseForm({ ...courseForm, duration_hours: e.target.value })}
              />
            </div>
          </div>
          <div className="form-actions">
            <button className="btn btn--primary" type="submit" disabled={busy}>
              Create course
            </button>
          </div>
        </form>

        <div className="builder-layout">
          <form className="form-panel" onSubmit={addModule}>
            <h2 style={{ fontSize: "1.2rem", marginBottom: "1rem" }}>Add module</h2>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="target-course">Course</label>
                <select
                  id="target-course"
                  value={selectedId}
                  onChange={(e) => onSelectCourse(e.target.value)}
                  required
                >
                  {courses.length === 0 ? <option value="">No courses</option> : null}
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="module-title">Module title</label>
                <input
                  id="module-title"
                  required
                  value={moduleTitle}
                  onChange={(e) => setModuleTitle(e.target.value)}
                  placeholder="e.g. Measuring what matters"
                  disabled={!selectedId}
                />
              </div>
            </div>
            <div className="form-actions">
              <button className="btn btn--primary" type="submit" disabled={busy || !selectedId}>
                Add module
              </button>
              {selectedId ? (
                <Link className="btn btn--ghost" to={`/courses/${selectedId}`}>
                  Preview course
                </Link>
              ) : null}
            </div>
          </form>

          <form className="form-panel" onSubmit={addLesson}>
            <h2 style={{ fontSize: "1.2rem", marginBottom: "1rem" }}>Add lesson</h2>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="lesson-module">Module</label>
                <select
                  id="lesson-module"
                  required
                  value={lessonForm.module_id}
                  onChange={(e) => setLessonForm({ ...lessonForm, module_id: e.target.value })}
                  disabled={modules.length === 0}
                >
                  {modules.length === 0 ? <option value="">Add a module first</option> : null}
                  {modules.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="lesson-title">Lesson title</label>
                <input
                  id="lesson-title"
                  required
                  value={lessonForm.title}
                  onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
                  placeholder="e.g. Writing actionable SLOs"
                  disabled={!lessonForm.module_id}
                />
              </div>
              <div className="field">
                <label htmlFor="lesson-body">Body (markdown)</label>
                <textarea
                  id="lesson-body"
                  value={lessonForm.body_markdown}
                  onChange={(e) => setLessonForm({ ...lessonForm, body_markdown: e.target.value })}
                  placeholder={"# Heading\n\nTeach the skill. End with an exercise."}
                  disabled={!lessonForm.module_id}
                />
              </div>
              <div className="field">
                <label htmlFor="lesson-mins">Duration (minutes)</label>
                <input
                  id="lesson-mins"
                  type="number"
                  min="1"
                  value={lessonForm.duration_minutes}
                  onChange={(e) =>
                    setLessonForm({ ...lessonForm, duration_minutes: e.target.value })
                  }
                  disabled={!lessonForm.module_id}
                />
              </div>
            </div>
            <div className="form-actions">
              <button
                className="btn btn--primary"
                type="submit"
                disabled={busy || !lessonForm.module_id}
              >
                Add lesson
              </button>
            </div>
          </form>
        </div>

        {detail ? (
          <div className="form-panel">
            <h2 style={{ fontSize: "1.2rem", marginBottom: "0.75rem" }}>
              Structure · {detail.title}
            </h2>
            {(detail.modules?.length ?? 0) === 0 ? (
              <p style={{ margin: 0 }}>No modules yet — add one above.</p>
            ) : (
              <ul style={{ margin: 0, paddingLeft: "1.1rem", color: "var(--text-muted)" }}>
                {detail.modules!.map((m) => (
                  <li key={m.id} style={{ marginBottom: "0.5rem" }}>
                    <strong style={{ color: "var(--text)" }}>{m.title}</strong>
                    <ul>
                      {(m.lessons ?? []).map((l) => (
                        <li key={l.id}>
                          {l.title}{" "}
                          <span style={{ color: "var(--text-dim)" }}>({l.duration_minutes}m)</span>
                        </li>
                      ))}
                      {(m.lessons?.length ?? 0) === 0 ? <li>No lessons</li> : null}
                    </ul>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
      </div>
    </>
  );
}
