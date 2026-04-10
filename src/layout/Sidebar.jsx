import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import {
  LayoutDashboard,
  Package,
  GitCompare,
  CheckCircle,
  ClipboardList,
  ReceiptText,
  Truck,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  LucideNotepadText,
  LucideNotepadTextDashed,
  CheckIcon,
  LucideCheckCheck,
} from "lucide-react";
import useAuth from "../hooks/useAuth";

export default function Sidebar() {
  const { isProductManager, isApprover, isVendor } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [shipmentExpanded, setShipmentExpanded] = useState(
    location.pathname.startsWith("/shipments") || location.pathname.startsWith("/grn")
  );

  const navClass = ({ isActive }) =>
    isActive
      ? "sidebar-link sidebar-link-active"
      : "sidebar-link";

  const isShipmentActive = location.pathname === "/shipments";
  const isGrnActive = location.pathname === "/grn" || location.pathname.startsWith("/grn/");
  const isThreeWayMatchActive = location.pathname.startsWith("/shipments/") && location.pathname !== "/shipments";

  return (
    <aside className="sidebar sticky top-0 h-screen flex-shrink-0">
      <div className="sidebar-title">Procurement Portal</div>

      <nav className="space-y-2">
        {isApprover && (
          <NavLink to="/dashboard" className={navClass}>
            <LayoutDashboard size={18} />
            Dashboard
          </NavLink>
        )}

        {isProductManager && (
          <>
            <NavLink to="/products" className={navClass}>
              <Package size={18} />
              Products
            </NavLink>

            <NavLink to="/comparison" className={navClass}>
              <GitCompare size={18} />
              Comparison
            </NavLink>
          </>
        )}

        {isApprover && (
          <NavLink to="/approvals" className={navClass}>
            <CheckCircle size={18} />
            Approvals
          </NavLink>
        )}

        {(isApprover || isVendor) && (
          <NavLink to="/invoices" className={navClass}>
            <ReceiptText size={18} />
            Invoices
          </NavLink>
        )}

        {(isProductManager || isApprover || isVendor) && (
          <NavLink to="/orders" className={navClass}>
            <ClipboardList size={18} />
            Order Summary
          </NavLink>
        )}

        {isApprover && (
          <div className="space-y-1">
            <button
              onClick={() => setShipmentExpanded(!shipmentExpanded)}
              className={`sidebar-link w-full flex items-center gap-3 px-4 py-3 ${
                isShipmentActive || isGrnActive || isThreeWayMatchActive
                  ? "sidebar-link-active"
                  : ""
              }`}
            >
              <Truck size={18} />
              <span>Shipment</span>
              <span className="ml-auto">
                {shipmentExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
              </span>
            </button>

            {shipmentExpanded && (
              <div className="relative space-y-1">
                {/* GRN Subtab */}
                <div className="relative pl-4">
                  <button
                    onClick={() => navigate("/grn")}
                    className={`sidebar-link flex items-center gap-3 px-4 py-3 w-full ${
                      isGrnActive ? "sidebar-link-active" : ""
                    }`}
                  >
                    <LucideNotepadText size={16} />
                    <span>GRN</span>
                  </button>
                </div>

                {/* 3 Way Match Subtab */}
                <div className="relative pl-4">
                  <button
                    onClick={() => navigate("/shipments")}
                    className={`sidebar-link flex items-center gap-3 px-4 py-3 w-full ${
                      isShipmentActive ? "sidebar-link-active" : ""
                    }`}
                  >
                    <LucideCheckCheck size={16} />
                    <span>3 Way Match</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </nav>
    </aside>
  );
}
