import { AuthProvider } from "../context/AuthContext";
import { CartProvider } from "../context/CartContext";
import { ComparisonProvider } from "../context/ComparisonContext";
import { OrderProvider } from "../context/OrderContext";

import Sidebar from "./Sidebar";
import Header from "./Header";
import AppRoutes from "./AppRoutes";

export default function AppLayout() {
  return (
    <AuthProvider>
      <CartProvider>
        <ComparisonProvider>
          <OrderProvider>
            <div className="app-shell h-screen">
              <Sidebar />

              <main className="main-content overflow-y-auto h-screen">
                <Header />
                <div className="section-spacing">
                  <AppRoutes />
                </div>
              </main>
            </div>
          </OrderProvider>
        </ComparisonProvider>
      </CartProvider>
    </AuthProvider>
  );
}