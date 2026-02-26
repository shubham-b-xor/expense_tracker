import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify"; // ✅ added

import products from "../data/products";
import vendors from "../data/vendors";

import useCart from "../hooks/useCart";
import useComparison from "../hooks/useComparison";
import useOrders from "../hooks/useOrders";
import useAuth from "../hooks/useAuth";

import Card from "../components/ui/Card";
import SummaryCard from "../components/SummaryCard";

export default function Comparison() {
  const navigate = useNavigate();

  const { isProductManager } = useAuth();
  const { cartItems, clearCart } = useCart();
  const {
    comparisonItems,
    setComparisonItems,
    selectVendor,
    clearComparison,
  } = useComparison();
  const { createOrder } = useOrders();

  if (!isProductManager) {
    return (
      <Card>
        <p className="text-sm text-gray-500">
          Comparison page is available only for Product Manager.
        </p>
      </Card>
    );
  }

  useEffect(() => {
    if (cartItems.length === 0) {
      setComparisonItems([]);
      return;
    }

    const updatedItems = cartItems.map((cartItem) => {
      const existing = comparisonItems.find(
        (item) => item.productId === cartItem.productId
      );

      return {
        productId: cartItem.productId,
        quantity: cartItem.quantity,
        selectedVendorId: existing?.selectedVendorId || null,
      };
    });

    setComparisonItems(updatedItems);
  }, [cartItems]);

  if (cartItems.length === 0) {
    return (
      <Card>
        <p className="text-sm text-gray-500">
          Your cart is empty. Please add products first.
        </p>
      </Card>
    );
  }

  // ✅ UPDATED LOGIC WITH TOAST
  const handleVendorSelect = (productId, vendorId) => {
    const selectedItem = comparisonItems.find(
      (item) => item.productId === productId
    );

    const selectedVendor = vendors.find(
      (v) => v.vendorId === vendorId
    );

    if (!selectedItem || !selectedVendor) return;

    // 🚫 Prevent selection if stock is less than required quantity
    if (selectedVendor.stock < selectedItem.quantity) {
      toast.error(
        "Quantity Out Of Stock"
      );
      return;
    }

    selectVendor(productId, vendorId);
  };

  const allVendorsSelected = () =>
    comparisonItems.every((item) => item.selectedVendorId);

  const handleProceed = () => {
    if (!allVendorsSelected()) return;

    const orderItems = comparisonItems.map((item) => {
      const vendor = vendors.find(
        (v) => v.vendorId === item.selectedVendorId
      );

      return {
        productId: item.productId,
        vendorId: item.selectedVendorId,
        quantity: item.quantity,
        total: vendor.unitPrice * item.quantity,
        deliveryDays: vendor.deliveryDays,
      };
    });

    const maxDeliveryDays = Math.max(
      ...orderItems.map((item) => item.deliveryDays)
    );

    const expectedDeliveryDate = new Date();
    expectedDeliveryDate.setDate(
      expectedDeliveryDate.getDate() + maxDeliveryDays
    );

    createOrder({
      items: orderItems,
      destination: "Germany",
      expectedDeliveryDate: expectedDeliveryDate.toISOString(),
    });

    clearCart();
    clearComparison();
    navigate("/orders");
  };

  const summaryItems = comparisonItems
    .filter((item) => item.selectedVendorId)
    .map((item) => {
      const product = products.find(
        (p) => p.id === item.productId
      );

      const vendor = vendors.find(
        (v) => v.vendorId === item.selectedVendorId
      );

      return {
        id: item.productId,
        name: product.name,
        vendorName: vendor.vendorName,
        quantity: item.quantity,
        total: vendor.unitPrice * item.quantity,
      };
    });

  const grandTotal = summaryItems.reduce(
    (sum, item) => sum + item.total,
    0
  );

  return (
  <div className="flex flex-col h-screen">
    <h1 className="text-2xl font-semibold text-gray-800 mb-6">
      Vendor Comparison
    </h1>

    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 min-h-0">
      
      {/* ✅ Scroll ONLY here */}
      <div className="lg:col-span-2 space-y-6 overflow-y-auto pr-2">
        {comparisonItems.map((item) => {
          const product = products.find(
            (p) => p.id === item.productId
          );

          const productVendors = vendors.filter(
            (v) => v.productId === product.id
          );

          return (
            <Card key={product.id}>
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                {product.name}
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-gray-600">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2">Select</th>
                      <th className="text-left py-2">Vendor</th>
                      <th className="text-left py-2">Unit Price</th>
                      <th className="text-left py-2">Quantity</th>
                      <th className="text-left py-2">Delivery</th>
                      <th className="text-left py-2">Rating</th>
                      <th className="text-left py-2">Warranty</th>
                      <th className="text-left py-2">Stock</th>
                    </tr>
                  </thead>
                  <tbody>
                    {productVendors.map((vendor) => {
                      const isSelected =
                        vendor.vendorId === item.selectedVendorId;

                      return (
                        <tr
                          key={vendor.vendorId}
                          className={`border-b ${
                            isSelected ? "bg-blue-50" : ""
                          }`}
                        >
                          <td className="py-2">
                            <input
                              type="radio"
                              checked={isSelected}
                              onChange={() =>
                                handleVendorSelect(
                                  product.id,
                                  vendor.vendorId
                                )
                              }
                            />
                          </td>
                          <td>{vendor.vendorName}</td>
                          <td>$ {vendor.unitPrice}</td>
                          <td>{item.quantity}</td>
                          <td>{vendor.deliveryDays} days</td>
                          <td>{vendor.rating}</td>
                          <td>{vendor.warrantyMonths} mo</td>
                          <td>{vendor.stock}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          );
        })}
      </div>

      {/* ✅ Summary NEVER scrolls */}
      <div className="min-h-0">
        <SummaryCard
          items={summaryItems}
          total={grandTotal}
          onProceed={handleProceed}
          disabled={!allVendorsSelected()}
        />
      </div>
    </div>
  </div>
);
}