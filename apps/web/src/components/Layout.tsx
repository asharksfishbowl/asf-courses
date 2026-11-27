import { NavLink, Outlet } from "react-router-dom";

export default function Layout() {
  return (
    <>
      <header className="site-header">
        <div className="shell site-header__inner">
          <NavLink to="/" className="brand" end>
            <span className="brand__mark">ASF Courses</span>
            <span className="brand__tag">Ship skills, not slides</span>
          </NavLink>
          <nav className="nav" aria-label="Primary">
            <NavLink to="/" end>
              Catalog
            </NavLink>
            <NavLink to="/builder">Builder</NavLink>
            <NavLink to="/enrollments">Enrollments</NavLink>
          </nav>
        </div>
      </header>
      <main>
        <div className="shell">
          <Outlet />
        </div>
      </main>
      <footer className="site-footer">
        <div className="shell site-footer__inner">
          <span>ASF Courses · MIT</span>
          <span>API :3867 · Content :3868</span>
        </div>
      </footer>
    </>
  );
}
