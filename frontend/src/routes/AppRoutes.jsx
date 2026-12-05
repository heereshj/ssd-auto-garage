
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Dashboard from "../pages/Dashboard";
import Customers from "../pages/Customers";
import Vehicles from "../pages/Vehicles";
import JobCards from "../pages/JobCards";
import Services from "../pages/Services";
import Billing from "../pages/Billing";
import Layout from "../components/Layout";
import GarageProfile from "../pages/GarageProfile";
import ServiceHistory from "../pages/ServiceHistory";
import Login from "../pages/Login";
import ProtectedRoute from "../components/ProtectedRoute";
import { useAuth } from "../context/AuthContext";

const AppRoutes = () => {
  const { isAuthenticated } = useAuth();

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={
            isAuthenticated
              ? <Navigate to="/dashboard" replace />
              : <Login />
          }
        />

        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="customers" element={<Customers />} />
          <Route path="vehicles" element={<Vehicles />} />
          <Route path="job-cards" element={<JobCards />} />
          <Route path="service-history" element={<ServiceHistory />} />
          <Route path="services" element={<Services />} />
          <Route path="billing" element={<Billing />} />
          <Route path="garage-profile" element={<GarageProfile />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default AppRoutes;
