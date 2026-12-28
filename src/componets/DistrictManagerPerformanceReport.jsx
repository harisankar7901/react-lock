import { useNavigate } from "react-router-dom";
import { logoutEverywhere } from "../api/logout.js";
import PerformanceDashboard from "./PerformanceDashboard.jsx";

export default function DistrictManagerPerformanceReport() {
  const navigate = useNavigate();

  const logout = async () => {
    await logoutEverywhere();
    navigate("/", { replace: true });
  };

  return <PerformanceDashboard onLogout={logout} />;
}
