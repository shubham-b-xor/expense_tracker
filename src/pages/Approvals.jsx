import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { AlertTriangle } from "lucide-react";
import products from "../data/products";
import vendors from "../data/vendors";

import useOrders from "../hooks/useOrders";
import useAuth from "../hooks/useAuth";

import Card from "../components/ui/Card";

export default function Approvals() {
  const navigate = useNavigate();
  const { isApprover } = useAuth();
  const { orders, updateStatus } = useOrders();
  const [commentsByOrder, setCommentsByOrder] = useState({});
  const [rejectConfirmOrderId, setRejectConfirmOrderId] = useState(null);

  if (!isApprover) {
    return (
      <Card>
        <p className="text-sm text-gray-500">
          Approvals page is available only for Approver.
        </p>
      </Card>
    );
  }

  const pendingOrders = orders
    .filter((order) => order.status === "Pending")
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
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

  const handleCommentChange = (orderId, value) => {
    setCommentsByOrder((prev) => ({
      ...prev,
      [orderId]: value,
    }));
  };

  const handleApprove = (orderId) => {
    const comment = commentsByOrder[orderId]?.trim();
    if (!comment) return;
    updateStatus(orderId, "Approved", comment);
    toast.success("Order is approved");
    navigate("/orders");
  };

  const handleReject = (orderId) => {
    setRejectConfirmOrderId(orderId);
  };

  const handleConfirmReject = () => {
    if (!rejectConfirmOrderId) return;
    const comment = commentsByOrder[rejectConfirmOrderId]?.trim();
    if (!comment) return;
    updateStatus(rejectConfirmOrderId, "Rejected", comment);
    setRejectConfirmOrderId(null);
    toast.error("Order is rejected");
    navigate("/orders");
  };

  const handleCancelReject = () => {
    setRejectConfirmOrderId(null);
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold text-gray-800 mb-6">
        Pending Approvals
      </h1>

      <div className="max-h-[72vh] overflow-y-auto pr-2 space-y-6">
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

          const hasComment = Boolean(
            commentsByOrder[order.id]?.trim()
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
                      <th className="text-right py-2">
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
                        <td className="text-right">$ {item.total}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-between w-full mb-4">
                <span className="font-semibold text-gray-800">
                  Grand Total
                </span>
                <span className="font-semibold text-gray-800 text-right">
                  $ {grandTotal}
                </span>
              </div>

              <div className="mb-4">
                <label
                  htmlFor={`comment-${order.id}`}
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Approver Comment
                </label>
                <textarea
                  id={`comment-${order.id}`}
                  value={commentsByOrder[order.id] || ""}
                  onChange={(e) =>
                    handleCommentChange(order.id, e.target.value)
                  }
                  rows={3}
                  placeholder="Mention why you are approving or rejecting this order..."
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>

              <div className="flex gap-4">
                <button
                  onClick={() => handleReject(order.id)}
                  disabled={!hasComment}
                  className="px-4 py-2 text-sm font-medium rounded-lg
                            bg-red-50 text-red-600 border border-red-200
                            hover:bg-red-100 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Reject
                </button>

                <button
                  onClick={() => handleApprove(order.id)}
                  disabled={!hasComment}
                  className="px-4 py-2 text-sm font-medium rounded-lg
                            bg-green-50 text-green-600 border border-green-200
                            hover:bg-green-100 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Approve
                </button>
              </div>
            </Card>
          );
        })}
      </div>

      {rejectConfirmOrderId && (
        <div className="confirm-overlay">
          <div className="confirm-modal">
            <div className="confirm-icon">
              <AlertTriangle size={20} />
            </div>

            <h3 className="confirm-title">
              Reject this order?
            </h3>
            <p className="confirm-subtitle">
              Are you sure you want to reject this order?
            </p>

            <div className="confirm-actions">
              <button
                type="button"
                onClick={handleCancelReject}
                className="confirm-btn confirm-btn-cancel"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReject}
                className="confirm-btn confirm-btn-danger"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
