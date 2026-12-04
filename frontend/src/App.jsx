import { Routes, Route } from "react-router-dom";

import TasksPage from "./pages/TasksPage";
import CategoriesPage from "./pages/CategoriesPage";
import CalendarPage from "./pages/CalendarPage";
import AccountPage from "./pages/AccountPage";
import AdminPage from "./pages/AdminPage";
import SignInPage from "./pages/SignInPage";
import SignUpPage from "./pages/SignUpPage";
import NotFoundPage from "./pages/NotFoundPage";
import ProtectedRoute from "./ProtectedRoute";
import NavMenu from "./NavMenu";
import ProfileMenu from "./ProfileMenu";
import { useAuth } from "./context/AuthContext";
import "./App.css";

export default function App() {
  // DAYB-95: only admins get the "Clear completed tasks" button
  const { role, token } = useAuth();

  return (
    <>
      <header className="app-header">
        <span className="app-header-title">
          <span className="brand-mark" aria-hidden="true">
            ✦
          </span>
          <span>DAYBUILDER</span>
        </span>

        <div className="header-actions">
          <ProfileMenu key={token || "signed-out"} />
          <NavMenu />
        </div>
      </header>

      <Routes>
        <Route path="/signin" element={<SignInPage />} />
        <Route path="/signup" element={<SignUpPage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<TasksPage isAdmin={role === "ADMIN"} />} />

          <Route path="/calendar" element={<CalendarPage />} />

          <Route path="/categories" element={<CategoriesPage />} />

          <Route path="/account" element={<AccountPage />} />

          <Route path="/admin" element={<AdminPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  );
}
