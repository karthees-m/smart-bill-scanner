import { useMemo, useState } from "react";
import ExportModal from "./ExportModal";
import "./Ledger.css";

const CATEGORIES = [
  "All",
  "Groceries",
  "Food",
  "Fuel",
  "Utilities",
  "Medical",
  "Shopping",
  "Travel",
  "Other",
];

const EDIT_CATEGORIES = CATEGORIES.filter((c) => c !== "All");
const PAYMENT_MODES = ["UPI", "Cash", "Card"];

function getBillImageSrc(bill) {
  if (!bill) return "";
  return (
    bill.image ||
    bill.receiptImage ||
    bill.photoUrl ||
    bill.capturedImage ||
    bill.imageUrl ||
    ""
  );
}

export default function Ledger({
  bills = [],
  highlightedBillId = "",
  onUpdateBill,
  onDeleteBill,
  onOpenExport,
  isGuest = false,
  isGuestDemo = false,
  onRequireAuth,
  onRequireSignIn,
}) {
  const guestMode = Boolean(isGuest || isGuestDemo);
  const triggerAuth = onRequireAuth || onRequireSignIn;

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [activeBill, setActiveBill] = useState(null);
  const [zoomLevel, setZoomLevel] = useState(100);
  const [fullScreenImage, setFullScreenImage] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);

  const [editForm, setEditForm] = useState({
    vendor: "",
    category: "Other",
    paymentMode: "UPI",
    billDate: "",
    gstAmount: "0",
    totalAmount: "0",
    note: "",
  });

  const filteredBills = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bills.filter((bill) => {
      const cat = bill.category || "Other";
      if (selectedCategory !== "All" && cat !== selectedCategory) {
        return false;
      }
      if (!q) return true;

      const haystack = [
        bill.billId,
        bill.vendor,
        bill.vendorName,
        cat,
        bill.paymentMode,
        bill.billDate,
        bill.date,
        bill.note,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [bills, searchQuery, selectedCategory]);

  const handleExportClick = () => {
    if (guestMode) {
      triggerAuth?.();
      return;
    }
    onOpenExport?.(filteredBills);
    setShowExportModal(true);
  };

  const openBillModal = (bill) => {
    setActiveBill(bill);
    setZoomLevel(100);
    setFullScreenImage(false);
    setIsEditing(false);
    setConfirmDelete(false);
    setEditForm({
      vendor: bill.vendor || bill.vendorName || "",
      category: bill.category || "Other",
      paymentMode: bill.paymentMode || "UPI",
      billDate: bill.billDate || bill.date || "",
      gstAmount: String(bill.gstAmount ?? 0),
      totalAmount: String(bill.totalAmount ?? bill.total ?? 0),
      note: bill.note || "",
    });
  };

  const closeBillModal = () => {
    setActiveBill(null);
    setIsEditing(false);
    setConfirmDelete(false);
    setFullScreenImage(false);
    setZoomLevel(100);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!activeBill || editSaving) return;
    if (guestMode) {
      triggerAuth?.();
      return;
    }

    const totalVal = Number(editForm.totalAmount) || 0;
    const gstVal = Number(editForm.gstAmount) || 0;
    const subtotalVal = Math.max(0, totalVal - gstVal);
    const cleanVendor = editForm.vendor.trim() || "Untitled Bill";

    const updatedPayload = {
      vendor: cleanVendor,
      vendorName: cleanVendor,
      category: editForm.category,
      paymentMode: editForm.paymentMode,
      billDate: editForm.billDate,
      date: editForm.billDate,
      gstAmount: gstVal,
      totalAmount: totalVal,
      total: totalVal,
      subtotal: subtotalVal,
      note: editForm.note.trim(),
    };

    setEditSaving(true);
    try {
      const targetId = activeBill.docId || activeBill.id || activeBill.billId;
      await onUpdateBill?.(targetId, updatedPayload);
      setActiveBill((prev) => (prev ? { ...prev, ...updatedPayload } : null));
      setIsEditing(false);
    } finally {
      setEditSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!activeBill || deleting) return;
    if (guestMode) {
      triggerAuth?.();
      return;
    }

    setDeleting(true);
    try {
      const targetId = activeBill.docId || activeBill.id || activeBill.billId;
      await onDeleteBill?.(targetId);
      closeBillModal();
    } finally {
      setDeleting(false);
    }
  };

  const activeImageSrc = getBillImageSrc(activeBill);

  return (
    <section className="ledger-panel" aria-label="Expense Ledger">
      <div className="ledger-head">
        <div>
          <h2 className="ledger-title">Expense Ledger</h2>
          <p className="ledger-sub">
            Click any bill to view full receipt image, verify GST, edit, or
            export records.
          </p>
        </div>

        <div className="ledger-export-btns">
          <button
            type="button"
            className="btn-teal"
            onClick={handleExportClick}
          >
            Export ({filteredBills.length})
          </button>
        </div>
      </div>

      <div className="ledger-toolbar">
        <input
          type="search"
          className="ledger-search-input"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by Bill ID, vendor, category, date, or note..."
        />

        <select
          className="ledger-cat-select"
          aria-label="Filter by category"
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
        >
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {filteredBills.length === 0 ? (
        <div className="ledger-empty">
          No bills match your current filter or search.
        </div>
      ) : (
        <div className="ledger-rows">
          {filteredBills.map((bill, index) => {
            const thumbSrc = getBillImageSrc(bill);
            const isHighlighted =
              highlightedBillId && bill.billId === highlightedBillId;
            const vendorText =
              bill.vendor || bill.vendorName || "General Store";
            const dateText = bill.billDate || bill.date || "";
            const amountVal = Number(bill.totalAmount ?? bill.total ?? 0);

            return (
              <div
                key={bill.docId || bill.id || bill.billId || index}
                role="button"
                tabIndex={0}
                className={`ledger-row ${isHighlighted ? "is-highlighted" : ""}`}
                onClick={() => openBillModal(bill)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openBillModal(bill);
                  }
                }}
              >
                <div className="ledger-row-left">
                  <span className="ledger-seq-badge">#{index + 1}</span>
                  {thumbSrc && (
                    <img
                      src={thumbSrc}
                      alt={vendorText}
                      className="ledger-row-thumb"
                    />
                  )}
                  <div className="ledger-row-text">
                    <div className="ledger-id">
                      {bill.billId || "BILL-RECORD"}
                    </div>
                    <div className="ledger-meta">
                      {vendorText}
                      {bill.category ? ` • ${bill.category}` : ""}
                      {bill.paymentMode ? ` • ${bill.paymentMode}` : ""}
                      {dateText ? ` • ${dateText}` : ""}
                    </div>
                  </div>
                </div>

                <div className="ledger-row-right">
                  <span className="ledger-amount-pill">
                    ₹{amountVal.toFixed(2)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ExportModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        bills={filteredBills}
      />

      {activeBill && (
        <div
          className="ledger-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={closeBillModal}
        >
          <div
            className="ledger-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ledger-modal-top">
              <div className="ledger-row-text">
                <span className="ledger-modal-kicker">RECEIPT RECORD</span>
                <div className="ledger-modal-id">
                  {activeBill.billId || "BILL-RECORD"}
                </div>
                <div className="ledger-modal-vendor">
                  {activeBill.vendor ||
                    activeBill.vendorName ||
                    "General Store"}
                </div>
              </div>

              <button
                type="button"
                className="btn-light sm"
                onClick={closeBillModal}
              >
                Close
              </button>
            </div>

            {activeImageSrc ? (
              <div className="ledger-preview-wrapper">
                <div className="ledger-preview-toolbar">
                  <span>Receipt Image</span>
                  <div className="zoom-controls-group">
                    <button
                      type="button"
                      className="preview-zoom-btn"
                      disabled={zoomLevel <= 75}
                      onClick={() => setZoomLevel((z) => Math.max(75, z - 25))}
                    >
                      -
                    </button>
                    <span className="zoom-percent-readout">{zoomLevel}%</span>
                    <button
                      type="button"
                      className="preview-zoom-btn"
                      disabled={zoomLevel >= 250}
                      onClick={() => setZoomLevel((z) => Math.min(250, z + 25))}
                    >
                      +
                    </button>
                    <button
                      type="button"
                      className="preview-zoom-btn"
                      onClick={() => setFullScreenImage(true)}
                    >
                      Full View
                    </button>
                  </div>
                </div>

                <div className="ledger-preview-box">
                  <img
                    src={activeImageSrc}
                    alt={
                      activeBill.vendor ||
                      activeBill.vendorName ||
                      "Bill receipt"
                    }
                    className="ledger-preview-img"
                    style={{ width: `${zoomLevel}%` }}
                    onClick={() => setFullScreenImage(true)}
                  />
                </div>
              </div>
            ) : (
              <div className="ledger-no-image-note">
                No receipt image attached to this record.
              </div>
            )}

            <div className="receipt-total-banner">
              <div>
                <span className="receipt-total-label">TOTAL AMOUNT</span>
                <div className="receipt-total-value">
                  ₹
                  {Number(
                    activeBill.totalAmount ?? activeBill.total ?? 0,
                  ).toFixed(2)}
                </div>
              </div>
              <span className="receipt-category-badge">
                {activeBill.category || "Other"}
              </span>
            </div>

            {!isEditing ? (
              <dl className="ledger-detail-grid">
                <div>
                  <dt>VENDOR</dt>
                  <dd>
                    {activeBill.vendor ||
                      activeBill.vendorName ||
                      "General Store"}
                  </dd>
                </div>
                <div>
                  <dt>CATEGORY</dt>
                  <dd>{activeBill.category || "Other"}</dd>
                </div>
                <div>
                  <dt>DATE</dt>
                  <dd>{activeBill.billDate || activeBill.date || "-"}</dd>
                </div>
                <div>
                  <dt>CAPTURE TIME</dt>
                  <dd>
                    {activeBill.timeLabel || activeBill.captureTime || "-"}
                  </dd>
                </div>
                <div>
                  <dt>PAYMENT MODE</dt>
                  <dd>{activeBill.paymentMode || "UPI"}</dd>
                </div>
                <div>
                  <dt>GST AMOUNT</dt>
                  <dd>₹{Number(activeBill.gstAmount ?? 0).toFixed(2)}</dd>
                </div>
                <div>
                  <dt>SUBTOTAL (EST.)</dt>
                  <dd>
                    ₹
                    {Number(
                      activeBill.subtotal ??
                        Math.max(
                          0,
                          Number(
                            activeBill.totalAmount ?? activeBill.total ?? 0,
                          ) - Number(activeBill.gstAmount ?? 0),
                        ),
                    ).toFixed(2)}
                  </dd>
                </div>
                <div>
                  <dt>SOURCE</dt>
                  <dd>{activeBill.source || "camera"}</dd>
                </div>
                {activeBill.note && (
                  <div className="edit-full-col">
                    <dt>NOTE</dt>
                    <dd>{activeBill.note}</dd>
                  </div>
                )}
              </dl>
            ) : (
              <form className="edit-bill-form" onSubmit={handleSaveEdit}>
                <div className="edit-bill-grid">
                  <label className="edit-field edit-full-col">
                    <span>Vendor / Shop</span>
                    <input
                      type="text"
                      value={editForm.vendor}
                      onChange={(e) =>
                        setEditForm((p) => ({ ...p, vendor: e.target.value }))
                      }
                    />
                  </label>

                  <label className="edit-field">
                    <span>Category</span>
                    <select
                      value={editForm.category}
                      onChange={(e) =>
                        setEditForm((p) => ({ ...p, category: e.target.value }))
                      }
                    >
                      {EDIT_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="edit-field">
                    <span>Payment Mode</span>
                    <select
                      value={editForm.paymentMode}
                      onChange={(e) =>
                        setEditForm((p) => ({
                          ...p,
                          paymentMode: e.target.value,
                        }))
                      }
                    >
                      {PAYMENT_MODES.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="edit-field">
                    <span>Bill Date</span>
                    <input
                      type="date"
                      value={editForm.billDate}
                      onChange={(e) =>
                        setEditForm((p) => ({ ...p, billDate: e.target.value }))
                      }
                    />
                  </label>

                  <label className="edit-field">
                    <span>GST Amount (₹)</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={editForm.gstAmount}
                      onChange={(e) =>
                        setEditForm((p) => ({
                          ...p,
                          gstAmount: e.target.value,
                        }))
                      }
                    />
                  </label>

                  <label className="edit-field edit-full-col">
                    <span>Total Amount (₹)</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={editForm.totalAmount}
                      onChange={(e) =>
                        setEditForm((p) => ({
                          ...p,
                          totalAmount: e.target.value,
                        }))
                      }
                    />
                  </label>

                  <label className="edit-field edit-full-col">
                    <span>Note</span>
                    <input
                      type="text"
                      value={editForm.note}
                      onChange={(e) =>
                        setEditForm((p) => ({ ...p, note: e.target.value }))
                      }
                    />
                  </label>
                </div>

                <div className="edit-form-actions">
                  <button
                    type="button"
                    className="btn-light"
                    onClick={() => setIsEditing(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-teal"
                    disabled={editSaving}
                  >
                    {editSaving ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </form>
            )}

            <div className="ledger-modal-actions">
              {!confirmDelete ? (
                <div className="modal-bottom-buttons">
                  {!isEditing && (
                    <button
                      type="button"
                      className="btn-light"
                      onClick={() => setIsEditing(true)}
                    >
                      Edit Bill
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-danger-outline"
                    onClick={() => setConfirmDelete(true)}
                  >
                    Delete
                  </button>
                </div>
              ) : (
                <div className="confirm-delete-row">
                  <span className="confirm-delete-text">
                    Delete this receipt permanently?
                  </span>
                  <button
                    type="button"
                    className="btn-light"
                    onClick={() => setConfirmDelete(false)}
                  >
                    Keep
                  </button>
                  <button
                    type="button"
                    className="btn-danger-solid"
                    disabled={deleting}
                    onClick={handleConfirmDelete}
                  >
                    {deleting ? "Deleting..." : "Confirm Delete"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeBill && activeImageSrc && fullScreenImage && (
        <div
          className="receipt-fullscreen-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setFullScreenImage(false)}
        >
          <div
            className="receipt-fullscreen-bar"
            onClick={(e) => e.stopPropagation()}
          >
            <span>{activeBill.billId || "Receipt Image"}</span>
            <button
              type="button"
              className="btn-light sm"
              onClick={() => setFullScreenImage(false)}
            >
              Close Full View
            </button>
          </div>
          <div
            className="receipt-fullscreen-body"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={activeImageSrc}
              alt={activeBill.vendor || "Full receipt"}
              className="receipt-fullscreen-img"
            />
          </div>
        </div>
      )}
    </section>
  );
}
