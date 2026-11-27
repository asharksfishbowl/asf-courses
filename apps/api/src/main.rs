mod db;
mod error;
mod handlers;
mod models;
mod seed;

use axum::{
    routing::{get, post, put},
    Router,
};
use std::net::SocketAddr;
use std::sync::{Arc, Mutex};
use tower_http::cors::{Any, CorsLayer};
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

pub type Db = Arc<Mutex<rusqlite::Connection>>;

#[tokio::main]
async fn main() {
    tracing_subscriber::registry()
        .with(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "asf_courses_api=info,tower_http=info".into()),
        )
        .with(tracing_subscriber::fmt::layer())
        .init();

    let conn = db::open_and_migrate().expect("failed to open database");
    seed::seed_if_empty(&conn).expect("failed to seed database");
    let db: Db = Arc::new(Mutex::new(conn));

    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    let app = Router::new()
        .route("/api/health", get(handlers::health))
        .route("/api/courses", get(handlers::list_courses).post(handlers::create_course))
        .route(
            "/api/courses/{id}",
            get(handlers::get_course)
                .put(handlers::update_course)
                .delete(handlers::delete_course),
        )
        .route("/api/courses/{id}/modules", post(handlers::create_module))
        .route(
            "/api/lessons",
            get(handlers::list_lessons).post(handlers::create_lesson),
        )
        .route("/api/lessons/{id}", get(handlers::get_lesson).put(handlers::update_lesson))
        .route(
            "/api/enrollments",
            get(handlers::list_enrollments).post(handlers::create_enrollment),
        )
        .route(
            "/api/enrollments/{id}/progress",
            put(handlers::update_progress),
        )
        .layer(cors)
        .with_state(db);

    let addr = SocketAddr::from(([0, 0, 0, 0], 3867));
    tracing::info!("ASF Courses API listening on http://{addr}");
    let listener = tokio::net::TcpListener::bind(addr).await.expect("bind");
    axum::serve(listener, app).await.expect("serve");
}
