import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";

export default function ProfileMenu() {
  const { user, role, isAuthenticated, logout } = useAuth();

  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) {
      return;
    }

    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  if (!isAuthenticated) {
    return null;
  }

  const initial = user?.email?.charAt(0).toUpperCase() || "?";

  function handleAccount() {
    setOpen(false);
    navigate("/account");
  }

  function handleSignOut() {
    setOpen(false);
    logout();
    navigate("/signin", { replace: true });
  }

  return (
    <div className="profile-menu" ref={menuRef}>
      <button
        type="button"
        className="profile-trigger"
        aria-label="Profile menu"
        aria-expanded={open}
        aria-controls="profile-dropdown"
        onClick={() => setOpen((isOpen) => !isOpen)}
      >
        <span className="profile-email">{user?.email || "My Account"}</span>

        <span className="profile-avatar" aria-hidden="true">
          {initial}
        </span>
      </button>

      {open && (
        <div className="profile-dropdown" id="profile-dropdown">
          <div className="profile-dropdown-info">
            <span className="profile-avatar dropdown-avatar">{initial}</span>

            <strong>{user?.email || "Email unavailable"}</strong>

            <small>{role || "USER"} · Signed in</small>
          </div>

          <button type="button" onClick={handleAccount}>
            My Account
          </button>

          <button
            type="button"
            className="profile-signout"
            onClick={handleSignOut}
          >
            Sign Out
          </button>
        </div>
      )}
    </div>
  );
}
