import { useCallback, useEffect, useState } from "react";
import { AuthContext } from "./authContext";
import { api } from "../services/api";

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState("");

  const refreshUser = useCallback(async () => {
    setLoading(true);
    setAuthError("");

    try {
      const data = await api("/auth/me");
      setUser(data.user || null);
      return data.user || null;
    } catch (error) {
      setUser(null);
      if (error.status !== 401) {
        setAuthError(error.message || "Unable to verify session");
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    api("/auth/me")
      .then((data) => {
        if (!active) return;
        setUser(data.user || null);
        setAuthError("");
      })
      .catch((error) => {
        if (!active) return;
        setUser(null);
        if (error.status !== 401) {
          setAuthError(error.message || "Unable to verify session");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, setUser, loading, authError, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
};
