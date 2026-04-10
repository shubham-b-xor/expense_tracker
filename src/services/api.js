import axios from "axios";
import { getChatbotAnswer } from "./openrouter";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api",
  timeout: 15000,
});

const unwrap = (response) => response?.data?.data ?? response?.data;

export async function fetchProducts(params = {}) {
  const res = await api.get("/products", { params });
  return unwrap(res);
}

export async function fetchVendors(params = {}) {
  const res = await api.get("/vendors", { params });
  return unwrap(res);
}

export async function fetchOrders(params = {}) {
  const res = await api.get("/orders", { params });
  return unwrap(res);
}

export async function fetchGrns() {
  const res = await api.get("/grns");
  return unwrap(res);
}

export async function fetchShipments(params = {}) {
  const res = await api.get("/shipments", { params });
  return unwrap(res);
}

export async function fetchShipment(shipmentId) {
  const res = await api.get(`/shipments/${shipmentId}`);
  return unwrap(res);
}

export async function updateShipmentStatus(shipmentId, payload) {
  const res = await api.patch(`/shipments/${shipmentId}`, payload);
  return unwrap(res);
}

export async function createOrder(payload) {
  const res = await api.post("/orders", payload);
  return res.data;
}

export async function fetchPendingApprovals() {
  const res = await api.get("/approvals/pending");
  return unwrap(res);
}

export async function updateApproval(orderId, payload) {
  const res = await api.patch(`/approvals/${orderId}`, payload);
  return unwrap(res);
}

export async function fetchInvoices(params = {}) {
  const res = await api.get("/invoices", { params });
  return unwrap(res);
}

export async function fetchDashboardMetrics() {
  const res = await api.get("/dashboard/metrics");
  return res.data;
}

export async function sendChatMessage(message, history = []) {
  const [products, vendors] = await Promise.all([fetchProducts(), fetchVendors()]);
  const reply = await getChatbotAnswer({
    message,
    history,
    products: products || [],
    vendors: vendors || [],
  });

  return {
    reply: reply || "I couldn't generate a response. Please try again.",
    actions: [],
  };
}

export async function saveGrnReceipt(grnId, items) {
  const res = await api.post(`/grns/${grnId}/receipt`, { grnId, items });
  return unwrap(res);
}

export default api;
