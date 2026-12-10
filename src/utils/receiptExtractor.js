import { createWorker } from 'tesseract.js';
import { formatIsoDate } from '../services/billDb';

export const CATEGORIES = ['Food', 'Groceries', 'Fuel', 'Shopping', 'Utilities', 'Other'];

function detectCategoryFromText(text = '') {
    const lower = text.toLowerCase();
    if (
        /restaurant|cafe|hotel|tea|coffee|biriyani|meal|food|bakery|kitchen|tiffin|dosa/.test(
            lower
        )
    ) {
        return 'Food';
    }
    if (/supermarket|grocery|mart|provision|vegetable|rice|oil|milk|kirana|store/.test(lower)) {
        return 'Groceries';
    }
    if (/petrol|diesel|fuel|hp|ioc|bharat|shell|pump|gas|octa/.test(lower)) {
        return 'Fuel';
    }
    if (/fashion|apparel|mobile|electronics|mall|cloth|shoe|anars|tech|computer/.test(lower)) {
        return 'Shopping';
    }
    if (/eb|tneb|electricity|water|broadband|fiber|bill|recharge|utility|power/.test(lower)) {
        return 'Utilities';
    }
    return 'Other';
}

async function preprocessImageForOcr(file) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => {
            const img = new Image();
            img.onload = () => {
                const maxSide = 1600;
                const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
                const canvas = document.createElement('canvas');
                canvas.width = Math.max(1, Math.round((img.width || 800) * scale));
                canvas.height = Math.max(1, Math.round((img.height || 1000) * scale));

                const ctx = canvas.getContext('2d');
                ctx.filter = 'grayscale(100%) contrast(145%) brightness(105%)';
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

                canvas.toBlob(
                    (blob) => resolve(blob || file),
                    'image/jpeg',
                    0.92
                );
            };
            img.onerror = () => resolve(file);
            img.src = String(reader.result || '');
        };
        reader.onerror = () => resolve(file);
        reader.readAsDataURL(file);
    });
}

function parseAmountsFromLines(lines = []) {
    let totalAmount = 0;
    let gstAmount = 0;
    const amountCandidates = [];

    for (const rawLine of lines) {
        if (
            /(\b\d{1,2}[./-]\d{1,2}[./-]\d{2,4}\b|\b\d{10}\b|\b(pin|phone|tel|mob|gstin|inv|bill\s*no|receipt\s*no)\b)/i.test(
                rawLine
            )
        ) {
            continue;
        }

        const cleaned = rawLine
            .replace(/[Oo](?=\d)/g, '0')
            .replace(/(?<=\d)[Oo]/g, '0')
            .replace(/,/g, '');

        const currencyOrDecimalMatches = [
            ...cleaned.matchAll(/(?:₹|rs\.?|inr)\s*(\d+(?:\.\d{1,2})?)|(\d+\.\d{1,2})/gi),
        ];

        const lineValues = currencyOrDecimalMatches
            .map((m) => parseFloat(m[1] || m[2]))
            .filter((n) => !Number.isNaN(n) && n > 0 && n < 10000000);

        if (!lineValues.length) continue;

        if (/\b(gst|cgst|sgst|igst|tax|vat)\b/i.test(cleaned)) {
            const val = lineValues[lineValues.length - 1];
            if (val > 0) gstAmount = Math.max(gstAmount, val);
        }

        if (
            /\b(grand\s*total|total\s*amount|net\s*amount|net\s*payable|total\s*due|total|amount\s*paid|payable|balance)\b/i.test(
                cleaned
            )
        ) {
            const val = lineValues[lineValues.length - 1];
            if (val > 0) totalAmount = Math.max(totalAmount, val);
        }

        amountCandidates.push(...lineValues);
    }

    if (totalAmount === 0 && amountCandidates.length > 0) {
        totalAmount = Math.max(...amountCandidates);
    }

    return { totalAmount, gstAmount };
}

function parseDateFromText(text = '') {
    const dmyMatch = text.match(/\b(\d{1,2})[./-](\d{1,2})[./-](20\d{2})\b/);
    if (dmyMatch) {
        const day = dmyMatch[1].padStart(2, '0');
        const month = dmyMatch[2].padStart(2, '0');
        const year = dmyMatch[3];
        return `${year}-${month}-${day}`;
    }

    const ymdMatch = text.match(/\b(20\d{2})[./-](\d{1,2})[./-](\d{1,2})\b/);
    if (ymdMatch) {
        const year = ymdMatch[1];
        const month = ymdMatch[2].padStart(2, '0');
        const day = ymdMatch[3].padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    return formatIsoDate(new Date());
}

function parseVendorFromLines(lines = [], fileName = '') {
    for (const line of lines) {
        const trimmed = line.replace(/[^a-zA-Z0-9\s&.-]/g, ' ').trim();
        if (trimmed.length < 3) continue;
        if (
            /^(tax\s*invoice|invoice|receipt|bill|cash\s*memo|gstin?|date|time|total|subtotal|thank\s*you|welcome|phone|tel|mob)/i.test(
                trimmed
            )
        ) {
            continue;
        }
        if (/^\d+(\.\d+)?$/.test(trimmed)) continue;
        return trimmed.slice(0, 60);
    }

    const fallbackName = String(fileName || 'General Store')
        .replace(/\.[^.]+$/, '')
        .replace(/[-_]+/g, ' ')
        .trim();

    return fallbackName || 'General Store';
}

export async function extractReceiptDetails(file, onProgress) {
    const fallbackDate = formatIsoDate(new Date());
    let ocrText = '';
    let worker = null;

    try {
        if (typeof onProgress === 'function') onProgress('Preparing receipt image...');
        const processedInput = await preprocessImageForOcr(file);

        if (typeof onProgress === 'function') onProgress('Reading bill text with OCR...');
        worker = await createWorker('eng', 1, {
            logger: (m) => {
                if (m.status === 'recognizing text' && typeof onProgress === 'function') {
                    const pct = Math.round((m.progress || 0) * 100);
                    onProgress(`Scanning bill text... ${pct}%`);
                }
            },
        });

        const result = await worker.recognize(processedInput);
        ocrText = String(result?.data?.text || '').trim();
    } catch (err) {
        console.warn('OCR fallback triggered:', err);
    } finally {
        if (worker) {
            try {
                await worker.terminate();
            } catch {
                // ignore cleanup error
            }
        }
    }

    const combinedText = ocrText || String(file?.name || '');
    const lines = combinedText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

    const vendorName = parseVendorFromLines(lines, file?.name);
    const { totalAmount, gstAmount } = parseAmountsFromLines(lines);
    const detectedDate = parseDateFromText(combinedText) || fallbackDate;
    const category = detectCategoryFromText(combinedText);

    return {
        vendorName,
        extractedDate: detectedDate,
        totalAmount: Number.isFinite(totalAmount) ? totalAmount : 0,
        gstAmount: Number.isFinite(gstAmount) ? gstAmount : 0,
        category,
        rawText: ocrText,
    };
}