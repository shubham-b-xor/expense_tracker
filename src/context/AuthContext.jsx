import { createContext, useEffect, useState } from "react";

export const AuthContext = createContext();
const VALID_ROLES = ["product_manager", "approver", "vendor"];

export function AuthProvider({ children }) {
  const [role, setRole] = useState(() => {
    const savedRole = localStorage.getItem("procurement_role");
    return VALID_ROLES.includes(savedRole) ? savedRole : "approver";
  });

  useEffect(() => {
    localStorage.setItem("procurement_role", role);
  }, [role]);

  const roles = [
    { label: "Product Manager", value: "product_manager" },
    { label: "Approver", value: "approver" },
    { label: "Vendor", value: "vendor" },
  ];

  return (
    <AuthContext.Provider
      value={{
        role,
        setRole,
        roles,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
