import { useMemo, useState } from "react";

import products from "../data/products";
import vendors from "../data/vendors";

import useOrders from "../hooks/useOrders";
import useAuth from "../hooks/useAuth";

import Card from "../components/ui/Card";
import StatusBadge from "../components/StatusBadge";

export default function OrdersSummary() {
  const { orders } = useOrders();
  const { role, isVendor } = useAuth();

  const [selectedVendorId, setSelectedVendorId] = useState(null);

  // Vendor role filtering
  const filteredOrders = useMemo(() => {
    if (!isVendor) return orders;

    if (!selectedVendorId) return [];

    return orders.filter((order) =>
      order.items.some(
        (item) => item.vendorId === Number(selectedVendorId)
      )
    );
  }, [orders, isVendor, selectedVendorId]);

  // Calculate total per order
  const enrichedOrders = filteredOrders.map((order) => {
    const total = order.items.reduce(
      (sum, item) => sum + item.total,
      0
    );

    return {
      ...order,
      total,
    };
  });

  return (
    <div>
      <h1 className="text-2xl font-semibold text-gray-800 mb-6">
        Orders Summary
      </h1>

      {/* Vendor Selector (Only for Vendor Role) */}
      {isVendor && (
        <div className="mb-6">
          <select
            value={selectedVendorId || ""}
            onChange={(e) =>
              setSelectedVendorId(e.target.value)
            }
            className="border rounded-lg px-4 py-2 text-sm"
          >
            <option value="">Select Your Vendor</option>
            {vendors
              .filter(
                (v, index, self) =>
                  index ===
                  self.findIndex(
                    (t) => t.vendorName === v.vendorName
                  )
              )
              .map((vendor) => (
                <option
                  key={vendor.vendorId}
                  value={vendor.vendorId}
                >
                  {vendor.vendorName}
                </option>
              ))}
          </select>
        </div>
      )}

      {enrichedOrders.length === 0 ? (
        <Card>
          <p className="text-sm text-gray-500">
            No orders available.
          </p>
        </Card>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-gray-600">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3">Order ID</th>
                  <th className="text-left py-3">Created</th>
                  <th className="text-left py-3">Status</th>
                  <th className="text-left py-3">
                    Total Amount
                  </th>
                  <th className="text-left py-3">Expected Delivery</th>
                  <th className="text-left py-3">Destination</th>
                </tr>
              </thead>
              <tbody>
                {enrichedOrders.map((order) => (
                  <tr key={order.id} className="border-b">
                    <td className="py-3">
                      #{order.id}
                    </td>
                    <td>
                      {new Date(
                        order.createdAt
                      ).toLocaleDateString()}
                    </td>
                    <td>
                      <StatusBadge
                        status={order.status}
                      />
                    </td>
                    <td className="font-medium text-gray-800">
                      $ {order.total}
                    </td>
                    <td>
                      {new Date(order.expectedDeliveryDate).toLocaleDateString()}
                    </td>

                    <td>{order.destination}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}