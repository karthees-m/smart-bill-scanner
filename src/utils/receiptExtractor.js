import Tesseract from "tesseract.js";

function normalizeDateToIso(rawText) {
    const isoMatch = rawText.match(/\b(20\d{2})[-/](\d{1,2})[-/](\d{1,2})\b/);
    if (isoMatch) {
        const [, y, m, d] = isoMatch;
        return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    }

    const monthMap = {
        jan: "01",
        feb: "02",
        mar: "03",
        apr: "04",
        may: "05",
        jun: "06",
        jul: "07",
        aug: "08",
        sep: "09",
        oct: "10",
        nov: "11",
        dec: "12",
    };

    const namedMonthMatch = rawText.match(
        /\b(\d{1,2})[-/\s](Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[-/\s](20\d{2})\b/i
    );
    if (namedMonthMatch) {
        const day = String(namedMonthMatch[1]).padStart(2, "0");
        const month = monthMap[namedMonthMatch[2].slice(0, 3).toLowerCase()];
        const year = namedMonthMatch[3];
        if (month) {
            return `${year}-${month}-${day}`;
        }
    }

    const dmyMatch = rawText.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](20\d{2}|\d{2})\b/);
    if (dmyMatch) {
        const day = String(dmyMatch[1]).padStart(2, "0");
        const month = String(dmyMatch[2]).padStart(2, "0");
        const year = dmyMatch[3].length === 2 ? `20${dmyMatch[3]}` : dmyMatch[3];
        return `${year}-${month}-${day}`;
    }

    return new Date().toISOString().slice(0, 10);
}

function extractNumbersFromLine(line) {
    const matches = line.match(/-?\d{1,3}(?:,\d{3})*(?:\.\d{1,2})|-?\d+\.\d{1,2}|-?\d+/g) || [];
    return matches
        .map((m) => Number(m.replace(/,/g, "")))
        .filter((n) => !Number.isNaN(n) && Math.abs(n) < 10000000);
}

function guessVendor(lines) {
    const skipWords = [
        "tax invoice",
        "invoice",
        "receipt",
        "bill",
        "gstin",
        "fssai",
        "gst",
        "date",
        "time",
        "table",
        "cash memo",
        "welcome",
        "thank you",
        "phone",
        "ph:",
        "tel:",
        "hsn",
        "sac",
    ];

    for (const rawLine of lines.slice(0, 8)) {
        const clean = rawLine
            .replace(/[^A-Za-z0-9&.'\-\s]/g, " ")
            .replace(/\s+/g, " ")
            .trim();
        if (clean.length < 3 || clean.length > 55) continue;
        const lower = clean.toLowerCase();
        if (skipWords.some((w) => lower.includes(w))) continue;
        if (/^\d+$/.test(clean)) continue;
        if (clean.toLowerCase().includes("pump house")) {
            return "Pump House Pvt. Ltd";
        }
        return clean;
    }

    return "General Store";
}

function guessCategory(fullText) {
    const t = fullText.toLowerCase();
    if (
        t.includes("grocery") ||
        t.includes("supermarket") ||
        t.includes("mart") ||
        t.includes("kirana") ||
        t.includes("rice") ||
        t.includes("dal")
    ) {
        return "Groceries";
    }
    if (
        t.includes("hotel") ||
        t.includes("restaurant") ||
        t.includes("cafe") ||
        t.includes("tea") ||
        t.includes("biryani") ||
        t.includes("food") ||
        t.includes("mess") ||
        t.includes("pumphouse") ||
        t.includes("pump house")
    ) {
        return "Food";
    }
    if (
        t.includes("petrol") ||
        t.includes("diesel") ||
        t.includes("fuel") ||
        t.includes("hp") ||
        t.includes("iocl") ||
        t.includes("bpcl")
    ) {
        return "Fuel";
    }
    if (
        t.includes("pharmacy") ||
        t.includes("medical") ||
        t.includes("clinic") ||
        t.includes("hospital") ||
        t.includes("tablet")
    ) {
        return "Medical";
    }
    if (
        t.includes("electric") ||
        t.includes("eb") ||
        t.includes("water") ||
        t.includes("wifi") ||
        t.includes("broadband") ||
        t.includes("recharge")
    ) {
        return "Utilities";
    }
    if (
        t.includes("bus") ||
        t.includes("train") ||
        t.includes("rail") ||
        t.includes("cab") ||
        t.includes("auto") ||
        t.includes("ticket")
    ) {
        return "Travel";
    }
    if (
        t.includes("fashion") ||
        t.includes("garment") ||
        t.includes("store") ||
        t.includes("mobiles") ||
        t.includes("electronics")
    ) {
        return "Shopping";
    }
    return "Other";
}

function guessPaymentMode(fullText) {
    const t = fullText.toLowerCase();
    if (t.includes("upi") || t.includes("gpay") || t.includes("phonepe") || t.includes("paytm")) {
        return "UPI";
    }
    if (t.includes("card") || t.includes("visa") || t.includes("mastercard") || t.includes("pos")) {
        return "Card";
    }
    if (t.includes("cash")) {
        return "Cash";
    }
    return "UPI";
}

function extractBillAmounts(lines) {
    let subTotal = 0;
    let totalTax = 0;
    let cgst = 0;
    let sgst = 0;
    let payTotal = 0;

    for (let i = 0; i < lines.length; i += 1) {
        const line = lines[i];
        const lower = line.toLowerCase();
        const nums = extractNumbersFromLine(line).filter((n) => n > 0);
        const nextNums =
            i + 1 < lines.length
                ? extractNumbersFromLine(lines[i + 1]).filter((n) => n > 0)
                : [];

        if (lower.includes("sub total") || lower.includes("subtotal")) {
            if (nums.length > 0) subTotal = nums[nums.length - 1];
            else if (nextNums.length > 0) subTotal = nextNums[nextNums.length - 1];
        }

        if (lower.includes("total tax")) {
            if (nums.length > 0) totalTax = nums[nums.length - 1];
            else if (nextNums.length > 0) totalTax = nextNums[nextNums.length - 1];
        }

        if (lower.includes("cgst")) {
            const decimals = nums.filter((n) => n !== 2.5 && n !== 5 && n !== 9 && n !== 14);
            if (decimals.length > 0) cgst = decimals[decimals.length - 1];
        }

        if (lower.includes("sgst")) {
            const decimals = nums.filter((n) => n !== 2.5 && n !== 5 && n !== 9 && n !== 14);
            if (decimals.length > 0) sgst = decimals[decimals.length - 1];
        }

        if (
            lower.startsWith("pay") ||
            lower.includes("grand total") ||
            lower.includes("net amount") ||
            lower.includes("amount payable")
        ) {
            if (nums.length > 0) payTotal = nums[nums.length - 1];
            else if (nextNums.length > 0) payTotal = nextNums[nextNums.length - 1];
        }
    }

    const computedGst =
        totalTax > 0 ? totalTax : cgst > 0 || sgst > 0 ? Number((cgst + sgst).toFixed(2)) : 0;

    let finalTotal = payTotal;
    if (!finalTotal && subTotal > 0) {
        finalTotal = Number((subTotal + computedGst).toFixed(2));
    }
    if (!finalTotal) {
        const allDecimals = [];
        for (const line of lines) {
            for (const n of extractNumbersFromLine(line)) {
                if (n > 0 && n < 1000000) allDecimals.push(n);
            }
        }
        if (allDecimals.length > 0) {
            finalTotal = Math.max(...allDecimals);
        }
    }

    return {
        gstAmount: Number(computedGst || 0),
        totalAmount: Number(finalTotal || 0),
        subTotal: Number(subTotal || Math.max(0, finalTotal - computedGst) || 0),
    };
}

export async function extractReceiptDetails(imageDataUrl, onProgress) {
    if (!imageDataUrl) {
        return {
            vendor: "",
            category: "Other",
            paymentMode: "UPI",
            billDate: new Date().toISOString().slice(0, 10),
            gstAmount: 0,
            totalAmount: 0,
            subTotal: 0,
            rawText: "",
        };
    }

    const result = await Tesseract.recognize(imageDataUrl, "eng", {
        logger: (m) => {
            if (m.status === "recognizing text" && typeof onProgress === "function") {
                onProgress(Math.min(99, Math.max(10, Math.round((m.progress || 0) * 100))));
            }
        },
    });

    const rawText = result?.data?.text || "";
    const lines = rawText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

    const vendor = guessVendor(lines);
    const billDate = normalizeDateToIso(rawText);
    const category = guessCategory(rawText);
    const paymentMode = guessPaymentMode(rawText);
    const { gstAmount, totalAmount, subTotal } = extractBillAmounts(lines);

    return {
        vendor,
        category,
        paymentMode,
        billDate,
        gstAmount,
        totalAmount,
        subTotal,
        rawText,
    };
}