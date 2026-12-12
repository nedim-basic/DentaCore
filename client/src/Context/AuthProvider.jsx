/* eslint-disable no-unused-vars */

import { useEffect, useState } from "react";
import AuthContext from "../context/AuthContext";
import authApi from "../services/authApi";

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);

  const [token, setToken] = useState(() => localStorage.getItem("token"));

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const checkSession = async () => {
      if (!token) {
        setUser(null);
        setLoading(false);
        return;
      }

      setLoading(true);

      try {
        const korisnik = await authApi.getMe(token);

        if (!isMounted) return;

        setUser(korisnik);

        localStorage.setItem("user", JSON.stringify(korisnik));
      } catch (error) {
        if (!isMounted) return;

        localStorage.removeItem("token");
        localStorage.removeItem("user");

        setToken(null);
        setUser(null);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    checkSession();

    return () => {
      isMounted = false;
    };
  }, [token]);
  useEffect(() => {
    const handleUnauthorized = () => {
      localStorage.removeItem("token");
      localStorage.removeItem("user");

      setToken(null);
      setUser(null);
      setLoading(false);
    };

    window.addEventListener("auth:unauthorized", handleUnauthorized);

    return () => {
      window.removeEventListener("auth:unauthorized", handleUnauthorized);
    };
  }, []);

useEffect(() => {
    const checkStoredToken = () => {
        const storedToken = localStorage.getItem("token");

        if (token && !storedToken) {
            localStorage.removeItem("user");
            setToken(null);
            setUser(null);
            setLoading(false);
        }
    };

    // Provjera promjena u drugom tabu.
    window.addEventListener("storage", checkStoredToken);

    // Provjera promjena u istom tabu, uključujući DevTools.
    const interval = setInterval(checkStoredToken, 500);

    return () => {
        window.removeEventListener("storage", checkStoredToken);
        clearInterval(interval);
    };
}, [token]);

  const login = (data) => {
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.korisnik));

    setUser(data.korisnik);
    setToken(data.token);
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(token && user),
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;
