import { useMemo, useState } from "react";
import { formatIsoDate } from "../services/billDb";
import "./Filters.css";

const PERIODS = [
  { id: "today", label: "Today" },
  { id: "date", label: "Specific Date" },
  { id: "range", label: "Date Range" },
  { id: "week", label: "Last 7 Days" },
  { id: "month", label: "This Month" },
  { id: "year", label: "This Year" },
  { id: "all", label: "All Time" },
];

export default function Filters({ bills = [] }) {
  const todayStr = formatIsoDate(new Date());

  const [period, setPeriod] = useState("today");
  const [sortBy, setSortBy] = useState("newest");
  const [specificDate, setSpecificDate] = useState(todayStr);
  const [fromDate, setFromDate] = useState(todayStr);
  const [toDate, setToDate] = useState(todayStr);

  const filteredAndSorted = useMemo(() => {
    const now = new Date();
    const todayIso = formatIsoDate(now);
    const sevenDaysAgoMs = now.getTime() - 7 * 24 * 60 * 60 * 1000;
    const currentMonthPrefix = todayIso.slice(0, 7);
    const currentYearPrefix = todayIso.slice(0, 4);

    const matched = bills.filter((bill) => {
      const bDate = String(bill.billDate || "");
      if (period === "today") return bDate === todayIso;
      if (period === "date")
        return specificDate ? bDate === specificDate : true;
      if (period === "range") {
        if (fromDate && bDate < fromDate) return false;
        if (toDate && bDate > toDate) return false;
        return true;
      }
      if (period === "week")
        return Number(bill.createdAtMs || 0) >= sevenDaysAgoMs;
      if (period === "month") return bDate.startsWith(currentMonthPrefix);
      if (period === "year") return bDate.startsWith(currentYearPrefix);
      return true;
    });

    const sorted = [...matched];
    if (sortBy === "oldest") {
      sorted.sort(
        (a, b) => Number(a.createdAtMs || 0) - Number(b.createdAtMs || 0),
      );
    } else if (sortBy === "id") {
      sorted.sort((a, b) =>
        String(a.billId || "").localeCompare(String(b.billId || "")),
      );
    } else {
      sorted.sort(
        (a, b) => Number(b.createdAtMs || 0) - Number(a.createdAtMs || 0),
      );
    }

    return sorted;
  }, [bills, period, sortBy, specificDate, fromDate, toDate]);

  const filteredSummary = useMemo(() => {
    let totalSpend = 0;
    let totalGst = 0;
    for (const b of filteredAndSorted) {
      totalSpend += Number(b.totalAmount || 0);
      totalGst += Number(b.gstAmount || 0);
    }
    return {
      count: filteredAndSorted.length,
      totalSpend,
      totalGst,
    };
  }, [filteredAndSorted]);

  const activeScopeLabel = useMemo(() => {
    if (period === "today") return `Date: ${todayStr}`;
    if (period === "date") return `Date: ${specificDate || "Any"}`;
    if (period === "range")
      return `Range: ${fromDate || "Start"} to ${toDate || "End"}`;
    if (period === "week") return "Last 7 Days";
    if (period === "month") return `Month: ${todayStr.slice(0, 7)}`;
    if (period === "year") return `Year: ${todayStr.slice(0, 4)}`;
    return "All Dates";
  }, [period, todayStr, specificDate, fromDate, toDate]);

  return (
    <section className="filters-panel">
      <div className="filters-head">
        <div>
          <h2 className="filters-title">Filters &amp; Sorting</h2>
          <p className="filters-sub">
            Amounts shown below belong strictly to your filtered date or period.
          </p>
        </div>

        <select
          className="filters-sort-select"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          aria-label="Sort bills"
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
          <option value="id">Bill ID (A–Z)</option>
        </select>
      </div>

      <div className="filter-buttons">
        {PERIODS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`filter-chip-btn ${period === item.id ? "is-active" : ""}`}
            onClick={() => setPeriod(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {period === "date" && (
        <div className="date-filter-controls">
          <label className="date-control-item">
            <span>Select Date</span>
            <input
              type="date"
              value={specificDate}
              onChange={(e) => setSpecificDate(e.target.value)}
            />
          </label>
        </div>
      )}

      {period === "range" && (
        <div className="date-filter-controls">
          <label className="date-control-item">
            <span>From Date</span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </label>
          <label className="date-control-item">
            <span>To Date</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </label>
        </div>
      )}

      <div className="filters-scope-bar">{activeScopeLabel}</div>

      <div className="filters-metrics-grid">
        <div className="filters-metric-card">
          <span>Filtered Bills</span>
          <strong>{filteredSummary.count}</strong>
        </div>
        <div className="filters-metric-card">
          <span>Total Spend</span>
          <strong>₹{filteredSummary.totalSpend.toFixed(2)}</strong>
        </div>
        <div className="filters-metric-card">
          <span>Total GST</span>
          <strong>₹{filteredSummary.totalGst.toFixed(2)}</strong>
        </div>
      </div>

      {filteredAndSorted.length === 0 ? (
        <div className="filters-empty">
          No bills found for {activeScopeLabel}.
        </div>
      ) : (
        <div className="filters-list">
          {filteredAndSorted.map((bill) => (
            <div key={bill.docId || bill.billId} className="filters-item">
              <div>
                <span className="filters-item-id">{bill.billId}</span>
                <span className="filters-item-meta">
                  {" "}
                  • {bill.vendorName || "General Store"} • {bill.billDate} •{" "}
                  {bill.timeLabel}
                </span>
              </div>
              <span className="filters-item-amount">
                ₹{Number(bill.totalAmount || 0).toFixed(2)}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
