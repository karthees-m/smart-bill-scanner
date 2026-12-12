import { useMemo, useState } from "react";
import {
  EXPORT_COLUMNS,
  exportBillsCustom,
  filterBillsByDateRange,
} from "../utils/exportBills";
import "./ExportModal.css";

const FORMAT_OPTIONS = [
  { id: "pdf", title: "PDF (.PDF)", desc: "Styled statement + KPI summary" },
  {
    id: "xlsx",
    title: "Excel (.XLSX)",
    desc: "Formatted spreadsheet workbook",
  },
  { id: "csv", title: "CSV (.CSV)", desc: "Plain comma-separated values" },
];

function getIsoDaysAgo(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

function getMonthStartIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
}

export default function ExportModal({ isOpen = true, onClose, bills = [] }) {
  const todayIso = new Date().toISOString().slice(0, 10);

  const [format, setFormat] = useState("pdf");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [fileName, setFileName] = useState(`billscan-statement-${todayIso}`);
  const [reportTitle, setReportTitle] = useState(
    "BillScan Expense & GST Statement",
  );
  const [selectedKeys, setSelectedKeys] = useState(() =>
    EXPORT_COLUMNS.filter((c) => c.defaultOn).map((c) => c.key),
  );
  const [includeSummary, setIncludeSummary] = useState(true);

  const matchedBills = useMemo(
    () => filterBillsByDateRange(bills, { fromDate, toDate }),
    [bills, fromDate, toDate],
  );

  if (isOpen === false) return null;

  const applyPreset = (preset) => {
    if (preset === "all") {
      setFromDate("");
      setToDate("");
    } else if (preset === "today") {
      setFromDate(todayIso);
      setToDate(todayIso);
    } else if (preset === "7d") {
      setFromDate(getIsoDaysAgo(6));
      setToDate(todayIso);
    } else if (preset === "month") {
      setFromDate(getMonthStartIso());
      setToDate(todayIso);
    }
  };

  const toggleColumn = (key) => {
    setSelectedKeys((prev) =>
      prev.includes(key)
        ? prev.length > 1
          ? prev.filter((k) => k !== key)
          : prev
        : [...prev, key],
    );
  };

  const handleSelectAll = () => {
    setSelectedKeys(EXPORT_COLUMNS.map((c) => c.key));
  };

  const handleDownload = (e) => {
    e.preventDefault();
    if (matchedBills.length === 0) return;
    exportBillsCustom({
      bills: matchedBills,
      format,
      fileName,
      selectedKeys,
      includeSummary,
      reportTitle,
      fromDate,
      toDate,
    });
    onClose?.();
  };

  const totalAmount = matchedBills.reduce(
    (acc, b) => acc + Number(b.totalAmount ?? b.total ?? 0),
    0,
  );

  return (
    <div
      className="export-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Customize Export"
      onClick={onClose}
    >
      <form
        className="export-modal-card"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleDownload}
      >
        <div className="export-modal-top">
          <div>
            <span className="export-modal-kicker">CUSTOM EXPORT</span>
            <h3 className="export-modal-title">
              Export {matchedBills.length} Bill
              {matchedBills.length === 1 ? "" : "s"}
            </h3>
            <p className="export-modal-sub">
              Selected total: ₹{totalAmount.toFixed(2)} • Customize format, date
              range &amp; columns
            </p>
          </div>
          <button type="button" className="btn-light sm" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="export-section">
          <span className="export-label">1. Select File Format</span>
          <div className="export-format-grid">
            {FORMAT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`export-format-card ${format === opt.id ? "is-active" : ""}`}
                onClick={() => setFormat(opt.id)}
              >
                <strong>{opt.title}</strong>
                <span>{opt.desc}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="export-section">
          <div className="export-col-head">
            <span className="export-label">2. Date Range</span>
            <div className="export-presets-row">
              <button
                type="button"
                className="export-preset-chip"
                onClick={() => applyPreset("all")}
              >
                All
              </button>
              <button
                type="button"
                className="export-preset-chip"
                onClick={() => applyPreset("today")}
              >
                Today
              </button>
              <button
                type="button"
                className="export-preset-chip"
                onClick={() => applyPreset("7d")}
              >
                7 Days
              </button>
              <button
                type="button"
                className="export-preset-chip"
                onClick={() => applyPreset("month")}
              >
                This Month
              </button>
            </div>
          </div>

          <div className="export-date-grid">
            <label className="export-input-group">
              <span>From Date</span>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </label>

            <label className="export-input-group">
              <span>To Date</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </label>
          </div>
        </div>

        <div className="export-fields-row">
          <label className="export-input-group">
            <span>3. File Name</span>
            <input
              type="text"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              placeholder="billscan-statement"
              required
            />
          </label>

          {format === "pdf" && (
            <label className="export-input-group">
              <span>PDF Report Heading</span>
              <input
                type="text"
                value={reportTitle}
                onChange={(e) => setReportTitle(e.target.value)}
                placeholder="BillScan Expense & GST Statement"
              />
            </label>
          )}
        </div>

        <div className="export-section">
          <div className="export-col-head">
            <span className="export-label">4. Choose Columns</span>
            <button
              type="button"
              className="export-select-all-btn"
              onClick={handleSelectAll}
            >
              Select All
            </button>
          </div>

          <div className="export-columns-grid">
            {EXPORT_COLUMNS.map((col) => {
              const checked = selectedKeys.includes(col.key);
              return (
                <label
                  key={col.key}
                  className={`export-col-chip ${checked ? "is-checked" : ""}`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleColumn(col.key)}
                  />
                  <span>{col.label}</span>
                </label>
              );
            })}
          </div>
        </div>

        <label className="export-summary-toggle">
          <input
            type="checkbox"
            checked={includeSummary}
            onChange={(e) => setIncludeSummary(e.target.checked)}
          />
          <span>Include Total &amp; GST Summary Row at bottom</span>
        </label>

        <div className="export-modal-actions">
          <button type="button" className="btn-light" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            className="btn-teal"
            disabled={matchedBills.length === 0 || selectedKeys.length === 0}
          >
            Download {format.toUpperCase()}
          </button>
        </div>
      </form>
    </div>
  );
}
