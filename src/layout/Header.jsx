import { ShoppingCart } from "lucide-react";
import useAuth from "../hooks/useAuth";
import useCart from "../hooks/useCart";

export default function Header() {
  const { role, setRole, roles } = useAuth();
  const { getCartCount } = useCart();

  return (
    <div className="page-header">
      <div>
        <h1>Enterprise Procurement</h1>
        <p className="text-sm text-gray-500 mt-1">
          Manage sourcing, comparison and approvals
        </p>
      </div>

      <div className="flex items-center gap-6">
        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="select"
        >
          {roles.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>

        <div className="relative">
          <ShoppingCart size={20} />
          {getCartCount() > 0 && (
            <span className="absolute -top-2 -right-2 bg-blue-600 text-white text-xs rounded-full px-2 py-0.5">
              {getCartCount()}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}