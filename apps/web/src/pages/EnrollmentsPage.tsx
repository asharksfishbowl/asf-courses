import { FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import type { Course, Enrollment } from "../api/types";
import ProgressBar from "../components/ProgressBar";
import { EmptyState, ErrorState, LoadingState } from "../components/States";

export default function EnrollmentsPage() {
  const [enrollments, setEnrollments] = useState<Enrollment[] | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState({
    course_id: "",
    learner_name: "",
    learner_email: "",
  });

  async function load() {
    const [e, c] = await Promise.all([api.listEnrollments(), api.listCourses()]);
    setEnrollments(e);
    setCourses(c);
    setForm((f) => ({ ...f, course_id: f.course_id || c[0]?.id || "" }));
  }

  useEffect(() => {
    let cancelled = false;
    load()
      .catch((err: Error) => {
        if (!cancelled) setError(err.message || "Failed to load enrollments");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function onEnroll(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setToast(null);
    try {
      await api.createEnrollment({
        course_id: form.course_id,
        learner_name: form.learner_name.trim(),
        learner_email: form.learner_email.trim(),
      });
      setForm((f) => ({ ...f, learner_name: "", learner_email: "" }));
      await load();
      setToast("Enrollment added.");
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Could not enroll");
    } finally {
      setBusy(false);
    }
  }

  async function bumpProgress(enrollment: Enrollment, delta: number) {
    const next = Math.max(0, Math.min(100, enrollment.progress_percent + delta));
    try {
      await api.updateProgress(enrollment.id, next);
      await load();
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Progress update failed");
    }
  }

  if (error) {
    return (
      <ErrorState
        title="Enrollments unavailable"
        message={`${error}. Ensure the LMS API is running on port 3867.`}
        action={
          <button className="btn btn--ghost" type="button" onClick={() => window.location.reload()}>
            Retry
          </button>
        }
      />
    );
  }

  if (enrollments === null) {
    return <LoadingState title="Loading enrollments…" message="Demo learners and progress." />;
  }

  return (
    <>
      <section className="hero" style={{ paddingBottom: "1.25rem" }}>
        <p className="hero__eyebrow">Learners</p>
        <h1>Enrollments & progress</h1>
        <p className="hero__lead">
          Local demo enrollments for the seeded catalog. Update progress as learners complete
          lessons — this slice is intentionally simple and offline-friendly.
        </p>
      </section>

      <form className="form-panel" onSubmit={onEnroll} style={{ marginBottom: "1.5rem" }}>
        <h2 style={{ fontSize: "1.15rem", marginBottom: "1rem" }}>Enroll a learner</h2>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="enroll-course">Course</label>
            <select
              id="enroll-course"
              required
              value={form.course_id}
              onChange={(e) => setForm({ ...form, course_id: e.target.value })}
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="enroll-name">Name</label>
            <input
              id="enroll-name"
              required
              value={form.learner_name}
              onChange={(e) => setForm({ ...form, learner_name: e.target.value })}
              placeholder="Alex Rivera"
            />
          </div>
          <div className="field">
            <label htmlFor="enroll-email">Email</label>
            <input
              id="enroll-email"
              type="email"
              required
              value={form.learner_email}
              onChange={(e) => setForm({ ...form, learner_email: e.target.value })}
              placeholder="alex@example.com"
            />
          </div>
        </div>
        <div className="form-actions">
          <button className="btn btn--primary" type="submit" disabled={busy || !form.course_id}>
            Enroll
          </button>
        </div>
        {toast ? (
          <div className={`toast ${toast.includes("added") ? "toast--ok" : "toast--err"}`}>
            {toast}
          </div>
        ) : null}
      </form>

      {enrollments.length === 0 ? (
        <EmptyState
          title="No enrollments yet"
          message="Seed data should appear after the API starts — or enroll someone above."
          action={
            <Link className="btn btn--ghost" to="/">
              Browse catalog
            </Link>
          }
        />
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Learner</th>
                <th>Course</th>
                <th>Progress</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {enrollments.map((row) => (
                <tr key={row.id}>
                  <td>
                    <div>{row.learner_name}</div>
                    <div style={{ color: "var(--text-dim)", fontSize: "0.8rem" }}>
                      {row.learner_email}
                    </div>
                  </td>
                  <td>
                    <Link to={`/courses/${row.course_id}`}>
                      {row.course_title ?? row.course_id}
                    </Link>
                  </td>
                  <td>
                    <ProgressBar value={row.progress_percent} />
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: "0.4rem" }}>
                      <button
                        className="btn btn--ghost"
                        type="button"
                        style={{ padding: "0.35rem 0.65rem" }}
                        onClick={() => bumpProgress(row, -10)}
                        aria-label="Decrease progress"
                      >
                        −10%
                      </button>
                      <button
                        className="btn btn--ghost"
                        type="button"
                        style={{ padding: "0.35rem 0.65rem" }}
                        onClick={() => bumpProgress(row, 10)}
                        aria-label="Increase progress"
                      >
                        +10%
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
