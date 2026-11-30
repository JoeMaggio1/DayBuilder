import { createContext, useContext, useState, useEffect } from "react";

import { getCurrentUser } from "../services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("authToken"));

  const [role, setRole] = useState(() => localStorage.getItem("userRole"));

  const [profile, setProfile] = useState(null);

  // Retrieve the user's profile whenever the token changes
  useEffect(() => {
    if (!token) {
      return;
    }

    let active = true;

    getCurrentUser(token)
      .then((user) => {
        if (active) {
          setProfile({ token, user });
        }
      })
      .catch((error) => {
        if (active) {
          setProfile(null);
          console.error("Profile loading failed:", error);
        }
      });

    return () => {
      active = false;
    };
  }, [token]);

  // Prevent a previous account's profile from being displayed
  const user = token && profile?.token === token ? profile.user : null;

  function login(newToken, newRole) {
    localStorage.setItem("authToken", newToken);
    localStorage.setItem("userRole", newRole);

    if (newToken !== token) {
      setProfile(null);
    }

    setToken(newToken);
    setRole(newRole);
  }

  function logout() {
    localStorage.removeItem("authToken");
    localStorage.removeItem("userRole");

    setToken(null);
    setRole(null);
    setProfile(null);
  }

  return (
    <AuthContext.Provider
      value={{
        token,
        role,
        user,
        isAuthenticated: Boolean(token),
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
