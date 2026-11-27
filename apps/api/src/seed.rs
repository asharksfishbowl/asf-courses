use chrono::Utc;
use rusqlite::Connection;
use uuid::Uuid;

pub fn seed_if_empty(conn: &Connection) -> rusqlite::Result<()> {
    let count: i64 = conn.query_row("SELECT COUNT(*) FROM courses", [], |r| r.get(0))?;
    if count > 0 {
        return Ok(());
    }

    let now = Utc::now().to_rfc3339();

    // Course 1: Systems Thinking for Builders
    let c1 = Uuid::new_v4().to_string();
    conn.execute(
        "INSERT INTO courses (id, title, description, level, duration_hours, created_at) VALUES (?1,?2,?3,?4,?5,?6)",
        (
            &c1,
            "Systems Thinking for Builders",
            "Learn to model complex products as feedback loops, constraints, and leverage points. Designed for engineers and product leads who ship systems, not slides — you will map real workflows, find bottlenecks, and design interventions that stick.",
            "Intermediate",
            6.5,
            &now,
        ),
    )?;

    let m1 = insert_module(conn, &c1, "Foundations of Systems", 0)?;
    insert_lesson(
        conn,
        &m1,
        "What is a system?",
        r#"# What is a system?

A **system** is a set of elements interconnected in such a way that they produce their own pattern of behavior over time.

## Elements, interconnections, purpose

1. **Elements** — the visible parts (people, services, queues, databases).
2. **Interconnections** — the relationships and information flows that hold elements together.
3. **Purpose / function** — the reason the system behaves as it does; often unstated.

> If you change elements and leave interconnections and purpose alone, the system often keeps behaving the same way.

## Practice

Pick a product you ship. List five elements, three feedback loops, and one purpose that is *not* in the marketing copy.
"#,
        0,
        20,
    )?;
    insert_lesson(
        conn,
        &m1,
        "Feedback loops and delays",
        r#"# Feedback loops and delays

## Reinforcing vs balancing

- **Reinforcing loops** amplify change (viral growth, technical debt compounding).
- **Balancing loops** seek a goal (error budgets, inventory restocking).

Delays hide cause and effect. When the delay is longer than your observation window, you will "fix" the wrong thing.

## Exercise

Draw a loop diagram for onboarding completion rate. Mark where measurement delay sits between action and result.
"#,
        1,
        25,
    )?;

    let m2 = insert_module(conn, &c1, "Finding Leverage", 1)?;
    insert_lesson(
        conn,
        &m2,
        "Constraints and bottlenecks",
        r#"# Constraints and bottlenecks

Throughput is governed by the **constraint** — the resource that limits the whole system.

## Steps

1. Identify the constraint (not the loudest complaint).
2. Exploit it (remove idle time on the constraint).
3. Subordinate everything else to it.
4. Elevate only after exploitation is exhausted.

Shipping more features into a constrained review queue makes the system *worse*.
"#,
        0,
        30,
    )?;
    insert_lesson(
        conn,
        &m2,
        "Designing interventions",
        r#"# Designing interventions

High-leverage interventions change structure: incentives, information flows, or rules — not just local effort.

## Checklist

- Does this change a reinforcing loop into a balancing one (or vice versa)?
- Who receives information earlier after this change?
- What unintended side effect would prove the model wrong?

Write a one-page intervention for a real team process and peer-review it against this checklist.
"#,
        1,
        35,
    )?;

    // Course 2: Practical API Design
    let c2 = Uuid::new_v4().to_string();
    conn.execute(
        "INSERT INTO courses (id, title, description, level, duration_hours, created_at) VALUES (?1,?2,?3,?4,?5,?6)",
        (
            &c2,
            "Practical API Design",
            "Design HTTP APIs that teams can evolve for years. Cover resource modeling, error contracts, versioning without pain, and documentation that engineers actually trust. Every lesson ends with a concrete artifact you can drop into a real service.",
            "Beginner",
            5.0,
            &now,
        ),
    )?;

    let m3 = insert_module(conn, &c2, "Resources and Contracts", 0)?;
    insert_lesson(
        conn,
        &m3,
        "Nouns, verbs, and URLs",
        r#"# Nouns, verbs, and URLs

Good APIs expose **resources** (nouns) and use HTTP methods as the verbs.

## Rules of thumb

- Prefer `/courses/42` over `/getCourse?id=42`.
- Collections are plural; members are identified.
- Nested resources only when the child has no meaning outside the parent.

## Artifact

Sketch five resources for an LMS. Write the list, create, and get-by-id routes for each.
"#,
        0,
        20,
    )?;
    insert_lesson(
        conn,
        &m3,
        "Errors that teach",
        r#"# Errors that teach

Clients should be able to recover — or at least report — from your errors without reading the server logs.

## Shape

```json
{
  "error": "Course not found",
  "code": "COURSE_NOT_FOUND",
  "details": { "id": "…" }
}
```

Use stable codes for programmatic handling and human messages for operators. Map validation failures to `400`, auth to `401`/`403`, and missing resources to `404`.
"#,
        1,
        18,
    )?;

    let m4 = insert_module(conn, &c2, "Evolution and Trust", 1)?;
    insert_lesson(
        conn,
        &m4,
        "Versioning without drama",
        r#"# Versioning without drama

Prefer **additive** change. New optional fields and new endpoints beat breaking renames.

When you must break:

1. Introduce the new shape alongside the old.
2. Deprecate with a sunset header and changelog date.
3. Remove only after clients have migrated.

Document compatibility windows in the repo README — not only in a wiki.
"#,
        0,
        22,
    )?;
    insert_lesson(
        conn,
        &m4,
        "Docs as a product surface",
        r#"# Docs as a product surface

Your OpenAPI (or equivalent) is part of the product. Treat examples as tests: if an example drifts, CI should fail.

## Minimum bar

- Auth scheme stated once, clearly.
- Every error code listed with meaning.
- One happy-path walkthrough for the primary workflow.

Ship a short "first request in five minutes" page for this LMS API as your practice deliverable.
"#,
        1,
        25,
    )?;

    // Demo enrollments
    let e1 = Uuid::new_v4().to_string();
    conn.execute(
        "INSERT INTO enrollments (id, course_id, learner_name, learner_email, progress_percent, enrolled_at) VALUES (?1,?2,?3,?4,?5,?6)",
        (&e1, &c1, "Amina Okonkwo", "amina@example.com", 45.0, &now),
    )?;
    let e2 = Uuid::new_v4().to_string();
    conn.execute(
        "INSERT INTO enrollments (id, course_id, learner_name, learner_email, progress_percent, enrolled_at) VALUES (?1,?2,?3,?4,?5,?6)",
        (&e2, &c2, "Jordan Lee", "jordan@example.com", 12.5, &now),
    )?;
    let e3 = Uuid::new_v4().to_string();
    conn.execute(
        "INSERT INTO enrollments (id, course_id, learner_name, learner_email, progress_percent, enrolled_at) VALUES (?1,?2,?3,?4,?5,?6)",
        (&e3, &c2, "Samira Chen", "samira@example.com", 78.0, &now),
    )?;

    Ok(())
}

fn insert_module(conn: &Connection, course_id: &str, title: &str, sort_order: i32) -> rusqlite::Result<String> {
    let id = Uuid::new_v4().to_string();
    conn.execute(
        "INSERT INTO modules (id, course_id, title, sort_order) VALUES (?1,?2,?3,?4)",
        (&id, course_id, title, sort_order),
    )?;
    Ok(id)
}

fn insert_lesson(
    conn: &Connection,
    module_id: &str,
    title: &str,
    body: &str,
    sort_order: i32,
    duration_minutes: i32,
) -> rusqlite::Result<()> {
    let id = Uuid::new_v4().to_string();
    conn.execute(
        "INSERT INTO lessons (id, module_id, title, body_markdown, sort_order, duration_minutes) VALUES (?1,?2,?3,?4,?5,?6)",
        (&id, module_id, title, body, sort_order, duration_minutes),
    )?;
    Ok(())
}
