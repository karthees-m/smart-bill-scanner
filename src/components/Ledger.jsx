import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { CATEGORIES } from "../utils/receiptExtractor";
import "./Ledger.css";

const ExportModal = lazy(() => import("./ExportModal"));

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.25;
const PAYMENT_MODES = ["UPI", "Cash", "Card"];

export default function Ledger({
  bills = [],
  onDeleteBill,
  onUpdateBill,
  onJumpToScanner,
  highlightedBillId = "",
  onClearHighlight,
  isGuestDemo = false,
  onRequireSignIn,
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [selectedBill, setSelectedBill] = useState(null);
  const [exportModalOpen, setExportModalOpen] = useState(false);

  const [zoomLevel, setZoomLevel] = useState(1);
  const [isEditing, setIsEditing] = useState(false);
  const [editVendor, setEditVendor] = useState("");
  const [editCategory, setEditCategory] = useState("Other");
  const [editPaymentMode, setEditPaymentMode] = useState("UPI");
  const [editNote, setEditNote] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editGst, setEditGst] = useState("0");
  const [editTotal, setEditTotal] = useState("0");
  const [savingEdit, setSavingEdit] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletingId, setDeletingId] = useState("");

  useEffect(() => {
    if (!highlightedBillId) return;
    setSearchQuery("");
    setCategoryFilter("All");
    const timer = setTimeout(() => {
      onClearHighlight?.();
    }, 3500);
    return () => clearTimeout(timer);
  }, [highlightedBillId, onClearHighlight]);

  const openBillModal = (bill) => {
    setSelectedBill(bill);
    setZoomLevel(1);
    setIsEditing(false);
    setConfirmDelete(false);
    setEditVendor(bill.vendorName || "General Store");
    setEditCategory(bill.category || "Other");
    setEditPaymentMode(bill.paymentMode || "UPI");
    setEditNote(bill.note || "");
    setEditDate(bill.billDate || "");
    setEditGst(String(Number(bill.gstAmount || 0)));
    setEditTotal(String(Number(bill.totalAmount || 0)));
  };

  const closeBillModal = () => {
    setSelectedBill(null);
    setZoomLevel(1);
    setIsEditing(false);
    setConfirmDelete(false);
  };

  const handleZoomOut = () => {
    setZoomLevel((z) => Math.max(MIN_ZOOM, Number((z - ZOOM_STEP).toFixed(2))));
  };

  const handleZoomIn = () => {
    setZoomLevel((z) => Math.min(MAX_ZOOM, Number((z + ZOOM_STEP).toFixed(2))));
  };

  const handleResetZoom = () => {
    setZoomLevel(1);
  };

  const filteredBills = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bills.filter((bill) => {
      const matchesCat =
        categoryFilter === "All" ||
        (bill.category || "Other") === categoryFilter;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        String(bill.billId || "")
          .toLowerCase()
          .includes(q) ||
        String(bill.vendorName || "")
          .toLowerCase()
          .includes(q) ||
        String(bill.paymentMode || "")
          .toLowerCase()
          .includes(q) ||
        String(bill.note || "")
          .toLowerCase()
          .includes(q) ||
        String(bill.fileName || "")
          .toLowerCase()
          .includes(q) ||
        String(bill.billDate || "")
          .toLowerCase()
          .includes(q)
      );
    });
  }, [bills, searchQuery, categoryFilter]);

  const handleOpenExport = () => {
    if (isGuestDemo) {
      onRequireSignIn?.();
      return;
    }
    setExportModalOpen(true);
  };

  const handleStartModify = () => {
    if (isGuestDemo) {
      closeBillModal();
      onRequireSignIn?.();
      return;
    }
    setIsEditing(true);
    setConfirmDelete(false);
  };

  const handleStartDelete = () => {
    if (isGuestDemo) {
      closeBillModal();
      onRequireSignIn?.();
      return;
    }
    setConfirmDelete(true);
    setIsEditing(false);
  };

  const handleSaveModify = async (e) => {
    e.preventDefault();
    if (isGuestDemo) {
      closeBillModal();
      onRequireSignIn?.();
      return;
    }
    if (!selectedBill?.billId || !onUpdateBill || savingEdit) return;

    const updatedPayload = {
      vendorName: editVendor.trim() || "General Store",
      category: editCategory || "Other",
      paymentMode: editPaymentMode || "UPI",
      note: editNote.trim(),
      billDate: editDate || selectedBill.billDate,
      gstAmount: Math.max(0, Number(editGst || 0)),
      totalAmount: Math.max(0, Number(editTotal || 0)),
    };

    setSavingEdit(true);
    try {
      await onUpdateBill(selectedBill.billId, updatedPayload);
      setSelectedBill((prev) => (prev ? { ...prev, ...updatedPayload } : null));
      setIsEditing(false);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDelete = async (bill) => {
    if (isGuestDemo) {
      closeBillModal();
      onRequireSignIn?.();
      return;
    }
    if (!bill?.billId || !onDeleteBill || deletingId) return;
    setDeletingId(bill.billId);
    try {
      await onDeleteBill(bill.billId);
      closeBillModal();
    } finally {
      setDeletingId("");
    }
  };

  const modalTotal = Number(selectedBill?.totalAmount || 0);
  const modalGst = Number(selectedBill?.gstAmount || 0);
  const modalSubtotal = Math.max(0, modalTotal - modalGst);

  return (
    <section className="ledger-panel">
      <div className="ledger-head">
        <div>
          <h2 className="ledger-title">Ledger</h2>
          <p className="ledger-sub">
            Ordered by capture timestamp with sequential daily IDs.
          </p>
        </div>

        <div className="ledger-export-btns">
          <button
            type="button"
            className="btn-teal sm"
            onClick={handleOpenExport}
            disabled={filteredBills.length === 0}
          >
            Export (PDF / CSV / Excel)
          </button>
        </div>
      </div>

      <div className="ledger-toolbar">
        <input
          type="search"
          className="ledger-search-input"
          placeholder="Search BILL ID, vendor, mode, note, or date..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          aria-label="Search bills"
        />

        <select
          className="ledger-cat-select"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by category"
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {filteredBills.length === 0 ? (
        <div className="ledger-empty">
          {bills.length === 0 ? (
            <>
              No bills recorded yet. Open <strong>Scanner</strong> to capture or
              upload a bill.
              <div style={{ marginTop: "12px" }}>
                <button
                  type="button"
                  className="btn-teal sm"
                  onClick={onJumpToScanner}
                >
                  Open Scanner
                </button>
              </div>
            </>
          ) : (
            <span>No bills match your search or category filter.</span>
          )}
        </div>
      ) : (
        <div className="ledger-rows">
          {filteredBills.map((bill) => {
            const isHighlighted =
              highlightedBillId && bill.billId === highlightedBillId;
            return (
              <div
                key={bill.docId || bill.billId}
                className={`ledger-row ${isHighlighted ? "is-highlighted" : ""}`}
                onClick={() => openBillModal(bill)}
              >
                <div className="ledger-row-left">
                  {bill.previewDataUrl ? (
                    <img
                      src={bill.previewDataUrl}
                      alt={bill.billId}
                      className="ledger-row-thumb"
                    />
                  ) : (
                    <span className="ledger-seq-badge">
                      #{String(bill.seqNumber || 1).padStart(2, "0")}
                    </span>
                  )}
                  <div>
                    <div className="ledger-id">
                      {bill.billId} • {bill.vendorName || "General Store"}
                    </div>
                    <div className="ledger-meta">
                      {bill.billDate} • {bill.timeLabel} •{" "}
                      {bill.category || "Other"} • {bill.paymentMode || "UPI"}
                    </div>
                  </div>
                </div>

                <div className="ledger-row-right">
                  <span className="ledger-amount-pill">
                    ₹{Number(bill.totalAmount || 0).toFixed(2)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedBill && (
        <div
          className="ledger-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Receipt Record"
          onClick={closeBillModal}
        >
          <div
            className="ledger-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ledger-modal-top">
              <div>
                <span className="ledger-modal-kicker">RECEIPT RECORD</span>
                <h3 className="ledger-modal-id">{selectedBill.billId}</h3>
                <p className="ledger-modal-vendor">
                  {selectedBill.vendorName || "General Store"}
                </p>
              </div>
              <button
                type="button"
                className="btn-light sm"
                onClick={closeBillModal}
              >
                Close
              </button>
            </div>

            <div className="receipt-total-banner">
              <div>
                <span className="receipt-total-label">Total Amount</span>
                <div className="receipt-total-value">
                  ₹{modalTotal.toFixed(2)}
                </div>
              </div>
              <span className="receipt-category-badge">
                {selectedBill.category || "Other"}
              </span>
            </div>

            {selectedBill.previewDataUrl && (
              <div className="ledger-preview-wrapper">
                <div className="ledger-preview-toolbar">
                  <span>Receipt Image</span>
                  <div className="zoom-controls-group">
                    <button
                      type="button"
                      className="preview-zoom-btn"
                      onClick={handleZoomOut}
                      disabled={zoomLevel <= MIN_ZOOM}
                      aria-label="Zoom out"
                    >
                      −
                    </button>
                    <span className="zoom-percent-readout">
                      {Math.round(zoomLevel * 100)}%
                    </span>
                    <button
                      type="button"
                      className="preview-zoom-btn"
                      onClick={handleZoomIn}
                      disabled={zoomLevel >= MAX_ZOOM}
                      aria-label="Zoom in"
                    >
                      +
                    </button>
                    {zoomLevel !== 1 && (
                      <button
                        type="button"
                        className="preview-zoom-btn"
                        onClick={handleResetZoom}
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>

                <div className="ledger-preview-box">
                  <img
                    src={selectedBill.previewDataUrl}
                    alt={`Receipt ${selectedBill.billId}`}
                    className="ledger-preview-img"
                    style={{
                      width: `${zoomLevel * 100}%`,
                      maxWidth: "none",
                    }}
                  />
                </div>
              </div>
            )}

            {!isEditing ? (
              <dl className="ledger-detail-grid">
                <div>
                  <dt>Vendor</dt>
                  <dd>{selectedBill.vendorName || "General Store"}</dd>
                </div>
                <div>
                  <dt>Category</dt>
                  <dd>{selectedBill.category || "Other"}</dd>
                </div>
                <div>
                  <dt>Date</dt>
                  <dd>{selectedBill.billDate}</dd>
                </div>
                <div>
                  <dt>Capture Time</dt>
                  <dd>{selectedBill.timeLabel}</dd>
                </div>
                <div>
                  <dt>Payment Mode</dt>
                  <dd>{selectedBill.paymentMode || "UPI"}</dd>
                </div>
                <div>
                  <dt>GST Amount</dt>
                  <dd>₹{modalGst.toFixed(2)}</dd>
                </div>
                <div>
                  <dt>Subtotal (Est.)</dt>
                  <dd>₹{modalSubtotal.toFixed(2)}</dd>
                </div>
                <div>
                  <dt>Source</dt>
                  <dd>{selectedBill.source || "camera"}</dd>
                </div>
                {selectedBill.note && (
                  <div className="edit-full-col">
                    <dt>Note</dt>
                    <dd>{selectedBill.note}</dd>
                  </div>
                )}
              </dl>
            ) : (
              <form className="edit-bill-form" onSubmit={handleSaveModify}>
                <div className="edit-bill-grid">
                  <label className="edit-field">
                    <span>Vendor</span>
                    <input
                      type="text"
                      value={editVendor}
                      onChange={(e) => setEditVendor(e.target.value)}
                      required
                    />
                  </label>

                  <label className="edit-field">
                    <span>Category</span>
                    <select
                      value={editCategory}
                      onChange={(e) => setEditCategory(e.target.value)}
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="edit-field">
                    <span>Payment Mode</span>
                    <select
                      value={editPaymentMode}
                      onChange={(e) => setEditPaymentMode(e.target.value)}
                    >
                      {PAYMENT_MODES.map((mode) => (
                        <option key={mode} value={mode}>
                          {mode}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="edit-field">
                    <span>Date</span>
                    <input
                      type="date"
                      value={editDate}
                      onChange={(e) => setEditDate(e.target.value)}
                      required
                    />
                  </label>

                  <label className="edit-field">
                    <span>GST Amount (₹)</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={editGst}
                      onChange={(e) => setEditGst(e.target.value)}
                    />
                  </label>

                  <label className="edit-field">
                    <span>Total Amount (₹)</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={editTotal}
                      onChange={(e) => setEditTotal(e.target.value)}
                      required
                    />
                  </label>

                  <label className="edit-field edit-full-col">
                    <span>Note</span>
                    <input
                      type="text"
                      placeholder="e.g. Client lunch, Highway fuel"
                      value={editNote}
                      onChange={(e) => setEditNote(e.target.value)}
                    />
                  </label>
                </div>

                <div className="edit-form-actions">
                  <button
                    type="button"
                    className="btn-light sm"
                    onClick={() => setIsEditing(false)}
                    disabled={savingEdit}
                  >
                    Cancel Edit
                  </button>
                  <button
                    type="submit"
                    className="btn-teal sm"
                    disabled={savingEdit}
                  >
                    {savingEdit ? "Updating..." : "Save Changes"}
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
                      className="btn-light sm"
                      onClick={handleStartModify}
                      disabled={deletingId === selectedBill.billId}
                    >
                      Modify
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-danger-outline"
                    onClick={handleStartDelete}
                    disabled={deletingId === selectedBill.billId}
                  >
                    Delete Bill
                  </button>
                </div>
              ) : (
                <div className="confirm-delete-row">
                  <span className="confirm-delete-text">
                    Delete {selectedBill.billId}?
                  </span>
                  <button
                    type="button"
                    className="btn-light sm"
                    onClick={() => setConfirmDelete(false)}
                    disabled={deletingId === selectedBill.billId}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn-danger-solid"
                    onClick={() => handleConfirmDelete(selectedBill)}
                    disabled={deletingId === selectedBill.billId}
                  >
                    {deletingId === selectedBill.billId
                      ? "Deleting..."
                      : "Confirm Delete"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {exportModalOpen && (
        <Suspense fallback={null}>
          <ExportModal
            isOpen={exportModalOpen}
            onClose={() => setExportModalOpen(false)}
            bills={filteredBills}
          />
        </Suspense>
      )}
    </section>
  );
}
