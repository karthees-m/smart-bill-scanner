import { useMemo, useState } from "react";
import { formatIsoDate } from "../services/billDb";
import "./Calendar.css";

const WEEKDAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

function buildMonthCells(viewDate) {
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDayWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();

  const cells = [];

  for (let i = firstDayWeekday - 1; i >= 0; i -= 1) {
    const dayNum = prevMonthDays - i;
    const prevMonthDate = new Date(year, month - 1, dayNum);
    cells.push({
      key: `prev-${dayNum}`,
      dayNumber: dayNum,
      isoDate: formatIsoDate(prevMonthDate),
      inCurrentMonth: false,
    });
  }

  for (let d = 1; d <= daysInMonth; d += 1) {
    const dateObj = new Date(year, month, d);
    cells.push({
      key: `curr-${d}`,
      dayNumber: d,
      isoDate: formatIsoDate(dateObj),
      inCurrentMonth: true,
    });
  }

  const remainder = cells.length % 7;
  if (remainder !== 0) {
    const needed = 7 - remainder;
    for (let n = 1; n <= needed; n += 1) {
      const nextMonthDate = new Date(year, month + 1, n);
      cells.push({
        key: `next-${n}`,
        dayNumber: n,
        isoDate: formatIsoDate(nextMonthDate),
        inCurrentMonth: false,
      });
    }
  }

  return cells;
}

export default function Calendar({ bills = [], onOpenBillInLedger }) {
  const todayIso = formatIsoDate(new Date());
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [viewMonthDate, setViewMonthDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const billsByDate = useMemo(() => {
    const map = new Map();
    for (const bill of bills) {
      const d = bill.billDate;
      if (!d) continue;
      if (!map.has(d)) map.set(d, []);
      map.get(d).push(bill);
    }
    return map;
  }, [bills]);

  const monthCells = useMemo(
    () => buildMonthCells(viewMonthDate),
    [viewMonthDate],
  );

  const selectedDateBills = useMemo(
    () => billsByDate.get(selectedDate) || [],
    [billsByDate, selectedDate],
  );

  const monthLabel = viewMonthDate.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const handlePrevMonth = () => {
    setViewMonthDate(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1),
    );
  };

  const handleNextMonth = () => {
    setViewMonthDate(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1),
    );
  };

  const handleJumpToday = () => {
    const now = new Date();
    setViewMonthDate(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDate(formatIsoDate(now));
  };

  return (
    <section className="calendar-panel">
      <div className="calendar-head">
        <div>
          <h2 className="calendar-title">Monthly Calendar</h2>
          <p className="calendar-sub">
            Click a date to see recorded bills, then click any bill to open it
            in Ledger.
          </p>
        </div>

        <div className="calendar-month-controls">
          <button
            type="button"
            className="btn-light sm"
            onClick={handlePrevMonth}
          >
            Prev
          </button>
          <span className="calendar-month-label">{monthLabel}</span>
          <button
            type="button"
            className="btn-light sm"
            onClick={handleNextMonth}
          >
            Next
          </button>
          <button
            type="button"
            className="btn-teal sm"
            onClick={handleJumpToday}
          >
            Today
          </button>
        </div>
      </div>

      <div className="month-grid-wrapper">
        <div className="month-weekdays">
          {WEEKDAYS.map((wd) => (
            <div key={wd} className="month-weekday-cell">
              {wd}
            </div>
          ))}
        </div>

        <div className="month-days-grid">
          {monthCells.map((cell) => {
            const dayBills = billsByDate.get(cell.isoDate) || [];
            const hasBills = dayBills.length > 0;
            const isSelected = selectedDate === cell.isoDate;
            const isToday = todayIso === cell.isoDate;

            return (
              <button
                key={cell.key}
                type="button"
                className={[
                  "month-day-btn",
                  !cell.inCurrentMonth ? "is-outside" : "",
                  isSelected ? "is-selected" : "",
                  isToday ? "is-today" : "",
                  hasBills ? "has-bills" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => {
                  setSelectedDate(cell.isoDate);
                  if (!cell.inCurrentMonth) {
                    const [y, m] = cell.isoDate.split("-").map(Number);
                    setViewMonthDate(new Date(y, m - 1, 1));
                  }
                }}
              >
                <div className="month-day-top">
                  <span className="month-day-num">{cell.dayNumber}</span>
                  {hasBills && (
                    <span className="month-bill-count">{dayBills.length}</span>
                  )}
                </div>

                {hasBills && (
                  <div className="month-day-dots" aria-hidden="true">
                    <span className="bill-dot" />
                    <span className="month-day-sum">
                      ₹
                      {dayBills
                        .reduce(
                          (acc, item) => acc + Number(item.totalAmount || 0),
                          0,
                        )
                        .toFixed(0)}
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="calendar-selected-section">
        <div className="calendar-selected-header">
          <h3>Bills on {selectedDate}</h3>
          <span className="calendar-badge">
            {selectedDateBills.length} Bills
          </span>
        </div>

        {selectedDateBills.length === 0 ? (
          <div className="calendar-empty">
            No bills recorded on {selectedDate}.
          </div>
        ) : (
          <div className="calendar-bills-list">
            {selectedDateBills.map((bill) => (
              <button
                key={bill.docId || bill.billId}
                type="button"
                className="calendar-bill-card-btn"
                onClick={() => onOpenBillInLedger?.(bill.billId)}
              >
                <div className="calendar-bill-main">
                  <span className="calendar-bill-id">{bill.billId}</span>
                  <span className="calendar-bill-vendor">
                    {bill.vendorName || "General Store"} • {bill.timeLabel}
                  </span>
                </div>

                <div className="calendar-bill-side">
                  <span className="calendar-bill-amount">
                    ₹{Number(bill.totalAmount || 0).toFixed(2)}
                  </span>
                  <span className="calendar-open-hint">Open in Ledger →</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
