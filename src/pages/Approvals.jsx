import products from "../data/products";
import vendors from "../data/vendors";

import useOrders from "../hooks/useOrders";
import useAuth from "../hooks/useAuth";

import Card from "../components/ui/Card";
import Button from "../components/ui/Button";

export default function Approvals() {
  const { isApprover } = useAuth();
  const { orders, updateStatus } = useOrders();

  if (!isApprover) {
    return (
      <Card>
        <p className="text-sm text-gray-500">
          Approvals page is available only for Approver.
        </p>
      </Card>
    );
  }

  const pendingOrders = orders.filter(
    (order) => order.status === "Pending"
  );

  if (pendingOrders.length === 0) {
    return (
      <Card>
        <p className="text-sm text-gray-500">
          No pending approvals at the moment.
        </p>
      </Card>
    );
  }

  const handleApprove = (orderId) => {
    updateStatus(orderId, "Approved");
  };

  const handleReject = (orderId) => {
    updateStatus(orderId, "Rejected");
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold text-gray-800 mb-6">
        Pending Approvals
      </h1>

      <div className="space-y-6">
        {pendingOrders.map((order) => {
          const enrichedItems = order.items.map((item) => {
            const product = products.find(
              (p) => p.id === item.productId
            );

            const vendor = vendors.find(
              (v) => v.vendorId === item.vendorId
            );

            return {
              ...item,
              productName: product?.name,
              vendorName: vendor?.vendorName,
            };
          });

          const grandTotal = enrichedItems.reduce(
            (sum, item) => sum + item.total,
            0
          );

          return (
            <Card key={order.id}>
              <div className="mb-4">
                <h3 className="text-lg font-semibold text-gray-800">
                  Order #{order.id}
                </h3>
                <p className="text-sm text-gray-500">
                  Created:{" "}
                  {new Date(order.createdAt).toLocaleDateString()}
                </p>
              </div>

              <div className="overflow-x-auto mb-4">
                <table className="w-full text-sm text-gray-600">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2">Product</th>
                      <th className="text-left py-2">Vendor</th>
                      <th className="text-left py-2">Qty</th>
                      <th className="text-left py-2">
                        Unit Total
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {enrichedItems.map((item, index) => (
                      <tr
                        key={index}
                        className="border-b"
                      >
                        <td className="py-2">
                          {item.productName}
                        </td>
                        <td>{item.vendorName}</td>
                        <td>{item.quantity}</td>
                        <td>₹ {item.total}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between mb-4">
                <span className="font-semibold text-gray-800">
                  Grand Total
                </span>
                <span className="font-semibold text-gray-800">
                  ₹ {grandTotal}
                </span>
              </div>

            <div className="flex gap-4">
              <button
                onClick={() => handleReject(order.id)}
                className="px-4 py-2 text-sm font-medium rounded-lg 
                          bg-red-50 text-red-600 border border-red-200
                          hover:bg-red-100 transition"
              >
                Reject
              </button>

              <button
                onClick={() => handleApprove(order.id)}
                className="px-4 py-2 text-sm font-medium rounded-lg 
                          bg-green-50 text-green-600 border border-green-200
                          hover:bg-green-100 transition"
              >
                Approve
              </button>
            </div>
              
            </Card>
          );
        })}
      </div>
    </div>
  );
}