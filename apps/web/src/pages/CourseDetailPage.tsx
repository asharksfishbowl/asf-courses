import { useEffect, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Link, useParams } from "react-router-dom";
import { api } from "../api/client";
import type { Course, Lesson } from "../api/types";
import { EmptyState, ErrorState, LoadingState } from "../components/States";

export default function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [course, setCourse] = useState<Course | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [enrollMsg, setEnrollMsg] = useState<string | null>(null);
  const [enrolling, setEnrolling] = useState(false);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setCourse(null);
    setError(null);
    api
      .getCourse(id)
      .then((data) => {
        if (cancelled) return;
        setCourse(data);
        const first = data.modules?.flatMap((m) => m.lessons ?? [])[0];
        setActiveLessonId(first?.id ?? null);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message || "Course not found");
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const activeLesson: Lesson | undefined = useMemo(() => {
    if (!course?.modules || !activeLessonId) return undefined;
    for (const mod of course.modules) {
      const found = mod.lessons?.find((l) => l.id === activeLessonId);
      if (found) return found;
    }
    return undefined;
  }, [course, activeLessonId]);

  async function demoEnroll() {
    if (!course) return;
    setEnrolling(true);
    setEnrollMsg(null);
    try {
      await api.createEnrollment({
        course_id: course.id,
        learner_name: "Demo Learner",
        learner_email: `demo.${Date.now()}@asf.courses`,
      });
      setEnrollMsg("Enrolled as Demo Learner — see Enrollments for progress.");
    } catch (err) {
      setEnrollMsg(err instanceof Error ? err.message : "Enrollment failed");
    } finally {
      setEnrolling(false);
    }
  }

  if (error) {
    return (
      <>
        <Link to="/" className="back-link">
          ← Catalog
        </Link>
        <ErrorState
          title="Course unavailable"
          message={error}
          action={
            <Link className="btn btn--ghost" to="/">
              Back to catalog
            </Link>
          }
        />
      </>
    );
  }

  if (!course) {
    return <LoadingState title="Loading course…" message="Pulling modules and lessons." />;
  }

  const modules = course.modules ?? [];
  const lessonCount = modules.reduce((n, m) => n + (m.lessons?.length ?? 0), 0);

  return (
    <>
      <Link to="/" className="back-link">
        ← Catalog
      </Link>

      <header className="course-hero">
        <span className="chip">{course.level}</span>
        <h1>{course.title}</h1>
        <p>{course.description}</p>
        <div className="meta-row" style={{ marginBottom: "1rem" }}>
          <span>{course.duration_hours} hours</span>
          <span>
            {modules.length} modules · {lessonCount} lessons
          </span>
        </div>
        <div className="hero__actions">
          <button className="btn btn--primary" type="button" disabled={enrolling} onClick={demoEnroll}>
            {enrolling ? "Enrolling…" : "Demo enroll"}
          </button>
          <Link className="btn btn--ghost" to="/enrollments">
            Track progress
          </Link>
        </div>
        {enrollMsg ? (
          <div className={`toast ${enrollMsg.includes("Enrolled") ? "toast--ok" : "toast--err"}`}>
            {enrollMsg}
          </div>
        ) : null}
      </header>

      {modules.length === 0 ? (
        <EmptyState
          title="No modules yet"
          message="Add modules and lessons in the course builder to flesh out this path."
          action={
            <Link className="btn btn--primary" to="/builder">
              Open builder
            </Link>
          }
        />
      ) : (
        <div className="module-list">
          {modules.map((mod, i) => (
            <section
              key={mod.id}
              className="module-block"
              style={{ animationDelay: `${i * 0.05}s` }}
            >
              <div className="module-block__head">
                <h3>
                  Module {i + 1}: {mod.title}
                </h3>
                <span className="meta-row">{mod.lessons?.length ?? 0} lessons</span>
              </div>
              {(mod.lessons?.length ?? 0) === 0 ? (
                <p style={{ padding: "1rem 1.15rem", margin: 0 }}>No lessons in this module yet.</p>
              ) : (
                <ul className="lesson-list">
                  {mod.lessons!.map((lesson) => (
                    <li key={lesson.id}>
                      <button
                        type="button"
                        className={`lesson-row${activeLessonId === lesson.id ? " active" : ""}`}
                        onClick={() => setActiveLessonId(lesson.id)}
                      >
                        <span className="lesson-row__title">{lesson.title}</span>
                        <span className="lesson-row__meta">{lesson.duration_minutes} min</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}

      {activeLesson ? (
        <article className="lesson-panel">
          <h2>{activeLesson.title}</h2>
          <div className="markdown">
            <ReactMarkdown>{activeLesson.body_markdown || "_No lesson body yet._"}</ReactMarkdown>
          </div>
        </article>
      ) : null}
    </>
  );
}
