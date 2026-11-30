import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function AccountPage() {
  const navigate = useNavigate();
  const { user, role, logout } = useAuth();

  const initial = user?.email?.charAt(0).toUpperCase() || "?";

  function handleSignOut() {
    logout();
    navigate("/signin", { replace: true });
  }

  return (
    <main>
      <h1>My Account</h1>

      <div className="account-profile-card">
        <div className="profile-avatar account-avatar" aria-hidden="true">
          {initial}
        </div>

        <h2>Your Profile</h2>

        <p className="account-email">{user?.email || "Email unavailable"}</p>

        <div className="account-status">
          <span className="account-status-dot" />
          Currently signed in
        </div>

        <p className="account-welcome">Welcome to your DayBuilder account.</p>

        <div className="account-details">
          <div className="account-detail-row">
            <span>Email address</span>
            <strong>{user?.email || "Email unavailable"}</strong>
          </div>

          <div className="account-detail-row">
            <span>Role:</span>
            <strong>{role || "User"}</strong>
          </div>

          <div className="account-detail-row">
            <span>Account status</span>
            <strong>Active session</strong>
          </div>
        </div>

        <button
          type="button"
          className="account-signout-button"
          onClick={handleSignOut}
        >
          Sign Out
        </button>
      </div>
    </main>
  );
}
