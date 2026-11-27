import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import type { Course } from "../api/types";
import { EmptyState, ErrorState, LoadingState } from "../components/States";

export default function CatalogPage() {
  const [courses, setCourses] = useState<Course[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    api
      .listCourses()
      .then((data) => {
        if (!cancelled) setCourses(data);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message || "Could not load courses");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <section className="hero">
        <p className="hero__eyebrow">Learning that ships</p>
        <h1>
          ASF Courses
          <br />
          <span>Ship skills, not slides</span>
        </h1>
        <p className="hero__lead">
          Practice-first courses for builders — systems thinking, API design, and
          workflows you can take back to your team the same day.
        </p>
        <div className="hero__actions">
          <Link className="btn btn--primary" to="/builder">
            Open course builder
          </Link>
          <Link className="btn btn--ghost" to="/enrollments">
            View enrollments
          </Link>
        </div>
      </section>

      <section>
        <div className="section-head">
          <div>
            <h2>Course catalog</h2>
            <p style={{ margin: 0 }}>Browse seeded paths or courses you create in the builder.</p>
          </div>
        </div>

        {error ? (
          <ErrorState
            title="Could not reach the LMS API"
            message={`${error}. Start the Rust API on port 3867, then refresh.`}
            action={
              <button className="btn btn--ghost" type="button" onClick={() => window.location.reload()}>
                Retry
              </button>
            }
          />
        ) : courses === null ? (
          <LoadingState title="Loading catalog…" message="Fetching courses from the API." />
        ) : courses.length === 0 ? (
          <EmptyState
            title="No courses yet"
            message="Create your first course in the builder — modules and lessons come next."
            action={
              <Link className="btn btn--primary" to="/builder">
                Create a course
              </Link>
            }
          />
        ) : (
          <div className="course-grid">
            {courses.map((course, i) => (
              <Link
                key={course.id}
                to={`/courses/${course.id}`}
                className="course-tile"
                style={{ animationDelay: `${i * 0.06}s` }}
              >
                <span className="chip">{course.level}</span>
                <h3>{course.title}</h3>
                <p>{course.description}</p>
                <div className="meta-row">
                  <span>{course.duration_hours} hours</span>
                  <span>View modules →</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
