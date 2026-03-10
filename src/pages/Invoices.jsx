import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { jsPDF } from "jspdf";
import { toast } from "react-toastify";
import Card from "../components/ui/Card";
import LoadingOverlay from "../components/ui/LoadingOverlay";
import { fetchInvoices, fetchVendors } from "../services/api";
import useAuth from "../hooks/useAuth";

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
  const { isVendor } = useAuth();
  const [invoices, setInvoices] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("All");
  const [vendorFilter, setVendorFilter] = useState(isVendor ? "" : "All");
  const [invoiceQuery, setInvoiceQuery] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  useEffect(() => {
    setVendorFilter(isVendor ? "" : "All");
    setInvoices([]);
    setSelectedInvoice(null);
  }, [isVendor]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const vendorData = await fetchVendors();
        if (!active) return;
        setVendors(vendorData || []);
      } catch {
        if (active) setVendors([]);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const params = {};
        if (isVendor) {
          if (!vendorFilter) {
            if (active) setInvoices([]);
            return;
          }
          params.vendor = vendorFilter;
        } else if (vendorFilter && vendorFilter !== "All") {
          params.vendor = vendorFilter;
        }
        const data = await fetchInvoices(params);
        if (active) setInvoices(data || []);
      } catch {
        toast.error("Failed to load invoices");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [isVendor, vendorFilter]);

  const vendorOptions = useMemo(
    () => {
      const names = Array.from(new Set(vendors.map((v) => v.vendorName)));
      return isVendor ? names : ["All", ...names];
    },
    [vendors, isVendor]
  );

  useEffect(() => {
    if (!isVendor) return;
    if (vendorFilter) return;
    if (vendorOptions.length > 0) {
      setVendorFilter(vendorOptions[0]);
    }
  }, [isVendor, vendorFilter, vendorOptions]);

  const filteredInvoices = useMemo(() => {
    return invoices.filter((invoice) => {
      const date = new Date(invoice.invoiceDate);

      if (invoiceQuery && !invoice.invoiceNumber.includes(invoiceQuery)) return false;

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

  // compute invoice totals for popup display
  const invoiceTotals = useMemo(() => {
    if (!selectedInvoice) return { subtotal: 0, tax: 0, total: 0 };
    const subtotal = selectedInvoice.totalAmount || 0;
    const tax = Math.round(subtotal * 0.08 * 100) / 100;
    const total = subtotal + tax;
    return { subtotal, tax, total };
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

    doc.setFillColor(245, 247, 250);
    doc.rect(left, y, right - left, 34, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(31, 41, 55);
    doc.text("Invoice Details", left + 14, y + 22);
    y += 50;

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

    // calculate box height based on number of items + room for totals
    const itemRowHeight = 24;
    const totalsSectionHeight = 70;
    const titleHeight = 34;
    const headerHeight = 26;
    const boxHeight = titleHeight + headerHeight + invoice.items.length * itemRowHeight + totalsSectionHeight;

    doc.roundedRect(left, y, right - left, boxHeight, 6, 6, "S");
    doc.setFillColor(249, 250, 251);
    doc.rect(left, y, right - left, 24, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("Invoice Items", left + 10, y + 16);
    y += titleHeight;

    doc.setFillColor(249, 250, 251);
    doc.rect(left, y, right - left, 20, "F");
    doc.setFontSize(9);
    doc.text("Description", left + 10, y + 14);
    doc.text("Quantity", left + 260, y + 14);
    doc.text("Unit Price", left + 340, y + 14);
    doc.text("Total", left + 430, y + 14);
    y += headerHeight;

    doc.setFont("helvetica", "normal");
    invoice.items.forEach((item) => {
      doc.setDrawColor(233, 237, 243);
      doc.line(left, y + 12, right, y + 12);
      doc.text(item.productName, left + 10, y + 8);
      doc.text(String(item.quantity), left + 270, y + 8);
      doc.text(fmt(item.unitPrice), left + 340, y + 8);
      doc.text(fmt(item.total), left + 430, y + 8);
      y += itemRowHeight;
    });

    // add grey background for totals area under the unit/total columns
    // start exactly where item rows end, give a little top/bottom padding
    const totalsTop = y;
    const totalsHeightDraw = totalsSectionHeight; // already includes padding
    const bgLeft = left + 320 - 10; // start a bit left of unitX
    const bgWidth = (left + 470 + 10) - bgLeft; // extend past totX for padding
    doc.setFillColor(249, 250, 251);
    doc.rect(bgLeft, totalsTop, bgWidth, totalsHeightDraw, "F");

    // position for the first totals line, with top padding
    const totalsY = y + 18;
    // use fixed columns but move labels a bit left to avoid crowding
    const qtyX = left + 270;
    const unitX = left + 340; // align labels under Unit Price header
    const totX = left + 470; // push values further right

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text("Subtotal:", unitX, totalsY);
    doc.text(fmt(invoice.totalAmount), totX, totalsY, { align: "right" });
    doc.text("Tax (8%):", unitX, totalsY + 18);
    doc.text(fmt(tax), totX, totalsY + 18, { align: "right" });
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("Total Amount: ", unitX, totalsY + 42);
    doc.text(fmt(totalDue), totX, totalsY + 42, { align: "right" });
    y = totalsY + 60;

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
      {loading && <LoadingOverlay text="Loading invoices..." />}
      <h1 className="text-2xl font-semibold text-gray-800 mb-6">Invoices</h1>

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
            {isVendor ? (
              vendorOptions.map((v) => (
                <option key={v} value={v}>
                  Vendor: {v}
                </option>
              ))
            ) : (
              vendorOptions.map((v) => (
                <option key={v} value={v}>
                  Vendor: {v}
                </option>
              ))
            )}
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
                    <td className="py-3 px-3">{new Date(invoice.invoiceDate).toLocaleDateString()}</td>
                    <td className="py-3 px-3 font-medium text-gray-800">$ {invoice.totalAmount.toLocaleString()}</td>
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
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/35 backdrop-blur-md p-2"
            onClick={() => setSelectedInvoice(null)}
          >
            <div
              className="w-full max-w-5xl rounded-2xl border border-gray-200 bg-white p-0 shadow-2xl max-h-[95vh] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-200 bg-gray-50 px-5 py-3">
                <h2 className="text-xl font-semibold text-gray-800">Invoice Details</h2>
                <button
                  type="button"
                  onClick={() => setSelectedInvoice(null)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-red-200 bg-red-50 text-red-600 hover:bg-red-100"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-4 space-y-3 overflow-y-auto max-h-[calc(95vh-64px)]">
                <div className="rounded-xl border border-gray-200 overflow-hidden">
                  <div className="flex items-center justify-between bg-gray-50 px-3 py-2 border-b">
                    <p className="text-base font-semibold text-gray-800">Invoice # {selectedInvoice.invoiceNumber}</p>
                    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_CLASS[selectedInvoice.status] || "bg-gray-100 text-gray-600 border border-gray-200"}`}>
                      {selectedInvoice.status}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2 p-3">
                    <div>
                      <p className="text-xs text-gray-500">Invoice Date</p>
                      <p className="text-sm font-semibold text-gray-700 mt-1">{new Date(selectedInvoice.invoiceDate).toLocaleDateString()}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Due Date</p>
                      <p className="text-sm font-semibold text-gray-700 mt-1">{new Date(selectedInvoice.dueDate).toLocaleDateString()}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">PO Number</p>
                      <p className="text-sm font-semibold text-gray-700 mt-1">PO-{selectedInvoice.orderId}</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="rounded-xl border border-gray-200 overflow-hidden">
                    <div className="bg-gray-50 border-b px-3 py-2">
                      <h3 className="text-sm font-semibold text-gray-800">Billed To</h3>
                    </div>
                    <div className="p-3">
                      <p className="text-sm font-semibold text-gray-700">{COMPANY_INFO.name}</p>
                      <p className="text-sm text-gray-600 mt-1">{COMPANY_INFO.addressLine1}</p>
                      <p className="text-sm text-gray-600">{COMPANY_INFO.addressLine2}</p>
                      <p className="text-sm text-blue-600 mt-2">{COMPANY_INFO.email}</p>
                    </div>
                  </div>
                  <div className="rounded-xl border border-gray-200 overflow-hidden">
                    <div className="bg-gray-50 border-b px-3 py-2">
                      <h3 className="text-sm font-semibold text-gray-800">Vendor</h3>
                    </div>
                    <div className="p-3">
                      <p className="text-sm font-semibold text-gray-700">{selectedInvoice.vendorName}</p>
                      <p className="text-sm text-gray-600 mt-1">{selectedVendorInfo?.addressLine1}</p>
                      <p className="text-sm text-gray-600">{selectedVendorInfo?.addressLine2}</p>
                      <p className="text-sm text-blue-600 mt-2">{selectedVendorInfo?.email}</p>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-gray-200 overflow-hidden">
                  <div className="px-3 py-2 border-b bg-gray-50">
                    <h3 className="text-sm font-semibold text-gray-800">Invoice Items</h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-gray-700 table-fixed">
                      <thead>
                        <tr className="border-b bg-gray-50">
                          <th className="text-left px-3 py-1.5 w-1/5">Description</th>
                          <th className="text-right px-3 py-1.5 w-1/5">Quantity</th>
                          <th className="text-right px-3 py-1.5 w-1/5">Unit Price</th>
                          <th className="text-right px-3 py-1.5 w-1/5">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedInvoice.items.map((item, index) => (
                          <tr key={index} className="border-b">
                            <td className="px-3 py-1.5 w-2/5">{item.productName}</td>
                            <td className="px-3 py-1.5 text-right w-1/5">{item.quantity}</td>
                            <td className="px-3 py-1.5 text-right w-1/5">$ {item.unitPrice.toFixed(2)}</td>
                            <td className="px-3 py-1.5 text-right w-1/5">$ {item.total.toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr>
                          <td className="px-3 py-1.5"></td>
                          <td className="px-3 py-1.5"></td>
                          <td className="px-3 py-1.5 text-right w-1/5">Subtotal:</td>
                          <td className="px-3 py-1.5 text-right w-1/5">$ {invoiceTotals.subtotal.toFixed(2)}</td>
                        </tr>
                        <tr>
                          <td className="px-3 py-1.5"></td>
                          <td className="px-3 py-1.5"></td>
                          <td className="px-3 py-1.5 text-right w-1/5">Tax (8%):</td>
                          <td className="px-3 py-1.5 text-right w-1/5">$ {invoiceTotals.tax.toFixed(2)}</td>
                        </tr>
                        <tr className="border-t">
                          <td className="px-3 py-1.5"></td>
                          <td className="px-3 py-1.5"></td>
                          <td className="px-3 py-1.5 text-right font-semibold text-blue-700 w-1/5">Total Amount:</td>
                          <td className="px-3 py-1.5 text-right font-semibold text-blue-700 w-1/5">$ {invoiceTotals.total.toFixed(2)}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>

                <div className="rounded-xl border border-gray-200 overflow-hidden">
                  <div className="bg-gray-50 border-b px-3 py-2">
                    <h3 className="text-sm font-semibold text-gray-800">Payment Information</h3>
                  </div>
                  <div className="p-3 grid grid-cols-1 md:grid-cols-3 gap-2 text-sm">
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

                <div className="flex gap-3 justify-end pt-1">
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
          </div>,
          document.body
        )}
    </div>
  );
}
