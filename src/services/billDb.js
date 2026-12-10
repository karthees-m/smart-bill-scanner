import {
    collection,
    deleteDoc,
    doc,
    getDocs,
    onSnapshot,
    orderBy,
    query,
    runTransaction,
    serverTimestamp,
    setDoc,
    updateDoc,
    where,
} from 'firebase/firestore';
import { db } from '../firebase';

function formatDateKey(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}${m}${d}`;
}

export function formatIsoDate(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

export async function fileToCompactDataUrl(file, maxWidth = 900, quality = 0.72) {
    if (!file) return '';
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => {
            const img = new Image();
            img.onload = () => {
                const scale = img.width > maxWidth ? maxWidth / img.width : 1;
                const canvas = document.createElement('canvas');
                canvas.width = Math.max(1, Math.round(img.width * scale));
                canvas.height = Math.max(1, Math.round(img.height * scale));
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                resolve(canvas.toDataURL('image/jpeg', quality));
            };
            img.onerror = () => resolve('');
            img.src = String(reader.result || '');
        };
        reader.onerror = () => resolve('');
        reader.readAsDataURL(file);
    });
}

export async function syncUserProfile(user) {
    if (!user?.uid) return;
    const userRef = doc(db, 'users', user.uid);
    await setDoc(
        userRef,
        {
            uid: user.uid,
            name: user.displayName || 'User',
            email: user.email || '',
            photoURL: user.photoURL || '',
            lastLoginAt: serverTimestamp(),
        },
        { merge: true }
    );
}

export function subscribeUserBills(uid, onData, onError) {
    if (!uid) return () => { };
    const billsRef = collection(db, 'users', uid, 'bills');
    const q = query(billsRef, orderBy('createdAtMs', 'desc'));

    return onSnapshot(
        q,
        (snapshot) => {
            const items = snapshot.docs.map((snap) => ({
                docId: snap.id,
                ...snap.data(),
            }));
            onData(items);
        },
        (err) => {
            if (onError) onError(err);
        }
    );
}

export async function saveBillForUser(uid, userEmail, billDraft) {
    if (!uid) throw new Error('User not signed in');

    const now = new Date();
    const dateKey = formatDateKey(now);
    const billDate = billDraft.billDate || formatIsoDate(now);
    const createdAtMs = now.getTime();
    const timeLabel = now.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
    });

    const billsCol = collection(db, 'users', uid, 'bills');
    const sameDayQuery = query(billsCol, where('dateKey', '==', dateKey));
    const sameDaySnap = await getDocs(sameDayQuery);

    let maxSeq = 0;
    sameDaySnap.forEach((docSnap) => {
        const seqNum = Number(docSnap.data()?.seqNumber || 0);
        if (seqNum > maxSeq) maxSeq = seqNum;
    });

    const nextSeq = maxSeq + 1;
    const billId = `BILL-${dateKey}-${String(nextSeq).padStart(3, '0')}`;
    const newDocRef = doc(billsCol, billId);

    const previewDataUrl =
        billDraft.previewDataUrl || (await fileToCompactDataUrl(billDraft.file));

    const record = {
        billId,
        seqNumber: nextSeq,
        dateKey,
        billDate,
        timeLabel,
        createdAtMs,
        ownerUid: uid,
        ownerEmail: userEmail || '',
        fileName: billDraft.fileName || 'receipt.jpg',
        source: billDraft.source || 'camera',
        status: billDraft.status || 'Saved to Cloud Ledger',
        vendorName: String(billDraft.vendorName || 'General Store').trim(),
        category: billDraft.category || 'Other',
        paymentMode: billDraft.paymentMode || 'UPI',
        note: String(billDraft.note || '').trim(),
        totalAmount: Math.max(0, Number(billDraft.totalAmount || 0)),
        gstAmount: Math.max(0, Number(billDraft.gstAmount || 0)),
        previewDataUrl,
        createdAt: serverTimestamp(),
    };

    await runTransaction(db, async (transaction) => {
        const existing = await transaction.get(newDocRef);
        if (existing.exists()) {
            const fallbackSeq = nextSeq + 1;
            const fallbackId = `BILL-${dateKey}-${String(fallbackSeq).padStart(3, '0')}`;
            const fallbackRef = doc(billsCol, fallbackId);
            transaction.set(fallbackRef, {
                ...record,
                billId: fallbackId,
                seqNumber: fallbackSeq,
            });
            return;
        }
        transaction.set(newDocRef, record);
    });

    return record;
}

export async function updateBillForUser(uid, billId, updates = {}) {
    if (!uid || !billId) return;
    const billRef = doc(db, 'users', uid, 'bills', billId);
    await updateDoc(billRef, {
        vendorName: String(updates.vendorName || 'General Store').trim(),
        category: updates.category || 'Other',
        paymentMode: updates.paymentMode || 'UPI',
        note: String(updates.note || '').trim(),
        billDate: updates.billDate || formatIsoDate(new Date()),
        gstAmount: Math.max(0, Number(updates.gstAmount || 0)),
        totalAmount: Math.max(0, Number(updates.totalAmount || 0)),
        updatedAt: serverTimestamp(),
    });
}

export async function deleteBillForUser(uid, billId) {
    if (!uid || !billId) return;
    const billRef = doc(db, 'users', uid, 'bills', billId);
    await deleteDoc(billRef);
}