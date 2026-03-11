import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  GitCompare,
  CheckCircle,
  ClipboardList,
  ReceiptText,
} from "lucide-react";
import useAuth from "../hooks/useAuth";

export default function Sidebar() {
  const { isProductManager, isApprover, isVendor } = useAuth();

  const navClass = ({ isActive }) =>
    isActive
      ? "sidebar-link sidebar-link-active"
      : "sidebar-link";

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
      </nav>
    </aside>
  );
}
