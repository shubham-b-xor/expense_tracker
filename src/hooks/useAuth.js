import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";

export default function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  const { role, setRole, vendorName, setVendorName, roles } = context;

  const isProductManager = role === "product_manager";
  const isApprover = role === "approver";
  const isVendor = role === "vendor";

  return {
    role,
    setRole,
    vendorName,
    setVendorName,
    roles,
    isProductManager,
    isApprover,
    isVendor,
  };
}
