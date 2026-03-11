import { useEffect, useState } from "react";
import { ShoppingCart } from "lucide-react";
import useAuth from "../hooks/useAuth";
import useCart from "../hooks/useCart";
import CartDrawer from "../components/CartDrawer";
import { fetchVendors } from "../services/api";

export default function Header() {
  const { role, setRole, roles, isVendor, vendorName, setVendorName } = useAuth();
  const { getCartCount } = useCart();
  const [isCartOpen, setIsCartOpen] = useState(false);

  useEffect(() => {
    if (!isVendor || vendorName) return;
    let active = true;
    (async () => {
      try {
        const vendors = await fetchVendors();
        if (!active) return;
        const firstVendorName = vendors?.[0]?.vendorName || "";
        if (firstVendorName) setVendorName(firstVendorName);
      } catch {
        // keep empty vendorName if vendor list fails
      }
    })();
    return () => {
      active = false;
    };
  }, [isVendor, vendorName, setVendorName]);

  return (
    <>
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

          {role === "product_manager" ? <div
            className="relative cursor-pointer transition hover:scale-105"
            onClick={() => setIsCartOpen(true)}
          >
            <ShoppingCart size={22} />
            {getCartCount() > 0 && (
              <span className="absolute -top-2 -right-2 bg-blue-600 text-white text-xs rounded-full px-2 py-0.5">
                {getCartCount()}
              </span>
            )}
          </div> : null}


        </div>
      </div>

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
      />
    </>
  );
}
