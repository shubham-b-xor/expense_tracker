import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import {
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  Flame,
} from "lucide-react";
import useAuth from "../hooks/useAuth";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import LoadingOverlay from "../components/ui/LoadingOverlay";
import { fetchOrders, fetchProducts, fetchVendors, updateApproval } from "../services/api";
import ordersData from "../data/orders";
import productsData from "../data/products";
import vendorsData from "../data/vendors";

function getRequester(order) {
  // For demo, use destination as requester (replace with real field if available)
  return order.destination || "-";
}

function getDescription(order, products) {
  // Compose description from product names
  const names = order.items
    .map((item) => products.find((p) => p.id === item.productId)?.name)
    .filter(Boolean)
    .join(", ");
  return names || "-";
}

function isUrgent(order) {
  // For demo: urgent if amount > 500 or has >1 item or destination is India
  const total = order.items.reduce((sum, i) => sum + i.total, 0);
  return total > 500 || order.items.length > 1 || order.destination === "India";
}

export default function Approvals() {
  const { isApprover } = useAuth();
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOrder, setModalOrder] = useState(null);
  const [comment, setComment] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [showAllUrgent, setShowAllUrgent] = useState(false);

  useEffect(() => {
    if (!isApprover) return;
    
    const loadData = async () => {
      try {
        setLoading(true);
        const [ordersRes, productsRes, vendorsRes] = await Promise.all([
          fetchOrders(),
          fetchProducts(),
          fetchVendors(),
        ]);
        setOrders(ordersRes || ordersData);
        setProducts(productsRes || productsData);
        setVendors(vendorsRes || vendorsData);
      } catch (error) {
        console.error("Failed to load data:", error);
        // Fallback to static data on API error
        setOrders(ordersData);
        setProducts(productsData);
        setVendors(vendorsData);
        toast.error("Failed to load data. Using cached data.");
      } finally {
        setLoading(false);
      }
    };
    
    loadData();
  }, [isApprover]);

  // Categorize orders
  const pendingOrders = useMemo(
    () => orders.filter((o) => o.status === "Pending"),
    [orders],
  );
  const approvedOrders = useMemo(
    () => orders.filter((o) => o.status === "Completed"),
    [orders],
  );
  const rejectedOrders = useMemo(
    () => orders.filter((o) => o.status === "Rejected"),
    [orders],
  );
  const urgentOrders = useMemo(
    () => pendingOrders.filter((o) => isUrgent(o)),
    [pendingOrders],
  );

  // Modal open handler
  const openModal = (order) => {
    setModalOrder(order);
    setComment("");
  };
  const closeModal = () => {
    setModalOrder(null);
    setComment("");
  };

  // Approve/Reject handlers
  const handleApprove = async () => {
    if (!modalOrder) return;
    if (!comment.trim()) {
      toast.error("Please add a comment before approving.");
      return;
    }
    setActionLoading(true);
    try {
      // Call API to update approval status
      await updateApproval(modalOrder.id, {
        status: "Approved",
        comment: comment,
      });
      
      // Refresh orders from backend to get latest state
      const updatedOrders = await fetchOrders();
      setOrders(updatedOrders || ordersData);
      
      setActionLoading(false);
      closeModal();
      toast.success("Order approved successfully.");
    } catch (error) {
      console.error("Failed to approve order:", error);
      setActionLoading(false);
      toast.error("Failed to approve order. Please try again.");
    }
  };

  const handleReject = async () => {
    if (!modalOrder) return;
    if (!comment.trim()) {
      toast.error("Please add a comment before rejecting.");
      return;
    }
    setActionLoading(true);
    try {
      // Call API to update approval status
      await updateApproval(modalOrder.id, {
        status: "Rejected",
        comment: comment,
      });
      
      // Refresh orders from backend to get latest state
      const updatedOrders = await fetchOrders();
      setOrders(updatedOrders || ordersData);
      
      setActionLoading(false);
      closeModal();
      toast.success("Order rejected successfully.");
    } catch (error) {
      console.error("Failed to reject order:", error);
      setActionLoading(false);
      toast.error("Failed to reject order. Please try again.");
    }
  };

  if (!isApprover) {
    return (
      <Card>
        <p className="text-sm text-gray-500">
          Approvals page is available only for Approver.
        </p>
      </Card>
    );
  }

  // Summary cards data
  const summaryCards = [
    {
      label: "Pending Approvals",
      value: pendingOrders.length,
      icon: <Clock size={22} className="text-yellow-500" />,
      // color: "bg-yellow-50 border-yellow-200 text-yellow-700",
      color: "border-yellow-200 text-yellow-700",
    },
    {
      label: "Approved Requests",
      value: approvedOrders.length,
      icon: <CheckCircle2 size={22} className="text-green-600" />,
      color: "border-green-200 text-green-700",
    },
    {
      label: "Rejected Requests",
      value: rejectedOrders.length,
      icon: <XCircle size={22} className="text-red-500" />,
      // color: "bg-red-50 border-red-200 text-red-700",
      color: "border-red-200 text-red-700",
    },
    {
      label: "Urgent Requests",
      value: urgentOrders.length,
      icon: <Flame size={22} className="text-orange-500" />,
      // color: "bg-orange-50 border-orange-200 text-orange-700",
      color: "border-orange-200 text-orange-700",
    },
  ];

  // Table columns: requestid, requester, description, amount, date
  const pendingRows = pendingOrders.map((order) => {
    const amount = order.items.reduce((sum, i) => sum + i.total, 0);
    return {
      id: order.id,
      requester: getRequester(order),
      description: getDescription(order, products),
      amount,
      date: order.createdAt,
      order,
    };
  });

  // Urgent requests (top 4)
  const urgentRows = urgentOrders
    .map((order) => {
      const amount = order.items.reduce((sum, i) => sum + i.total, 0);
      return {
        id: order.id,
        requester: getRequester(order),
        description: getDescription(order, products),
        amount,
        date: order.createdAt,
        order,
      };
    })
    .sort((a, b) => b.amount - a.amount)
    .slice(0, showAllUrgent ? urgentOrders.length : 4);

  return (
    <>
      {modalOrder && (
        <>
          <div
            className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm"
            style={{ pointerEvents: "auto" }}
            onClick={closeModal}
          />
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div
              className="bg-white rounded-xl max-w-3xl w-full p-8 relative"
              style={{
                boxShadow:
                  "0 16px 96px 48px rgba(16,30,54,0.22), 0 3px 24px 8px rgba(16,30,54,0.13)",
                pointerEvents: "auto",
              }}
            >
              <button
                className="absolute top-3 right-3 text-gray-400 hover:text-gray-700"
                onClick={closeModal}
                aria-label="Close"
              >
                <span className="text-xl">×</span>
              </button>
              <div className="mb-4">
                <h3 className="text-lg font-bold text-gray-800 mb-1">
                  Request #{modalOrder.id}
                </h3>
                <div className="flex flex-wrap gap-2 mb-2">
                  <Badge variant="blue">
                    Requester: {getRequester(modalOrder)}
                  </Badge>
                  <Badge variant="yellow">
                    Date: {new Date(modalOrder.createdAt).toLocaleDateString()}
                  </Badge>
                  {isUrgent(modalOrder) && <Badge variant="red">Urgent</Badge>}
                </div>
                <div className="text-sm text-gray-600 mb-2">
                  {getDescription(modalOrder, products)}
                </div>
                <div className="mb-2">
                  <span className="font-semibold text-gray-800">Amount: </span>
                  <span className="text-gray-700">
                    ${modalOrder.items.reduce((sum, i) => sum + i.total, 0)}
                  </span>
                </div>
                <div className="mb-2">
                  <span className="font-semibold text-gray-800">Items:</span>
                  <div className="overflow-x-auto mt-2">
                    <table className="w-full text-sm text-gray-700 table-fixed">
                      <thead>
                        <tr className="border-b bg-gray-50">
                          <th className="text-left px-3 py-1.5 w-2/5">Product</th>
                          <th className="text-left px-3 py-1.5 w-1/5">Supplier</th>
                          <th className="text-right px-3 py-1.5 w-1/5">Quantity</th>
                          <th className="text-right px-3 py-1.5 w-1/5">Unit Price</th>
                          <th className="text-right px-3 py-1.5 w-1/5">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {modalOrder.items.map((item, idx) => {
                          const product = products.find((p) => p.id === item.productId);
                          const vendor = vendors.find((v) => v.vendorId === item.vendorId);
                          return (
                            <tr key={idx} className="border-b">
                              <td className="px-3 py-1.5 w-2/5">{product?.name || '-'}</td>
                              <td className="px-3 py-1.5 w-1/5">{vendor?.vendorName || '-'}</td>
                              <td className="px-3 py-1.5 text-right w-1/5">{item.quantity}</td>
                              <td className="px-3 py-1.5 text-right w-1/5">$ {item.unitPrice?.toFixed ? item.unitPrice.toFixed(2) : item.unitPrice ?? (item.total / item.quantity || '-')}</td>
                              <td className="px-3 py-1.5 text-right w-1/5">$ {item.total?.toFixed ? item.total.toFixed(2) : item.total}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Approver Comment
                </label>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows={3}
                  placeholder="Mention why you are approving or rejecting this order..."
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-200"
                  disabled={actionLoading}
                />
              </div>
              <div className="flex gap-4 justify-end">
                <Button
                  variant="secondary"
                  onClick={handleReject}
                  disabled={actionLoading || !comment.trim()}
                >
                  Reject
                </Button>
                <Button
                  variant="primary"
                  onClick={handleApprove}
                  disabled={actionLoading || !comment.trim()}
                >
                  Approve
                </Button>
              </div>
              {actionLoading && (
                <div className="absolute inset-0 flex items-center justify-center bg-white/60 rounded-xl">
                  <LoadingOverlay />
                </div>
              )}
            </div>
          </div>
        </>
      )}
      <div className="space-y-8">
        {loading && <LoadingOverlay text="Loading approvals..." />}

        {/* Summary cards row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {summaryCards.map((card) => (
            <Card key={card.label}>
              <div className={`flex items-center gap-3 ${card.color}`}>
                <div className="shrink-0">{card.icon}</div>
                <div>
                  <div className="text-lg font-bold">{card.value}</div>
                  <div className="text-xs font-medium text-gray-600">
                    {card.label}
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {/* Pending approvals list */}
        <Card>
          <h2 className="text-xl font-semibold text-gray-800 mb-4">
            Pending Approvals
          </h2>
          {pendingRows.length === 0 ? (
            <p className="text-sm text-gray-500">
              No pending approvals at the moment.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-gray-700">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 pr-2">Request ID</th>
                    {/* <th className="text-left py-2 pr-2">Requester</th> */}
                    <th className="text-left py-2 pr-2">Description</th>
                    <th className="text-left py-2 pr-2">Amount</th>
                    <th className="text-left py-2 pr-2">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingRows.map((row) => (
                    <tr
                      key={row.id}
                      className="border-b hover:bg-blue-50 cursor-pointer transition"
                      onClick={() => openModal(row.order)}
                    >
                      <td className="py-2 pr-2 font-semibold">#{row.id}</td>
                      {/* <td className="py-2 pr-2">{row.requester}</td> */}
                      <td className="py-2 pr-2">{row.description}</td>
                      <td className="py-2 pr-2">$ {row.amount}</td>
                      <td className="py-2 pr-2">
                        {new Date(row.date).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Urgent requests section */}
        <Card>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-xl font-semibold text-gray-800">
              Urgent Requests
            </h2>
            {urgentOrders.length > 4 && !showAllUrgent && (
              <button
                className="text-xs text-blue-600 hover:underline font-medium"
                onClick={() => setShowAllUrgent(true)}
              >
                View All
              </button>
            )}
          </div>
          {urgentRows.length === 0 ? (
            <p className="text-sm text-gray-500">
              No urgent requests at the moment.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-gray-700">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 pr-2">Request ID</th>
                    {/* <th className="text-left py-2 pr-2">Requester</th> */}
                    <th className="text-left py-2 pr-2">Description</th>
                    <th className="text-left py-2 pr-2">Amount</th>
                    <th className="text-left py-2 pr-2">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {urgentRows.map((row) => (
                    <tr
                      key={row.id}
                      className="border-b hover:bg-orange-50 cursor-pointer transition"
                      onClick={() => openModal(row.order)}
                    >
                      <td className="py-2 pr-2 font-semibold">#{row.id}</td>
                      {/* <td className="py-2 pr-2">{row.requester}</td> */}
                      <td className="py-2 pr-2">{row.description}</td>
                      <td className="py-2 pr-2">$ {row.amount}</td>
                      <td className="py-2 pr-2">
                        {new Date(row.date).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {showAllUrgent && urgentOrders.length > 4 && (
            <div className="flex justify-end mt-2">
              <button
                className="text-xs text-blue-600 hover:underline font-medium"
                onClick={() => setShowAllUrgent(false)}
              >
                Show Top 4
              </button>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
