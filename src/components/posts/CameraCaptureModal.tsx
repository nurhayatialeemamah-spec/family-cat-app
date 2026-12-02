"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, RefreshCw, X, Sparkles } from "lucide-react";

export type CatFrameId = "none" | "cat-ears" | "polaroid" | "hearts" | "film";

interface FrameOption {
  id: CatFrameId;
  label: string;
  emoji: string;
}

const FRAME_OPTIONS: FrameOption[] = [
  { id: "none", label: "ไม่มีกรอบ", emoji: "📷" },
  { id: "cat-ears", label: "แมวเหมียว", emoji: "🐱" },
  { id: "polaroid", label: "โพลารอยด์", emoji: "🖼️" },
  { id: "hearts", label: "หัวใจ", emoji: "💖" },
  { id: "film", label: "ฟิล์ม", emoji: "🎞️" },
];

interface CameraCaptureModalProps {
  onClose: () => void;
  onCapture: (file: File) => void;
}

function drawFrameOnCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  frame: CatFrameId
) {
  if (frame === "none") return;

  if (frame === "cat-ears") {
    // Warm amber border
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = Math.round(w * 0.035);
    ctx.strokeRect(
      ctx.lineWidth / 2,
      ctx.lineWidth / 2,
      w - ctx.lineWidth,
      h - ctx.lineWidth
    );

    // Cute cat ears on top-left & top-right
    ctx.fillStyle = "#f59e0b";
    // Left ear
    ctx.beginPath();
    ctx.moveTo(w * 0.14, h * 0.02);
    ctx.lineTo(w * 0.22, h * 0.14);
    ctx.lineTo(w * 0.07, h * 0.14);
    ctx.closePath();
    ctx.fill();
    // Right ear
    ctx.beginPath();
    ctx.moveTo(w * 0.86, h * 0.02);
    ctx.lineTo(w * 0.93, h * 0.14);
    ctx.lineTo(w * 0.78, h * 0.14);
    ctx.closePath();
    ctx.fill();

    // Bottom badge
    const badgeW = w * 0.34;
    const badgeH = h * 0.09;
    const badgeX = (w - badgeW) / 2;
    const badgeY = h - badgeH - h * 0.03;
    ctx.fillStyle = "rgba(245, 158, 11, 0.92)";
    ctx.beginPath();
    ctx.roundRect(badgeX, badgeY, badgeW, badgeH, badgeH / 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = `bold ${Math.round(h * 0.042)}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("🐾 MY CATS", w / 2, badgeY + badgeH / 2);
  }

  if (frame === "polaroid") {
    const side = Math.round(w * 0.045);
    const bottom = Math.round(h * 0.16);
    ctx.fillStyle = "#ffffff";
    // Top, Left, Right, Bottom borders
    ctx.fillRect(0, 0, w, side);
    ctx.fillRect(0, 0, side, h);
    ctx.fillRect(w - side, 0, side, h);
    ctx.fillRect(0, h - bottom, w, bottom);

    ctx.fillStyle = "#78350f";
    ctx.font = `bold ${Math.round(h * 0.05)}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Meow! 🐱", w / 2, h - bottom / 2);
  }

  if (frame === "hearts") {
    ctx.strokeStyle = "#fb7185";
    ctx.lineWidth = Math.round(w * 0.035);
    ctx.strokeRect(
      ctx.lineWidth / 2,
      ctx.lineWidth / 2,
      w - ctx.lineWidth,
      h - ctx.lineWidth
    );

    ctx.font = `${Math.round(h * 0.075)}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("💖", w * 0.1, h * 0.12);
    ctx.fillText("💕", w * 0.9, h * 0.12);
    ctx.fillText("🐾", w * 0.1, h * 0.88);
    ctx.fillText("💖", w * 0.9, h * 0.88);

    ctx.fillStyle = "rgba(244, 63, 94, 0.88)";
    const pillW = w * 0.38;
    const pillH = h * 0.085;
    ctx.beginPath();
    ctx.roundRect((w - pillW) / 2, h - pillH - h * 0.03, pillW, pillH, pillH / 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = `bold ${Math.round(h * 0.04)}px sans-serif`;
    ctx.fillText("Love My Cat ♥", w / 2, h - pillH / 2 - h * 0.03);
  }

  if (frame === "film") {
    const barH = Math.round(h * 0.09);
    ctx.fillStyle = "#18181b";
    ctx.fillRect(0, 0, w, barH);
    ctx.fillRect(0, h - barH, w, barH);

    // Film sprocket holes
    ctx.fillStyle = "#f4f4f5";
    const holeW = Math.round(w * 0.035);
    const holeH = Math.round(barH * 0.45);
    const count = 10;
    const step = w / count;
    for (let i = 0; i < count; i++) {
      const x = i * step + (step - holeW) / 2;
      ctx.fillRect(x, (barH - holeH) / 2, holeW, holeH);
      ctx.fillRect(x, h - barH + (barH - holeH) / 2, holeW, holeH);
    }
  }
}

export function CameraCaptureModal({
  onClose,
  onCapture,
}: CameraCaptureModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [facingMode, setFacingMode] = useState<"environment" | "user">(
    "environment"
  );
  const [selectedFrame, setSelectedFrame] = useState<CatFrameId>("cat-ears");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;

    async function startCamera() {
      setReady(false);
      setCameraError(null);

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode },
          audio: false,
        });

        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setReady(true);
        }
      } catch {
        if (active) {
          setCameraError(
            "ไม่สามารถเปิดกล้องได้ กรุณาอนุญาตการเข้าถึงกล้องในเบราว์เซอร์"
          );
        }
      }
    }

    startCamera();

    return () => {
      active = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [facingMode]);

  function handleSnap() {
    const video = videoRef.current;
    if (!video || !ready) return;

    const vw = video.videoWidth || 1280;
    const vh = video.videoHeight || 960;

    // Crop to 4:3 aspect ratio
    const targetRatio = 4 / 3;
    let sx = 0;
    let sy = 0;
    let sw = vw;
    let sh = vh;

    if (vw / vh > targetRatio) {
      sw = Math.round(vh * targetRatio);
      sx = Math.round((vw - sw) / 2);
    } else {
      sh = Math.round(vw / targetRatio);
      sy = Math.round((vh - sh) / 2);
    }

    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 900;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.save();
    if (facingMode === "user") {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    ctx.restore();

    drawFrameOnCanvas(ctx, canvas.width, canvas.height, selectedFrame);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `cat-photo-${Date.now()}.jpg`, {
          type: "image/jpeg",
        });
        onCapture(file);
        onClose();
      },
      "image/jpeg",
      0.92
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black text-white">
      {/* Top Bar */}
      <div className="flex items-center justify-between px-4 py-3">
        <button
          type="button"
          onClick={onClose}
          aria-label="ปิดกล้อง"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-1.5 text-sm font-semibold">
          <Sparkles className="h-4 w-4 text-amber-400" />
          <span>ถ่ายรูปน้องแมว</span>
        </div>

        <button
          type="button"
          onClick={() =>
            setFacingMode((m) => (m === "environment" ? "user" : "environment"))
          }
          aria-label="สลับกล้อง"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
        >
          <RefreshCw className="h-4.5 w-4.5" />
        </button>
      </div>

      {/* Camera Viewfinder + Live Frame Overlay */}
      <div className="relative mx-auto flex w-full max-w-lg flex-1 items-center justify-center px-3">
        {cameraError ? (
          <div className="rounded-2xl bg-zinc-900 p-6 text-center text-sm text-red-300">
            {cameraError}
          </div>
        ) : (
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-zinc-900">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`h-full w-full object-cover ${
                facingMode === "user" ? "-scale-x-100" : ""
              }`}
            />

            {/* Live Frame Preview Overlays */}
            {selectedFrame === "cat-ears" && (
              <div className="pointer-events-none absolute inset-0 border-[10px] border-amber-500">
                <div className="absolute top-1 left-4 text-2xl">🐱</div>
                <div className="absolute inset-x-0 bottom-2 flex justify-center">
                  <span className="rounded-full bg-amber-500/90 px-3 py-0.5 text-xs font-bold text-white">
                    🐾 MY CATS
                  </span>
                </div>
              </div>
            )}

            {selectedFrame === "polaroid" && (
              <div className="pointer-events-none absolute inset-0 border-x-[14px] border-t-[14px] border-b-[44px] border-white">
                <div className="absolute inset-x-0 -bottom-9 text-center text-xs font-bold text-amber-900">
                  Meow! 🐱
                </div>
              </div>
            )}

            {selectedFrame === "hearts" && (
              <div className="pointer-events-none absolute inset-0 border-[10px] border-rose-400">
                <span className="absolute top-2 left-2 text-xl">💖</span>
                <span className="absolute top-2 right-2 text-xl">💕</span>
                <span className="absolute bottom-2 left-2 text-xl">🐾</span>
                <span className="absolute right-2 bottom-2 text-xl">💖</span>
                <div className="absolute inset-x-0 bottom-2 flex justify-center">
                  <span className="rounded-full bg-rose-500/90 px-3 py-0.5 text-xs font-bold text-white">
                    Love My Cat ♥
                  </span>
                </div>
              </div>
            )}

            {selectedFrame === "film" && (
              <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
                <div className="flex h-6 items-center justify-around bg-zinc-900 px-2">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <span key={i} className="h-2.5 w-3 rounded-xs bg-zinc-100" />
                  ))}
                </div>
                <div className="flex h-6 items-center justify-around bg-zinc-900 px-2">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <span key={i} className="h-2.5 w-3 rounded-xs bg-zinc-100" />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Frame Selector & Shutter Controls */}
      <div className="mx-auto w-full max-w-lg space-y-4 px-4 pt-2 pb-8">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {FRAME_OPTIONS.map((frame) => {
            const active = selectedFrame === frame.id;
            return (
              <button
                key={frame.id}
                type="button"
                onClick={() => setSelectedFrame(frame.id)}
                className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? "bg-amber-500 text-white"
                    : "bg-white/15 text-zinc-200 hover:bg-white/25"
                }`}
              >
                <span>{frame.emoji}</span>
                <span>{frame.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={handleSnap}
            disabled={!ready || Boolean(cameraError)}
            aria-label="กดถ่ายรูป"
            className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-white bg-amber-500 text-white shadow-lg transition active:scale-95 disabled:opacity-40"
          >
            <Camera className="h-7 w-7" />
          </button>
        </div>
      </div>
    </div>
  );
}
