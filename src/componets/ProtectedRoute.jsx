import React, { useEffect } from "react";
import { Navigate } from "react-router-dom";
import api from "../api/api.js";

const ProtectedRoute = ({ children, allowedRoles, blockedRoles, redirectTo = "/dash" }) => {
  const token = localStorage.getItem("token");

  // Every request already checks the login on the server. This hourly check only
  // covers a page left open and idle; the api helper goes to login on a 401.
  useEffect(() => {
    if (!token) return undefined;
    const timer = window.setInterval(() => {
      if (localStorage.getItem("token")) api.get("auth/session").catch(() => {});
    }, 60 * 60 * 1000);
    return () => window.clearInterval(timer);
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
