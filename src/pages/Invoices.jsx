import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { jsPDF } from "jspdf";
import useOrders from "../hooks/useOrders";
import vendors from "../data/vendors";
import products from "../data/products";
import Card from "../components/ui/Card";

const COMPANY_INFO = {
  name: "FlowVerse Procurement",
  addressLine1: "45 Enterprise Avenue",
  addressLine2: "Austin, TX 78701",
  email: "ap@flowverseprocurement.com",
};

const STATUS_CLASS = {
  Approved: "bg-green-100 text-green-700 border border-green-200",
  Pending: "bg-amber-100 text-amber-700 border border-amber-200",
  Paid: "bg-blue-100 text-blue-700 border border-blue-200",
  Rejected: "bg-red-100 text-red-700 border border-red-200",
};

function toInvoiceStatus(orderStatus) {
  if (orderStatus === "Completed") return "Paid";
  if (orderStatus === "Approved") return "Approved";
  if (orderStatus === "Rejected") return "Rejected";
  return "Pending";
}

function vendorProfile(vendor) {
  const safeName = (vendor?.vendorName || "vendor")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");

  return {
    addressLine1: `${vendor?.vendorId || "000"} Supplier Park`,
    addressLine2: "New York, NY 10012",
    email: `accounts@${safeName}.com`,
  };
}

function fmt(value) {
  return `$ ${Number(value || 0).toFixed(2)}`;
}

export default function Invoices() {
  const { orders } = useOrders();
  const [statusFilter, setStatusFilter] = useState("All");
  const [vendorFilter, setVendorFilter] = useState("All");
  const [invoiceQuery, setInvoiceQuery] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  const invoices = useMemo(() => {
    const list = [];

    orders.forEach((order) => {
      const groups = new Map();

      order.items.forEach((item) => {
        const key = item.vendorId;
        const product = products.find((p) => p.id === item.productId);
        const current = groups.get(key) || {
          vendorId: item.vendorId,
          items: [],
          totalAmount: 0,
        };

        current.items.push({
          ...item,
          productName: product?.name || `Product #${item.productId}`,
          unitPrice: item.quantity ? item.total / item.quantity : item.total,
        });
        current.totalAmount += item.total;
        groups.set(key, current);
      });

      groups.forEach((group) => {
        const vendor = vendors.find((v) => v.vendorId === group.vendorId);
        const invoiceDate = new Date(order.createdAt);
        const dueDate = new Date(order.createdAt);
        dueDate.setDate(dueDate.getDate() + 30);

        list.push({
          invoiceNumber: `INV-${order.id}-${group.vendorId}`,
          orderId: order.id,
          vendorId: group.vendorId,
          vendorName: vendor?.vendorName || `Vendor #${group.vendorId}`,
          invoiceDate: invoiceDate.toISOString(),
          dueDate: dueDate.toISOString(),
          totalAmount: group.totalAmount,
          status: toInvoiceStatus(order.status),
          items: group.items,
        });
      });
    });

    return list.sort(
      (a, b) => new Date(b.invoiceDate).getTime() - new Date(a.invoiceDate).getTime()
    );
  }, [orders]);

  const vendorOptions = useMemo(
    () => ["All", ...Array.from(new Set(invoices.map((i) => i.vendorName)))],
    [invoices]
  );

  const filteredInvoices = useMemo(() => {
    return invoices.filter((invoice) => {
      const date = new Date(invoice.invoiceDate);

      if (invoiceQuery && !invoice.invoiceNumber.includes(invoiceQuery)) {
        return false;
      }

      const statusOk = statusFilter === "All" || invoice.status === statusFilter;
      const vendorOk = vendorFilter === "All" || invoice.vendorName === vendorFilter;
      const startOk = !startDate || date >= new Date(startDate);
      const endOk = !endDate || date <= new Date(`${endDate}T23:59:59`);

      return statusOk && vendorOk && startOk && endOk;
    });
  }, [invoices, statusFilter, vendorFilter, startDate, endDate, invoiceQuery]);

  const selectedVendorInfo = useMemo(() => {
    if (!selectedInvoice) return null;
    return vendorProfile(selectedInvoice);
  }, [selectedInvoice]);

  const handleDownload = (invoice) => {
    const tax = Math.round(invoice.totalAmount * 0.08 * 100) / 100;
    const totalDue = invoice.totalAmount + tax;
    const vendor = vendorProfile({ vendorId: invoice.vendorId, vendorName: invoice.vendorName });
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const left = 32;
    const right = pageWidth - 32;
    let y = 36;

    // Header
    doc.setFillColor(245, 247, 250);
    doc.rect(left, y, right - left, 34, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(31, 41, 55);
    doc.text("Invoice Details", left + 14, y + 22);
    y += 50;

    // Invoice Summary Block
    doc.setDrawColor(220, 226, 235);
    doc.roundedRect(left, y, right - left, 88, 8, 8, "S");
    doc.setFillColor(249, 250, 251);
    doc.rect(left, y, right - left, 30, "F");
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text(`Invoice # ${invoice.invoiceNumber}`, left + 12, y + 20);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(`Status: ${invoice.status}`, right - 120, y + 20);

    doc.setFontSize(9);
    doc.setTextColor(107, 114, 128);
    doc.text("Invoice Date", left + 12, y + 48);
    doc.text("Due Date", left + 160, y + 48);
    doc.text("PO Number", left + 290, y + 48);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(31, 41, 55);
    doc.text(new Date(invoice.invoiceDate).toLocaleDateString(), left + 12, y + 64);
    doc.text(new Date(invoice.dueDate).toLocaleDateString(), left + 160, y + 64);
    doc.text(`PO-${invoice.orderId}`, left + 290, y + 64);
    y += 106;

    // Billed To / Vendor
    const colGap = 12;
    const colW = (right - left - colGap) / 2;
    doc.roundedRect(left, y, colW, 112, 6, 6, "S");
    doc.roundedRect(left + colW + colGap, y, colW, 112, 6, 6, "S");
    doc.setFillColor(249, 250, 251);
    doc.rect(left, y, colW, 24, "F");
    doc.rect(left + colW + colGap, y, colW, 24, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("Billed To", left + 10, y + 16);
    doc.text("Vendor", left + colW + colGap + 10, y + 16);

    doc.setFontSize(10);
    doc.text(COMPANY_INFO.name, left + 10, y + 40);
    doc.setFont("helvetica", "normal");
    doc.text(COMPANY_INFO.addressLine1, left + 10, y + 56);
    doc.text(COMPANY_INFO.addressLine2, left + 10, y + 70);
    doc.setTextColor(37, 99, 235);
    doc.text(COMPANY_INFO.email, left + 10, y + 88);

    doc.setTextColor(31, 41, 55);
    doc.setFont("helvetica", "bold");
    doc.text(invoice.vendorName, left + colW + colGap + 10, y + 40);
    doc.setFont("helvetica", "normal");
    doc.text(vendor.addressLine1, left + colW + colGap + 10, y + 56);
    doc.text(vendor.addressLine2, left + colW + colGap + 10, y + 70);
    doc.setTextColor(37, 99, 235);
    doc.text(vendor.email, left + colW + colGap + 10, y + 88);
    doc.setTextColor(31, 41, 55);
    y += 128;

    // Items Table
    doc.roundedRect(left, y, right - left, 220, 6, 6, "S");
    doc.setFillColor(249, 250, 251);
    doc.rect(left, y, right - left, 24, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("Invoice Items", left + 10, y + 16);
    y += 34;

    doc.setFillColor(249, 250, 251);
    doc.rect(left, y, right - left, 20, "F");
    doc.setFontSize(9);
    doc.text("Description", left + 10, y + 14);
    doc.text("Quantity", left + 260, y + 14);
    doc.text("Unit Price", left + 340, y + 14);
    doc.text("Total", left + 430, y + 14);
    y += 26;

    doc.setFont("helvetica", "normal");
    invoice.items.forEach((item) => {
      doc.setDrawColor(233, 237, 243);
      doc.line(left, y + 12, right, y + 12);
      doc.text(item.productName, left + 10, y + 8);
      doc.text(String(item.quantity), left + 270, y + 8);
      doc.text(fmt(item.unitPrice), left + 340, y + 8);
      doc.text(fmt(item.total), left + 430, y + 8);
      y += 24;
    });

    const totalsY = y + 10;
    const labelX = right - 230;
    const valueX = right - 16;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text("Subtotal:", labelX, totalsY);
    doc.text(fmt(invoice.totalAmount), valueX, totalsY, { align: "right" });
    doc.text("Tax (8%):", labelX, totalsY + 18);
    doc.text(fmt(tax), valueX, totalsY + 18, { align: "right" });
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("Total Amount Due:", labelX, totalsY + 42);
    doc.text(fmt(totalDue), valueX, totalsY + 42, { align: "right" });
    y = totalsY + 60;

    // Payment Information
    doc.roundedRect(left, y, right - left, 86, 6, 6, "S");
    doc.setFillColor(249, 250, 251);
    doc.rect(left, y, right - left, 24, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("Payment Information", left + 10, y + 16);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text("Payment Method:  Bank Transfer", left + 10, y + 42);
    doc.text("Account Number:  123456289", left + 10, y + 58);
    doc.text("Payment Terms:  Net 30 Days", left + 10, y + 74);

    doc.save(`${invoice.invoiceNumber}.pdf`);
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold text-gray-800 mb-6">
        Invoices
      </h1>

      <Card>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <input
            type="text"
            placeholder="Search Invoice #"
            className="border rounded-lg px-3 py-2 text-sm"
            value={invoiceQuery}
            onChange={(e) => setInvoiceQuery(e.target.value)}
          />
          <select
            className="border rounded-lg px-3 py-2 text-sm"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">Status: All</option>
            <option value="Approved">Approved</option>
            <option value="Pending">Pending</option>
            <option value="Rejected">Rejected</option>
            <option value="Paid">Paid</option>
          </select>

          <select
            className="border rounded-lg px-3 py-2 text-sm"
            value={vendorFilter}
            onChange={(e) => setVendorFilter(e.target.value)}
          >
            {vendorOptions.map((v) => (
              <option key={v} value={v}>
                Vendor: {v}
              </option>
            ))}
          </select>

          <input
            type="date"
            className="border rounded-lg px-3 py-2 text-sm"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            max={endDate || undefined}
          />

          <input
            type="date"
            className="border rounded-lg px-3 py-2 text-sm"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            min={startDate || undefined}
          />
        </div>
      </Card>

      <div className="h-4"></div> 

      <Card>
        <div className="overflow-x-auto">
          {/* vertical scrollbar for invoices table */}
          <div className="max-h-[60vh] overflow-y-auto">
            <table className="w-full text-sm text-gray-600">
              <thead className="bg-gray-50">
                <tr className="border-b">
                  <th className="text-left py-3 px-3">Invoice Number</th>
                  <th className="text-left py-3 px-3">Order ID</th>
                  <th className="text-left py-3 px-3">Vendor</th>
                  <th className="text-left py-3 px-3">Invoice Date</th>
                  <th className="text-left py-3 px-3">Total Amount</th>
                  <th className="text-left py-3 px-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredInvoices.map((invoice) => (
                  <tr key={invoice.invoiceNumber} className="border-b">
                    <td className="py-3 px-3">
                      <button
                        type="button"
                        className="font-semibold text-blue-700 hover:underline"
                        onClick={() => setSelectedInvoice(invoice)}
                      >
                        {invoice.invoiceNumber}
                      </button>
                    </td>
                    <td className="py-3 px-3">#{invoice.orderId}</td>
                    <td className="py-3 px-3">{invoice.vendorName}</td>
                    <td className="py-3 px-3">
                      {new Date(invoice.invoiceDate).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-3 font-medium text-gray-800">
                      $ {invoice.totalAmount.toLocaleString()}
                    </td>
                    <td className="py-3 px-3">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_CLASS[invoice.status] || "bg-gray-100 text-gray-600 border border-gray-200"}`}>
                        {invoice.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Card>

      {selectedInvoice &&
        createPortal(
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/35 backdrop-blur-md p-4"
          onClick={() => setSelectedInvoice(null)}
        >
          <div
            className="w-full max-w-5xl rounded-2xl border border-gray-200 bg-white p-0 shadow-2xl max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-200 bg-gray-50 px-6 py-4">
              <h2 className="text-2xl font-semibold text-gray-800">Invoice Details</h2>
              <button
                type="button"
                onClick={() => setSelectedInvoice(null)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-red-200 bg-red-50 text-red-600 hover:bg-red-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="rounded-xl border border-gray-200 overflow-hidden">
                <div className="flex items-center justify-between bg-gray-50 px-4 py-3 border-b">
                  <p className="text-lg font-semibold text-gray-800">
                    Invoice # {selectedInvoice.invoiceNumber}
                  </p>
                  <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_CLASS[selectedInvoice.status] || "bg-gray-100 text-gray-600 border border-gray-200"}`}>
                    {selectedInvoice.status}
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-4">
                  <div>
                    <p className="text-xs text-gray-500">Invoice Date</p>
                    <p className="text-sm font-semibold text-gray-700 mt-1">
                      {new Date(selectedInvoice.invoiceDate).toLocaleDateString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Due Date</p>
                    <p className="text-sm font-semibold text-gray-700 mt-1">
                      {new Date(selectedInvoice.dueDate).toLocaleDateString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">PO Number</p>
                    <p className="text-sm font-semibold text-gray-700 mt-1">
                      PO-{selectedInvoice.orderId}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border border-gray-200 overflow-hidden">
                  <div className="bg-gray-50 border-b px-4 py-2">
                    <h3 className="text-sm font-semibold text-gray-800">Billed To</h3>
                  </div>
                  <div className="p-4">
                    <p className="text-sm font-semibold text-gray-700">{COMPANY_INFO.name}</p>
                    <p className="text-sm text-gray-600 mt-1">{COMPANY_INFO.addressLine1}</p>
                    <p className="text-sm text-gray-600">{COMPANY_INFO.addressLine2}</p>
                    <p className="text-sm text-blue-600 mt-3">{COMPANY_INFO.email}</p>
                  </div>
                </div>
                <div className="rounded-xl border border-gray-200 overflow-hidden">
                  <div className="bg-gray-50 border-b px-4 py-2">
                    <h3 className="text-sm font-semibold text-gray-800">Vendor</h3>
                  </div>
                  <div className="p-4">
                    <p className="text-sm font-semibold text-gray-700">{selectedInvoice.vendorName}</p>
                    <p className="text-sm text-gray-600 mt-1">{selectedVendorInfo?.addressLine1}</p>
                    <p className="text-sm text-gray-600">{selectedVendorInfo?.addressLine2}</p>
                    <p className="text-sm text-blue-600 mt-3">{selectedVendorInfo?.email}</p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 overflow-hidden">
                <div className="px-4 py-3 border-b bg-gray-50">
                  <h3 className="text-sm font-semibold text-gray-800">Invoice Items</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-gray-700">
                    <thead>
                      <tr className="border-b bg-gray-50">
                        <th className="text-left px-4 py-2">Description</th>
                        <th className="text-left px-4 py-2">Quantity</th>
                        <th className="text-left px-4 py-2">Unit Price</th>
                        <th className="text-left px-4 py-2">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedInvoice.items.map((item, index) => (
                        <tr key={index} className="border-b">
                          <td className="px-4 py-2">{item.productName}</td>
                          <td className="px-4 py-2">{item.quantity}</td>
                          <td className="px-4 py-2">$ {item.unitPrice.toFixed(2)}</td>
                          <td className="px-4 py-2">$ {item.total.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="p-4 bg-gray-50 border-t">
                  {(() => {
                    const subtotal = selectedInvoice.totalAmount;
                    const tax = Math.round(subtotal * 0.08 * 100) / 100;
                    const total = subtotal + tax;
                    return (
                      <div className="ml-auto w-full max-w-xs space-y-1">
                        <div className="flex justify-between text-sm text-gray-600">
                          <span>Subtotal:</span>
                          <span>$ {subtotal.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-sm text-gray-600">
                          <span>Tax (8%):</span>
                          <span>$ {tax.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-lg font-semibold text-blue-700 pt-1">
                          <span>Total Amount Due:</span>
                          <span>$ {total.toFixed(2)}</span>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 overflow-hidden">
                <div className="bg-gray-50 border-b px-4 py-2">
                  <h3 className="text-sm font-semibold text-gray-800">Payment Information</h3>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                  <div className="flex justify-between md:block">
                    <span className="text-gray-500">Payment Method</span>
                    <p className="font-semibold text-gray-700 mt-1">Bank Transfer</p>
                  </div>
                  <div className="flex justify-between md:block">
                    <span className="text-gray-500">Account Number</span>
                    <p className="font-semibold text-gray-700 mt-1">123456289</p>
                  </div>
                  <div className="flex justify-between md:block">
                    <span className="text-gray-500">Payment Terms</span>
                    <p className="font-semibold text-gray-700 mt-1">Net 30 Days</p>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => handleDownload(selectedInvoice)}
                  className="px-4 py-2 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition"
                >
                  Download Invoice
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedInvoice(null)}
                  className="px-4 py-2 text-sm font-semibold rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 transition"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
        , document.body)}
    </div>
  );
}
