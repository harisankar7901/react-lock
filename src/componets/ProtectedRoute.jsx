import React, { useEffect } from "react";
import { Navigate } from "react-router-dom";
import api from "../api/api.js";

const ProtectedRoute = ({ children, allowedRoles, blockedRoles, redirectTo = "/dash" }) => {
  const token = localStorage.getItem("token");

  // Notice a logout made on another device. The api helper sends the user to
  // the login page on a 401; any other failure is ignored.
  useEffect(() => {
    if (!token) return undefined;
    const check = () => {
      if (document.visibilityState === "visible" && localStorage.getItem("token")) {
        api.get("auth/session").catch(() => {});
      }
    };
    const timer = window.setInterval(check, 60 * 1000);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [token]);

  if (!token) {
    return <Navigate to="/" replace />;
  }

  const user = JSON.parse(localStorage.getItem("user") || "{}");
  if (
    (allowedRoles && !allowedRoles.includes(user.role)) ||
    blockedRoles?.includes(user.role)
  ) {
    return <Navigate to={redirectTo} replace />;
  }

  return children;
};

export default ProtectedRoute;
