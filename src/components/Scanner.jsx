import { useEffect, useRef, useState } from "react";
import { extractReceiptDetails } from "../utils/receiptExtractor";
import "./Scanner.css";

const CATEGORIES = [
  "Groceries",
  "Food",
  "Fuel",
  "Utilities",
  "Medical",
  "Shopping",
  "Travel",
  "Other",
];

const PAYMENT_MODES = ["UPI", "Cash", "Card"];

const RATIOS = [
  { id: "3/4", label: "3:4" },
  { id: "9/16", label: "9:16" },
  { id: "1/1", label: "1:1" },
];

function compressImageDataUrl(dataUrl, maxWidth = 1024, quality = 0.75) {
  return new Promise((resolve) => {
    if (!dataUrl || typeof dataUrl !== "string") {
      resolve("");
      return;
    }

    const img = new Image();
    img.onload = () => {
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const targetW = Math.max(1, Math.round(img.width * scale));
      const targetH = Math.max(1, Math.round(img.height * scale));

      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;

      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, targetW, targetH);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

export default function Scanner({
  bills = [],
  existingBills = [],
  onSaveBill,
  onCaptureBill,
  isGuestDemo = false,
  onRequireSignIn,
}) {
  const billList = bills.length > 0 ? bills : existingBills;
  const saveHandler = onSaveBill || onCaptureBill;

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const streamRef = useRef(null);

  const [mode, setMode] = useState("idle");
  const [facingMode, setFacingMode] = useState("environment");
  const [aspectRatio, setAspectRatio] = useState("3/4");
  const [torchOn, setTorchOn] = useState(false);
  const [torchSupported, setTorchSupported] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [timedOut, setTimedOut] = useState(false);
  const [shutterFlash, setShutterFlash] = useState(false);
  const [capturedImage, setCapturedImage] = useState("");
  const [captureSource, setCaptureSource] = useState("camera");
  const [scanningProgress, setScanningProgress] = useState(0);
  const [isExtracting, setIsExtracting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const [formData, setFormData] = useState({
    vendor: "",
    category: "Groceries",
    paymentMode: "UPI",
    billDate: new Date().toISOString().slice(0, 10),
    gstAmount: "0",
    totalAmount: "",
    subTotal: 0,
    note: "",
  });

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setTorchOn(false);
    setTorchSupported(false);
  };

  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, []);

  useEffect(() => {
    if (mode !== "camera") return;

    let active = true;
    setCameraError("");
    setTimedOut(false);

    const timeoutId = setTimeout(() => {
      if (active && !streamRef.current) {
        setTimedOut(true);
      }
    }, 8000);

    const startStream = async () => {
      stopCameraStream();
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 1600 },
          },
          audio: false,
        });

        if (!active) {
          mediaStream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = mediaStream;
        clearTimeout(timeoutId);
        setTimedOut(false);

        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          await videoRef.current.play();
        }

        const track = mediaStream.getVideoTracks()[0];
        const capabilities = track?.getCapabilities?.() || {};
        setTorchSupported(Boolean(capabilities.torch));
      } catch (err) {
        clearTimeout(timeoutId);
        if (active) {
          setCameraError(
            err?.message ||
              "Camera access denied or unavailable on this device.",
          );
        }
      }
    };

    startStream();

    return () => {
      active = false;
      clearTimeout(timeoutId);
    };
  }, [mode, facingMode]);

  const handleToggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()?.[0];
    if (!track || !torchSupported) return;
    const nextState = !torchOn;
    try {
      await track.applyConstraints({
        advanced: [{ torch: nextState }],
      });
      setTorchOn(nextState);
    } catch {
      setTorchOn(false);
    }
  };

  const processImageSource = async (dataUrl, sourceType) => {
    setSaveError("");
    setSaving(false);
    const compressed = await compressImageDataUrl(dataUrl, 1024, 0.75);
    setCapturedImage(compressed || dataUrl);
    setCaptureSource(sourceType);
    setMode("preview");
    setIsExtracting(true);
    setScanningProgress(10);

    try {
      const extracted = await extractReceiptDetails(
        compressed || dataUrl,
        (pct) => {
          setScanningProgress(pct);
        },
      );
      setScanningProgress(100);
      setFormData((prev) => ({
        ...prev,
        vendor: extracted?.vendor || prev.vendor || "",
        category: extracted?.category || prev.category || "Groceries",
        paymentMode: extracted?.paymentMode || prev.paymentMode || "UPI",
        billDate:
          extracted?.billDate ||
          extracted?.date ||
          new Date().toISOString().slice(0, 10),
        gstAmount:
          extracted?.gstAmount !== undefined && extracted?.gstAmount !== null
            ? String(extracted.gstAmount)
            : "0",
        totalAmount:
          extracted?.totalAmount && Number(extracted.totalAmount) > 0
            ? String(extracted.totalAmount)
            : "",
        subTotal: Number(extracted?.subTotal || 0),
      }));
    } catch {
      setScanningProgress(100);
    } finally {
      setIsExtracting(false);
    }
  };

  const handleCapturePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !video.videoWidth || !video.videoHeight) return;

    setShutterFlash(true);
    setTimeout(() => setShutterFlash(false), 180);

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const imageDataUrl = canvas.toDataURL("image/jpeg", 0.85);
    stopCameraStream();
    processImageSource(imageDataUrl, "camera");
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        stopCameraStream();
        processImageSource(reader.result, "upload");
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleRetake = () => {
    setSaveError("");
    setSaving(false);
    setCapturedImage("");
    setIsExtracting(false);
    setScanningProgress(0);
    setMode("camera");
  };

  const handleResetToIdle = () => {
    stopCameraStream();
    setSaveError("");
    setSaving(false);
    setCapturedImage("");
    setIsExtracting(false);
    setScanningProgress(0);
    setFormData({
      vendor: "",
      category: "Groceries",
      paymentMode: "UPI",
      billDate: new Date().toISOString().slice(0, 10),
      gstAmount: "0",
      totalAmount: "",
      subTotal: 0,
      note: "",
    });
    setMode("idle");
  };

  const numericGst = Number(formData.gstAmount) || 0;
  const numericTotal = Number(formData.totalAmount) || 0;
  const displaySubtotal =
    Number(formData.subTotal) > 0 &&
    Math.abs(Number(formData.subTotal) + numericGst - numericTotal) < 2
      ? Number(formData.subTotal)
      : Math.max(0, numericTotal - numericGst);

  const isDuplicate = billList.some((b) => {
    const sameVendor =
      (b.vendor || b.vendorName || "").trim().toLowerCase() ===
      formData.vendor.trim().toLowerCase();
    const sameDate = (b.date || b.billDate) === formData.billDate;
    const sameTotal = Number(b.totalAmount || b.total || 0) === numericTotal;
    return (
      formData.vendor.trim() &&
      numericTotal > 0 &&
      sameVendor &&
      sameDate &&
      sameTotal
    );
  });

  const gstExceedsTotal = numericGst > numericTotal && numericTotal > 0;

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaveError("");

    if (isGuestDemo) {
      onRequireSignIn?.();
      return;
    }

    if (!saveHandler) {
      setSaveError("Save handler is not connected.");
      return;
    }

    if (numericTotal <= 0) {
      setSaveError("Please enter a valid Total Amount greater than 0.");
      return;
    }

    setSaving(true);
    try {
      const cleanVendor = formData.vendor.trim() || "General Store";
      await saveHandler({
        vendor: cleanVendor,
        vendorName: cleanVendor,
        category: formData.category,
        paymentMode: formData.paymentMode,
        date: formData.billDate,
        billDate: formData.billDate,
        gstAmount: numericGst,
        totalAmount: numericTotal,
        total: numericTotal,
        subtotal: displaySubtotal,
        note: formData.note.trim(),
        source: captureSource,
        aspectRatio,
        image: capturedImage,
        receiptImage: capturedImage,
      });
      handleResetToIdle();
    } catch (err) {
      setSaveError(
        err?.message || "Failed to save bill. Please check your connection.",
      );
      setSaving(false);
    }
  };

  const ratioClass =
    aspectRatio === "9/16"
      ? "ratio-9-16"
      : aspectRatio === "1/1"
        ? "ratio-1-1"
        : "ratio-3-4";

  return (
    <section className="scanner-card" aria-label="Bill Scanner">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="is-hidden"
        onChange={handleFileChange}
      />
      <canvas ref={canvasRef} className="is-hidden" />

      {mode === "idle" && (
        <div className="scanner-start-stack">
          <h2 className="scanner-heading">Bill Scanner</h2>
          <p className="scanner-lead">
            Capture or upload a receipt to extract vendor, date, GST, and total
            amount.
          </p>
          <div className="scanner-cta-group">
            <button
              type="button"
              className="btn-teal"
              onClick={() => setMode("camera")}
            >
              Tap to Scan
            </button>
            <button
              type="button"
              className="btn-light"
              onClick={() => fileInputRef.current?.click()}
            >
              Upload Image
            </button>
          </div>
        </div>
      )}

      {mode !== "idle" && (
        <>
          <div className="scanner-bar">
            <div className="scanner-status-group">
              <span className="status-dot" />
              <span className="scanner-live-label">
                {mode === "camera"
                  ? "Camera Live"
                  : isExtracting
                    ? `Scanning bill text... ${scanningProgress}%`
                    : "Receipt Ready"}
              </span>
            </div>

            <div className="scanner-top-actions">
              {mode === "camera" && torchSupported && (
                <button
                  type="button"
                  className={`chip-action ${torchOn ? "is-on" : ""}`}
                  onClick={handleToggleTorch}
                >
                  Flash
                </button>
              )}
              {mode === "camera" && (
                <button
                  type="button"
                  className="chip-action"
                  onClick={() =>
                    setFacingMode((prev) =>
                      prev === "environment" ? "user" : "environment",
                    )
                  }
                >
                  Flip
                </button>
              )}
              <button
                type="button"
                className="chip-action"
                onClick={handleResetToIdle}
              >
                Close
              </button>
            </div>
          </div>

          <div
            className="ratio-selector-row"
            role="group"
            aria-label="Aspect Ratio"
          >
            {RATIOS.map((r) => (
              <button
                key={r.id}
                type="button"
                className={`ratio-chip ${aspectRatio === r.id ? "is-active" : ""}`}
                onClick={() => setAspectRatio(r.id)}
              >
                {r.label}
              </button>
            ))}
          </div>

          {timedOut && mode === "camera" && (
            <div className="timeout-alert">
              Camera taking longer than expected. Check permission or upload
              image.
            </div>
          )}

          <div className={`portrait-viewfinder ${ratioClass}`}>
            {shutterFlash && <div className="shutter-flash-overlay" />}

            {mode === "camera" && (
              <>
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  className="viewfinder-video"
                />
                {cameraError ? (
                  <div className="viewfinder-fallback">
                    <span>{cameraError}</span>
                    <button
                      type="button"
                      className="btn-light"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Upload Image Instead
                    </button>
                  </div>
                ) : (
                  <div className="qr-frame-layer">
                    <div className="qr-target-box">
                      <span className="qr-corner tl" />
                      <span className="qr-corner tr" />
                      <span className="qr-corner bl" />
                      <span className="qr-corner br" />
                    </div>
                    <span className="qr-hint-text">
                      Align bill inside frame and tap shutter
                    </span>
                  </div>
                )}
              </>
            )}

            {mode === "preview" && (
              <div className="photo-preview-wrap">
                <span className="photo-source-badge">
                  {captureSource === "upload" ? "UPLOADED" : "CAPTURED"}
                </span>
                {capturedImage ? (
                  <img
                    src={capturedImage}
                    alt="Captured receipt"
                    className="viewfinder-photo"
                  />
                ) : (
                  <div className="viewfinder-fallback">
                    <span>No preview image available</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {mode === "camera" && (
            <div className="scanner-bottom-bar">
              <button
                type="button"
                className="shutter-btn"
                aria-label="Capture bill photo"
                disabled={Boolean(cameraError)}
                onClick={handleCapturePhoto}
              >
                <span className="shutter-ring">
                  <span className="shutter-core" />
                </span>
              </button>
            </div>
          )}

          {mode === "preview" && (
            <form className="preview-data-sheet" onSubmit={handleSave}>
              <div className="preview-sheet-head">
                <span className="preview-sheet-title">
                  Collected Data Preview
                </span>
                <span className="preview-sheet-hint">
                  {isExtracting
                    ? `Scanning bill text... ${scanningProgress}%`
                    : "Review and edit fields before saving"}
                </span>
              </div>

              {saveError && (
                <div className="scanner-soft-warning">{saveError}</div>
              )}

              {isDuplicate && (
                <div className="scanner-soft-warning">
                  Possible duplicate bill found for this vendor, date, and
                  amount.
                </div>
              )}

              {gstExceedsTotal && (
                <div className="scanner-soft-warning">
                  GST amount is higher than the total amount.
                </div>
              )}

              <div className="preview-summary-cards">
                <div className="preview-mini-card">
                  <span>Subtotal</span>
                  <strong>₹{displaySubtotal.toFixed(2)}</strong>
                </div>
                <div className="preview-mini-card">
                  <span>GST</span>
                  <strong>₹{numericGst.toFixed(2)}</strong>
                </div>
                <div className="preview-mini-card">
                  <span>Total</span>
                  <strong>₹{numericTotal.toFixed(2)}</strong>
                </div>
              </div>

              <div className="extracted-grid">
                <label className="extract-field full-extract-col">
                  <span>Vendor / Shop</span>
                  <input
                    type="text"
                    value={formData.vendor}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        vendor: e.target.value,
                      }))
                    }
                    placeholder="Enter shop or vendor name"
                  />
                </label>

                <label className="extract-field">
                  <span>Category</span>
                  <select
                    value={formData.category}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        category: e.target.value,
                      }))
                    }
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
                    value={formData.paymentMode}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        paymentMode: e.target.value,
                      }))
                    }
                  >
                    {PAYMENT_MODES.map((pay) => (
                      <option key={pay} value={pay}>
                        {pay}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="extract-field">
                  <span>Bill Date</span>
                  <input
                    type="date"
                    value={formData.billDate}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        billDate: e.target.value,
                      }))
                    }
                  />
                </label>

                <label className="extract-field">
                  <span>GST Amount (₹)</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.gstAmount}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        gstAmount: e.target.value,
                      }))
                    }
                  />
                </label>

                <label className="extract-field full-extract-col">
                  <span>Total Amount (₹)</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={formData.totalAmount}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        totalAmount: e.target.value,
                      }))
                    }
                    placeholder="0.00"
                  />
                </label>

                <label className="extract-field full-extract-col">
                  <span>Quick Note (Optional)</span>
                  <input
                    type="text"
                    value={formData.note}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, note: e.target.value }))
                    }
                    placeholder="e.g. Client lunch, Highway fuel"
                  />
                </label>
              </div>

              <div className="scanner-bottom-bar is-preview-bar">
                <button
                  type="button"
                  className="btn-light"
                  onClick={handleRetake}
                  disabled={saving}
                >
                  Retake
                </button>
                <button type="submit" className="btn-teal" disabled={saving}>
                  {saving ? "Saving..." : "Save to Ledger"}
                </button>
              </div>
            </form>
          )}
        </>
      )}
    </section>
  );
}
