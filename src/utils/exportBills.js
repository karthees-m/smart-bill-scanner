import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export const EXPORT_COLUMNS = [
    { key: "Bill_ID", label: "Bill ID", defaultOn: true },
    { key: "Date", label: "Date", defaultOn: true },
    { key: "Time", label: "Capture Time", defaultOn: false },
    { key: "Vendor", label: "Vendor / Shop", defaultOn: true },
    { key: "Category", label: "Category", defaultOn: true },
    { key: "Payment_Mode", label: "Payment Mode", defaultOn: true },
    { key: "GST_Amount", label: "GST (₹)", defaultOn: true },
    { key: "Total_Amount", label: "Total (₹)", defaultOn: true },
    { key: "Note", label: "Note", defaultOn: true },
    { key: "Source", label: "Source", defaultOn: false },
];

export function filterBillsByDateRange(
    bills = [],
    { fromDate = "", toDate = "" } = {},
) {
    return bills.filter((bill) => {
        const d = String(bill.billDate || bill.date || "");
        if (!d) return !fromDate && !toDate;
        if (fromDate && d < fromDate) return false;
        if (toDate && d > toDate) return false;
        return true;
    });
}

function buildCustomRows(bills = [], selectedKeys = [], includeSummary = true) {
    const activeCols = EXPORT_COLUMNS.filter((c) => selectedKeys.includes(c.key));
    const colsToUse =
        activeCols.length > 0
            ? activeCols
            : EXPORT_COLUMNS.filter((c) => c.defaultOn);

    const rows = bills.map((b, idx) => {
        const fullMap = {
            SNo: idx + 1,
            Bill_ID: b.billId || "",
            Date: b.billDate || b.date || "",
            Time: b.timeLabel || b.captureTime || "",
            Vendor: b.vendor || b.vendorName || "General Store",
            Category: b.category || "Other",
            Payment_Mode: b.paymentMode || "UPI",
            GST_Amount: Number(Number(b.gstAmount || 0).toFixed(2)),
            Total_Amount: Number(Number(b.totalAmount ?? b.total ?? 0).toFixed(2)),
            Note: b.note || "",
            Source: b.source || "camera",
        };

        const picked = { "#": idx + 1 };
        for (const col of colsToUse) {
            picked[col.label] = fullMap[col.key];
        }
        return picked;
    });

    if (includeSummary && rows.length > 0) {
        const gstSum = bills.reduce((acc, b) => acc + Number(b.gstAmount || 0), 0);
        const totalSum = bills.reduce(
            (acc, b) => acc + Number(b.totalAmount ?? b.total ?? 0),
            0,
        );

        const summaryRow = { "#": "TOTAL" };
        for (const col of colsToUse) {
            if (col.key === "Vendor") {
                summaryRow[col.label] = `${bills.length} Bills`;
            } else if (col.key === "GST_Amount") {
                summaryRow[col.label] = Number(gstSum.toFixed(2));
            } else if (col.key === "Total_Amount") {
                summaryRow[col.label] = Number(totalSum.toFixed(2));
            } else {
                summaryRow[col.label] = "";
            }
        }
        rows.push(summaryRow);
    }

    return { rows, colsToUse };
}

function sanitizeFileName(name) {
    const cleaned = String(name || "")
        .trim()
        .replace(/[^a-zA-Z0-9-_]+/g, "-")
        .replace(/^-+|-+$/g, "");
    return cleaned || `billscan-ledger-${new Date().toISOString().slice(0, 10)}`;
}

function drawDesignedPdf(
    doc,
    {
        reportTitle,
        bills,
        rows,
        colsToUse,
        includeSummary,
        fromDate,
        toDate,
    },
) {
    const pageWidth = doc.internal.pageSize.getWidth();
    const marginX = 36;

    doc.setFillColor(15, 118, 110);
    doc.rect(0, 0, pageWidth, 82, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(17);
    doc.setFont("helvetica", "bold");
    doc.text(reportTitle || "BillScan Expense & GST Statement", marginX, 34);

    doc.setFontSize(9.5);
    doc.setFont("helvetica", "normal");
    const periodLabel =
        fromDate || toDate
            ? `Period: ${fromDate || "Start"}  to  ${toDate || "Present"}`
            : "Period: All Recorded Dates";
    doc.text(
        `${periodLabel}   •   Generated: ${new Date().toLocaleDateString()}`,
        marginX,
        54,
    );

    doc.setFontSize(8.5);
    doc.text(`Total Records: ${bills.length} bill(s)`, marginX, 69);

    const totalSum = bills.reduce(
        (acc, b) => acc + Number(b.totalAmount ?? b.total ?? 0),
        0,
    );
    const gstSum = bills.reduce((acc, b) => acc + Number(b.gstAmount || 0), 0);
    const netSum = Math.max(0, totalSum - gstSum);

    const cardY = 96;
    const cardH = 52;
    const gap = 12;
    const usableW = pageWidth - marginX * 2;
    const cardW = (usableW - gap * 2) / 3;

    const kpis = [
        {
            label: "TOTAL SPEND",
            value: `INR ${totalSum.toFixed(2)}`,
            tint: [240, 253, 250],
        },
        {
            label: "TOTAL GST",
            value: `INR ${gstSum.toFixed(2)}`,
            tint: [248, 250, 252],
        },
        {
            label: "SUBTOTAL (EST.)",
            value: `INR ${netSum.toFixed(2)}`,
            tint: [248, 250, 252],
        },
    ];

    kpis.forEach((kpi, idx) => {
        const x = marginX + idx * (cardW + gap);
        doc.setFillColor(...kpi.tint);
        doc.setDrawColor(203, 213, 225);
        doc.roundedRect(x, cardY, cardW, cardH, 6, 6, "FD");

        doc.setFontSize(7.5);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(100, 116, 139);
        doc.text(kpi.label, x + 12, cardY + 18);

        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(15, 23, 42);
        doc.text(kpi.value, x + 12, cardY + 38);
    });

    const headers = ["#", ...colsToUse.map((c) => c.label)];
    const body = rows.map((r) => headers.map((h) => String(r[h] ?? "")));

    autoTable(doc, {
        startY: cardY + cardH + 18,
        margin: { left: marginX, right: marginX, bottom: 34 },
        head: [headers],
        body,
        styles: {
            fontSize: 8.2,
            cellPadding: 6,
            textColor: [15, 23, 42],
            lineColor: [226, 232, 240],
            lineWidth: 0.5,
        },
        headStyles: {
            fillColor: [15, 118, 110],
            textColor: [255, 255, 255],
            fontStyle: "bold",
            fontSize: 8.4,
        },
        alternateRowStyles: {
            fillColor: [248, 250, 252],
        },
        didParseCell(data) {
            if (includeSummary && data.row.index === body.length - 1) {
                data.cell.styles.fontStyle = "bold";
                data.cell.styles.fillColor = [204, 251, 241];
                data.cell.styles.textColor = [15, 118, 110];
            }
        },
    });

    const pageCount = doc.getNumberOfPages();
    const pageHeight = doc.internal.pageSize.getHeight();
    for (let p = 1; p <= pageCount; p += 1) {
        doc.setPage(p);
        doc.setFontSize(8);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(100, 116, 139);
        doc.text("BillScan Ledger Statement", marginX, pageHeight - 16);
        doc.text(`Page ${p} of ${pageCount}`, pageWidth - marginX, pageHeight - 16, {
            align: "right",
        });
    }
}

export function exportBillsCustom({
    bills = [],
    format = "xlsx",
    fileName = "",
    selectedKeys = [],
    includeSummary = true,
    reportTitle = "BillScan Expense & GST Statement",
    fromDate = "",
    toDate = "",
}) {
    const scopedBills = filterBillsByDateRange(bills, { fromDate, toDate });
    if (!scopedBills.length) return;

    const safeName = sanitizeFileName(fileName);
    const { rows, colsToUse } = buildCustomRows(
        scopedBills,
        selectedKeys,
        includeSummary,
    );

    if (format === "xlsx") {
        const worksheet = XLSX.utils.json_to_sheet(rows);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Bills");
        XLSX.writeFile(workbook, `${safeName}.xlsx`);
        return;
    }

    if (format === "csv") {
        const worksheet = XLSX.utils.json_to_sheet(rows);
        const csvContent = XLSX.utils.sheet_to_csv(worksheet);
        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", `${safeName}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        return;
    }

    if (format === "pdf") {
        const doc = new jsPDF({
            orientation: colsToUse.length > 6 ? "landscape" : "portrait",
            unit: "pt",
            format: "a4",
        });

        drawDesignedPdf(doc, {
            reportTitle,
            bills: scopedBills,
            rows,
            colsToUse,
            includeSummary,
            fromDate,
            toDate,
        });

        doc.save(`${safeName}.pdf`);
    }
}

export function exportBillsToExcel(bills = [], filePrefix = "billscan-ledger") {
    exportBillsCustom({
        bills,
        format: "xlsx",
        fileName: `${filePrefix}-${new Date().toISOString().slice(0, 10)}`,
        selectedKeys: EXPORT_COLUMNS.filter((c) => c.defaultOn).map((c) => c.key),
        includeSummary: true,
    });
}

export function exportBillsToCsv(bills = [], filePrefix = "billscan-ledger") {
    exportBillsCustom({
        bills,
        format: "csv",
        fileName: `${filePrefix}-${new Date().toISOString().slice(0, 10)}`,
        selectedKeys: EXPORT_COLUMNS.filter((c) => c.defaultOn).map((c) => c.key),
        includeSummary: true,
    });
}
