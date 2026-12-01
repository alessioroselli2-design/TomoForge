import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";
import { markOfflineOwner } from "@/lib/offlineDecks";
import { readAuth, isTemporaryAuthError } from "@/lib/authRead";

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(false);
  const generation = React.useRef(0);

  const checkAuth = useCallback(async () => {
    const current=++generation.current;
    setLoading(true);
    setAuthError(false);
    const token = localStorage.getItem("tf_token");
    if (!token) {
      markOfflineOwner(null);
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await readAuth(api,"/auth/me");
      if(current===generation.current){markOfflineOwner(res.data?.user_id);setUser(res.data);}
    } catch (e) {
      if(current!==generation.current)return;
      if(isTemporaryAuthError(e) || e.response?.status !== 401)setAuthError(true);
      else {
        markOfflineOwner(null);
        setUser(null);
        if(e.response?.status===401&&localStorage.getItem("tf_token")===token)localStorage.removeItem("tf_token");
      }
    } finally {
      if(current===generation.current)setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Let the OAuth callback exchange the short-lived Supabase token first.
    if (window.location.pathname === "/oauth/callback" || new URLSearchParams(window.location.hash.slice(1)).has("access_token")) {
      setLoading(false);
      return;
    }
    checkAuth();
  }, [checkAuth]);

  const loginWithToken = useCallback((token, userData) => {
    ++generation.current;
    markOfflineOwner(null);
    if (token) localStorage.setItem("tf_token", token);
    markOfflineOwner(userData?.user_id);
    setUser(userData);
    setAuthError(false);
    setLoading(false);
  }, []);

  const logout = async () => {
    ++generation.current;
    markOfflineOwner(null);
    try { await api.post("/auth/logout",{}, {timeout:12000}); } catch (e) {}
    if (user?.user_id) { try { sessionStorage.removeItem(`tf_draft_v1:${user.user_id}`); } catch {} }
    localStorage.removeItem("tf_token");
    setUser(null);
    setAuthError(false);
    setLoading(false);
  };

  return (
    <AuthContext.Provider value={{ user, setUser, loading, authError, checkAuth, loginWithToken, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
