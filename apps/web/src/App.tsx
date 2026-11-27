import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import BuilderPage from "./pages/BuilderPage";
import CatalogPage from "./pages/CatalogPage";
import CourseDetailPage from "./pages/CourseDetailPage";
import EnrollmentsPage from "./pages/EnrollmentsPage";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<CatalogPage />} />
        <Route path="courses/:id" element={<CourseDetailPage />} />
        <Route path="builder" element={<BuilderPage />} />
        <Route path="enrollments" element={<EnrollmentsPage />} />
      </Route>
    </Routes>
  );
}
