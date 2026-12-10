import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CATEGORIES, extractReceiptDetails } from "../utils/receiptExtractor";
import { formatIsoDate } from "../services/billDb";
import "./Scanner.css";

const SCAN_TIMEOUT_SEC = 30;
const PAYMENT_MODES = ["UPI", "Cash", "Card"];

export default function Scanner({
  onCaptureBill,
  existingBills = [],
  isProcessing = false,
  isGuestDemo = false,
  onRequireSignIn,
}) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const streamRef = useRef(null);

  const [scannerOpen, setScannerOpen] = useState(false);
  const [timedOut, setTimedOut] = useState(false);

  const [facingMode, setFacingMode] = useState("environment");
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [shutterFlash, setShutterFlash] = useState(false);
  const [capturedBill, setCapturedBill] = useState(null);

  const [extracting, setExtracting] = useState(false);
  const [ocrStatus, setOcrStatus] = useState("");
  const [vendorName, setVendorName] = useState("General Store");
  const [category, setCategory] = useState("Other");
  const [paymentMode, setPaymentMode] = useState("UPI");
  const [note, setNote] = useState("");
  const [billDate, setBillDate] = useState(formatIsoDate(new Date()));
  const [gstAmount, setGstAmount] = useState("0");
  const [totalAmount, setTotalAmount] = useState("0");

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraReady(false);
    setTorchSupported(false);
    setTorchOn(false);
  }, []);

  const clearCapturedPreview = useCallback(() => {
    setCapturedBill((prev) => {
      if (prev?.previewUrl) {
        URL.revokeObjectURL(prev.previewUrl);
      }
      return null;
    });
    setExtracting(false);
    setOcrStatus("");
  }, []);

  const startCamera = useCallback(async () => {
    setCameraError("");
    stopCamera();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        "Camera not available in this browser. Use Upload instead.",
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1080 },
          height: { ideal: 1920 },
        },
      });
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      const [track] = stream.getVideoTracks();
      const caps = track?.getCapabilities?.() || {};
      setTorchSupported(Boolean(caps.torch));
      setCameraReady(true);
    } catch {
      setCameraError(
        "Camera permission denied or unavailable. Use Upload below.",
      );
      setCameraReady(false);
    }
  }, [facingMode, stopCamera]);

  useEffect(() => {
    if (scannerOpen && !capturedBill) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [scannerOpen, capturedBill, startCamera, stopCamera]);

  useEffect(() => {
    if (!scannerOpen || capturedBill) return undefined;

    const timer = setTimeout(() => {
      stopCamera();
      setScannerOpen(false);
      setTimedOut(true);
    }, SCAN_TIMEOUT_SEC * 1000);

    return () => clearTimeout(timer);
  }, [scannerOpen, capturedBill, stopCamera]);

  const duplicateMatch = useMemo(() => {
    if (!capturedBill) return null;
    const normVendor = String(vendorName || "")
      .trim()
      .toLowerCase();
    const numTotal = Number(totalAmount || 0);
    if (!normVendor || numTotal <= 0) return null;

    return (
      existingBills.find(
        (b) =>
          b.billDate === billDate &&
          String(b.vendorName || "")
            .trim()
            .toLowerCase() === normVendor &&
          Number(b.totalAmount || 0) === numTotal,
      ) || null
    );
  }, [capturedBill, existingBills, billDate, vendorName, totalAmount]);

  const gstExceedsTotal = useMemo(() => {
    const gstNum = Number(gstAmount || 0);
    const totalNum = Number(totalAmount || 0);
    return gstNum > 0 && totalNum > 0 && gstNum > totalNum;
  }, [gstAmount, totalAmount]);

  const runAutomaticCollection = async (file, previewUrl, source) => {
    setExtracting(true);
    setOcrStatus("Collecting bill data...");
    setNote("");
    setPaymentMode("UPI");

    setCapturedBill({
      file,
      previewUrl,
      source,
      capturedAt: new Date().toISOString(),
    });

    try {
      const details = await extractReceiptDetails(file, (msg) =>
        setOcrStatus(msg),
      );
      setVendorName(details.vendorName || "General Store");
      setCategory(details.category || "Other");
      setBillDate(details.extractedDate || formatIsoDate(new Date()));
      setGstAmount(String(Math.max(0, Number(details.gstAmount || 0))));
      setTotalAmount(String(Math.max(0, Number(details.totalAmount || 0))));
    } finally {
      setExtracting(false);
      setOcrStatus("");
    }
  };

  const handleTapToScan = () => {
    if (isGuestDemo) {
      onRequireSignIn?.();
      return;
    }
    clearCapturedPreview();
    setTimedOut(false);
    setScannerOpen(true);
  };

  const handleUploadTrigger = () => {
    if (isGuestDemo) {
      onRequireSignIn?.();
      return;
    }
    fileInputRef.current?.click();
  };

  const handleCloseScanner = () => {
    stopCamera();
    clearCapturedPreview();
    setScannerOpen(false);
  };

  const handleToggleTorch = async () => {
    if (!streamRef.current || !torchSupported) return;
    const [track] = streamRef.current.getVideoTracks();
    const next = !torchOn;
    try {
      await track.applyConstraints({ advanced: [{ torch: next }] });
      setTorchOn(next);
    } catch {
      setCameraError("Flash not supported on this device.");
    }
  };

  const handleSnap = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !video.videoWidth || !video.videoHeight) return;

    setShutterFlash(true);
    setTimeout(() => setShutterFlash(false), 180);

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      async (blob) => {
        if (!blob) return;
        const file = new File([blob], `bill-${Date.now()}.jpg`, {
          type: "image/jpeg",
        });
        const previewUrl = URL.createObjectURL(blob);
        stopCamera();
        await runAutomaticCollection(file, previewUrl, "camera");
      },
      "image/jpeg",
      0.92,
    );
  };

  const handleUploadChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    clearCapturedPreview();
    stopCamera();
    setTimedOut(false);
    setScannerOpen(true);

    const previewUrl = URL.createObjectURL(file);
    await runAutomaticCollection(file, previewUrl, "upload");
    e.target.value = "";
  };

  const handleRetake = () => {
    clearCapturedPreview();
    setScannerOpen(true);
  };

  const handleSaveBill = () => {
    if (!capturedBill || isProcessing) return;
    onCaptureBill?.({
      ...capturedBill,
      vendorName: vendorName.trim() || "General Store",
      category,
      paymentMode,
      note: note.trim(),
      billDate: billDate || formatIsoDate(new Date()),
      gstAmount: Math.max(0, Number(gstAmount || 0)),
      totalAmount: Math.max(0, Number(totalAmount || 0)),
    });
    clearCapturedPreview();
    setScannerOpen(false);
  };

  return (
    <section className="scanner-card">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleUploadChange}
        className="is-hidden"
      />

      {!scannerOpen && !capturedBill ? (
        <div className="scanner-start-stack">
          {timedOut && (
            <div className="timeout-alert">
              Scanner closed — Tap to scan again
            </div>
          )}

          <h2 className="scanner-heading">Bill Scanner</h2>
          <p className="scanner-lead">
            Capture or upload a receipt to extract vendor, date, GST, and total
            amount.
          </p>

          <div className="scanner-cta-group">
            <button
              type="button"
              className="btn-teal tap-scan-btn"
              onClick={handleTapToScan}
            >
              Tap to Scan
            </button>

            <button
              type="button"
              className="btn-light upload-below-btn"
              onClick={handleUploadTrigger}
            >
              Upload Image
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="scanner-bar">
            <div className="scanner-status-group">
              <span className="status-dot" aria-hidden="true" />
              <span className="scanner-live-label">
                {capturedBill
                  ? extracting
                    ? ocrStatus || "Collecting bill data..."
                    : "Preview & Check Data"
                  : "Live Viewfinder"}
              </span>
            </div>

            <div className="scanner-top-actions">
              {torchSupported && !capturedBill && (
                <button
                  type="button"
                  className={`chip-action ${torchOn ? "is-on" : ""}`}
                  onClick={handleToggleTorch}
                >
                  {torchOn ? "Flash On" : "Flash"}
                </button>
              )}
              {!capturedBill && (
                <button
                  type="button"
                  className="chip-action"
                  onClick={() =>
                    setFacingMode((m) =>
                      m === "environment" ? "user" : "environment",
                    )
                  }
                >
                  {facingMode === "environment" ? "Back Cam" : "Front Cam"}
                </button>
              )}
              <button
                type="button"
                className="chip-action"
                onClick={handleCloseScanner}
              >
                Close
              </button>
            </div>
          </div>

          <div className="portrait-viewfinder">
            {shutterFlash && (
              <div className="shutter-flash-overlay" aria-hidden="true" />
            )}

            {!capturedBill ? (
              <>
                <video
                  ref={videoRef}
                  className={`viewfinder-video ${!cameraReady ? "is-hidden" : ""}`}
                  playsInline
                  muted
                  autoPlay
                />

                {!cameraReady && (
                  <div className="viewfinder-fallback">
                    <p>{cameraError || "Starting camera..."}</p>
                    <button
                      type="button"
                      className="btn-light sm"
                      onClick={handleUploadTrigger}
                    >
                      Upload Image
                    </button>
                  </div>
                )}

                <div className="qr-frame-layer" aria-hidden="true">
                  <div className="qr-target-box">
                    <span className="qr-corner tl" />
                    <span className="qr-corner tr" />
                    <span className="qr-corner bl" />
                    <span className="qr-corner br" />
                    <div className="qr-scan-line" />
                  </div>
                  <span className="qr-hint-text">
                    Place full bill inside frame
                  </span>
                </div>
              </>
            ) : (
              <div className="photo-preview-wrap">
                <img
                  src={capturedBill.previewUrl}
                  alt="Captured receipt preview"
                  className="viewfinder-photo"
                />
                <span className="photo-source-badge">
                  {extracting
                    ? "COLLECTING..."
                    : `${String(capturedBill.source || "camera").toUpperCase()} PREVIEW`}
                </span>
              </div>
            )}

            <canvas ref={canvasRef} className="is-hidden" />
          </div>

          {capturedBill && (
            <div className="preview-data-sheet">
              <div className="preview-sheet-head">
                <span className="preview-sheet-title">
                  Collected Data Preview
                </span>
                <span className="preview-sheet-hint">
                  {extracting ? ocrStatus : "Verify details before saving"}
                </span>
              </div>

              {duplicateMatch && !extracting && (
                <div className="scanner-soft-warning">
                  Possible duplicate bill: matches{" "}
                  <strong>{duplicateMatch.billId}</strong> on {billDate} for ₹
                  {Number(totalAmount || 0).toFixed(2)}.
                </div>
              )}

              {gstExceedsTotal && !extracting && (
                <div className="scanner-soft-warning">
                  GST amount (₹{Number(gstAmount || 0).toFixed(2)}) is higher
                  than Total amount (₹{Number(totalAmount || 0).toFixed(2)}).
                  Check OCR values.
                </div>
              )}

              <div className="preview-summary-cards">
                <div className="preview-mini-card">
                  <span>Vendor</span>
                  <strong>{vendorName || "General Store"}</strong>
                </div>
                <div className="preview-mini-card">
                  <span>Total</span>
                  <strong>₹{Number(totalAmount || 0).toFixed(2)}</strong>
                </div>
                <div className="preview-mini-card">
                  <span>Payment</span>
                  <strong>{paymentMode}</strong>
                </div>
              </div>

              <div className="extracted-grid">
                <label className="extract-field">
                  <span>Vendor / Shop</span>
                  <input
                    type="text"
                    value={vendorName}
                    disabled={extracting}
                    onChange={(e) => setVendorName(e.target.value)}
                  />
                </label>

                <label className="extract-field">
                  <span>Category</span>
                  <select
                    value={category}
                    disabled={extracting}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="extract-field">
                  <span>Payment Mode</span>
                  <select
                    value={paymentMode}
                    disabled={extracting}
                    onChange={(e) => setPaymentMode(e.target.value)}
                  >
                    {PAYMENT_MODES.map((mode) => (
                      <option key={mode} value={mode}>
                        {mode}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="extract-field">
                  <span>Bill Date</span>
                  <input
                    type="date"
                    value={billDate}
                    disabled={extracting}
                    onChange={(e) => setBillDate(e.target.value)}
                  />
                </label>

                <label className="extract-field">
                  <span>GST Amount (₹)</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={gstAmount}
                    disabled={extracting}
                    onChange={(e) => setGstAmount(e.target.value)}
                  />
                </label>

                <label className="extract-field">
                  <span>Total Amount (₹)</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={totalAmount}
                    disabled={extracting}
                    onChange={(e) => setTotalAmount(e.target.value)}
                  />
                </label>

                <label className="extract-field full-extract-col">
                  <span>Quick Note (Optional)</span>
                  <input
                    type="text"
                    placeholder="e.g. Client lunch, Highway fuel"
                    value={note}
                    disabled={extracting}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </label>
              </div>
            </div>
          )}

          <div className="scanner-bottom-bar">
            {!capturedBill ? (
              <button
                type="button"
                className="shutter-btn"
                onClick={handleSnap}
                disabled={!cameraReady || isProcessing || extracting}
                aria-label="Capture bill"
              >
                <span className="shutter-ring">
                  <span className="shutter-core" />
                </span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="btn-light"
                  onClick={handleRetake}
                  disabled={isProcessing}
                >
                  Retake
                </button>
                <button
                  type="button"
                  className="btn-teal"
                  onClick={handleSaveBill}
                  disabled={isProcessing || extracting}
                >
                  {isProcessing ? "Saving..." : "Save to Ledger"}
                </button>
              </>
            )}
          </div>
        </>
      )}
    </section>
  );
}
