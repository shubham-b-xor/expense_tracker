import { Routes, Route } from "react-router-dom";
import Products from "../pages/Products";
import Comparison from "../pages/Comparison";
import Approvals from "../pages/Approvals";
import OrdersSummary from "../pages/OrdersSummary";
import Dashboard from "../pages/Dashboard";
import Invoices from "../pages/Invoices";
import Shipment from "../pages/Shipment";
import ThreeWayMatch from "../pages/ThreeWayMatch";
import GRN from "../pages/GRN";
import ProtectedRoute from "./ProtectedRoute";

function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/products"
        element={
          <ProtectedRoute allowedRoles={["product_manager"]}>
            <Products />
          </ProtectedRoute>
        }
      />

      <Route
        path="/comparison"
        element={
          <ProtectedRoute allowedRoles={["product_manager"]}>
            <Comparison />
          </ProtectedRoute>
        }
      />

      <Route
        path="/approvals"
        element={
          <ProtectedRoute allowedRoles={["approver"]}>
            <Approvals />
          </ProtectedRoute>
        }
      />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute allowedRoles={["approver"]}>
            <Dashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/invoices"
        element={
          <ProtectedRoute allowedRoles={["approver", "vendor"]}>
            <Invoices />
          </ProtectedRoute>
        }
      />

      <Route
        path="/orders"
        element={<OrdersSummary />}
      />

      <Route
        path="/shipments"
        element={
          <ProtectedRoute allowedRoles={["approver"]}>
            <Shipment />
          </ProtectedRoute>
        }
      />

      <Route
        path="/shipments/:shipmentId"
        element={
          <ProtectedRoute allowedRoles={["approver"]}>
            <ThreeWayMatch />
          </ProtectedRoute>
        }
      />

      <Route
        path="/grn"
        element={<GRN />}
      />

      <Route path="*" element={<Dashboard />} />
    </Routes>
  );
}

export default AppRoutes;
