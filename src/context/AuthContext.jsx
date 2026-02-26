import { createContext, useState } from "react";

export const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [role, setRole] = useState("product_manager");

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