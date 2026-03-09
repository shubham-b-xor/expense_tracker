import axios from "axios";
import staticQa from "../data/static_qa.json";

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
  return res.data;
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
  void history;
  const normalize = (text) => text.trim().toLowerCase().replace(/\s+/g, " ");
  const userText = normalize(message || "");

  const exactMatch = staticQa.find(
    (item) => normalize(item.question || "") === userText
  );
  if (exactMatch?.answer) {
    return { reply: exactMatch.answer, actions: [] };
  }

  const relaxedMatch = staticQa.find((item) => {
    const question = normalize(item.question || "");
    return question && (userText.includes(question) || question.includes(userText));
  });
  if (relaxedMatch?.answer) {
    return { reply: relaxedMatch.answer, actions: [] };
  }

  return {
    reply:
      "I can answer only predefined FAQ questions right now. Please ask one of the questions configured in static_qa.json.",
    actions: [],
  };
}

export default api;
