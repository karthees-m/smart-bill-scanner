import {
    collection,
    deleteDoc,
    doc,
    onSnapshot,
    orderBy,
    query,
    serverTimestamp,
    setDoc,
    updateDoc,
} from "firebase/firestore";
import { db } from "../firebase";

export function formatIsoDate(dateObj = new Date()) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, "0");
    const d = String(dateObj.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

export function formatTimeLabel(dateObj = new Date()) {
    return dateObj.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
    });
}

export function generateNextBillId(existingBills = [], isoDate = formatIsoDate()) {
    const compactDate = String(isoDate || formatIsoDate()).replace(/-/g, "");
    const prefix = `BILL-${compactDate}-`;
    let maxSeq = 0;

    for (const b of existingBills) {
        const id = String(b?.billId || "");
        if (id.startsWith(prefix)) {
            const part = Number(id.slice(prefix.length));
            if (!Number.isNaN(part) && part > maxSeq) {
                maxSeq = part;
            }
        }
    }

    return `${prefix}${String(maxSeq + 1).padStart(3, "0")}`;
}

export async function syncUserProfile(user) {
    if (!user?.uid) return;
    const userRef = doc(db, "users", user.uid);
    await setDoc(
        userRef,
        {
            uid: user.uid,
            name: user.displayName || "User",
            email: user.email || "",
            photoURL: user.photoURL || "",
            lastSeenAt: serverTimestamp(),
        },
        { merge: true }
    );
}

export function subscribeUserBills(uid, onData, onError) {
    if (!uid) {
        onData?.([]);
        return () => { };
    }

    const billsRef = collection(db, "users", uid, "bills");
    const q = query(billsRef, orderBy("createdAt", "desc"));

    return onSnapshot(
        q,
        (snap) => {
            const rows = snap.docs.map((d) => ({
                docId: d.id,
                id: d.id,
                ...d.data(),
            }));
            onData?.(rows);
        },
        (err) => {
            onError?.(err);
        }
    );
}

export async function saveBillForUser(uid, userEmail, billPayload = {}, existingBills = []) {
    if (!uid) {
        throw new Error("Please sign in with Google to save bills.");
    }

    const now = new Date();
    const billDate =
        billPayload.billDate || billPayload.date || formatIsoDate(now);
    const billId =
        billPayload.billId || generateNextBillId(existingBills, billDate);
    const docId = `${billId}-${Date.now()}`;
    const totalAmount = Number(billPayload.totalAmount ?? billPayload.total ?? 0);
    const gstAmount = Number(billPayload.gstAmount ?? 0);
    const subtotal = Number(
        billPayload.subtotal ?? Math.max(0, totalAmount - gstAmount)
    );
    const vendor =
        String(
            billPayload.vendorName || billPayload.vendor || "General Store"
        ).trim() || "General Store";
    const imageSrc =
        billPayload.image ||
        billPayload.receiptImage ||
        billPayload.capturedImage ||
        "";

    const record = {
        billId,
        userEmail: userEmail || "",
        vendor,
        vendorName: vendor,
        category: billPayload.category || "Other",
        paymentMode: billPayload.paymentMode || "UPI",
        billDate,
        date: billDate,
        timeLabel: billPayload.timeLabel || formatTimeLabel(now),
        gstAmount,
        totalAmount,
        total: totalAmount,
        subtotal,
        note: billPayload.note || "",
        source: billPayload.source || "camera",
        aspectRatio: billPayload.aspectRatio || "3/4",
        status: billPayload.status || "Saved to Cloud Ledger",
        image: imageSrc,
        receiptImage: imageSrc,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    };

    await setDoc(doc(db, "users", uid, "bills", docId), record);
    return { docId, id: docId, ...record };
}

export async function updateBillForUser(uid, docId, updates) {
    if (!uid || !docId) {
        throw new Error("Missing user or bill ID for update.");
    }

    const billRef = doc(db, "users", uid, "bills", docId);
    await updateDoc(billRef, {
        ...updates,
        updatedAt: serverTimestamp(),
    });
}

export async function deleteBillForUser(uid, docId) {
    if (!uid || !docId) {
        throw new Error("Missing user or bill ID for delete.");
    }

    const billRef = doc(db, "users", uid, "bills", docId);
    await deleteDoc(billRef);
}