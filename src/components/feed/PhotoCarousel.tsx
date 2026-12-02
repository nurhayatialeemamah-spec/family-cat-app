"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { PostPhoto } from "@/types/database";

export function PhotoCarousel({ photos }: { photos: PostPhoto[] }) {
  const [index, setIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const touchStartX = useRef<number | null>(null);

  if (photos.length === 0) return null;

  const current = photos[index] ?? photos[0];
  const hasMultiple = photos.length > 1;
  const isVideo = current.media_type === "video";

  function prev() {
    setIndex((i) => (i === 0 ? photos.length - 1 : i - 1));
  }

  function next() {
    setIndex((i) => (i === photos.length - 1 ? 0 : i + 1));
  }

  function handleTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  }

  function handleTouchEnd(e: React.TouchEvent) {
    if (!hasMultiple || touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 40) {
      if (delta < 0) next();
      else prev();
    }
  }

  return (
    <>
      <div
        className="relative overflow-hidden bg-ms-cream/25"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {isVideo ? (
          <video
            src={current.public_url}
            controls
            playsInline
            preload="metadata"
            className="max-h-[75vh] w-full bg-black object-contain"
          />
        ) : (
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            className="block w-full focus:outline-none"
            aria-label="ดูรูปขนาดเต็ม"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={current.public_url}
              alt={`ช่วงเวลาดีๆ ${index + 1}`}
              loading="lazy"
              className="mx-auto max-h-[75vh] w-full object-contain transition duration-300"
            />
          </button>
        )}

        {hasMultiple && (
          <>
            <span className="pointer-events-none absolute top-3 right-3 rounded-full bg-black/60 px-2.5 py-0.5 text-xs font-medium text-white backdrop-blur-xs">
              {index + 1} / {photos.length}
            </span>

            <button
              type="button"
              onClick={prev}
              aria-label="ก่อนหน้า"
              className="absolute top-1/2 left-2.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-xs transition hover:bg-black/65"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={next}
              aria-label="ถัดไป"
              className="absolute top-1/2 right-2.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-xs transition hover:bg-black/65"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            <div className="pointer-events-none absolute inset-x-0 bottom-2.5 flex justify-center gap-1.5">
              {photos.map((p, i) => (
                <span
                  key={p.id}
                  className={`h-1.5 rounded-full transition-all ${
                    i === index ? "w-4 bg-white" : "w-1.5 bg-white/60"
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {lightboxOpen && !isVideo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 p-4"
          onClick={() => setLightboxOpen(false)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="ปิดรูปภาพ"
            className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>

          <div
            className="relative flex max-h-[88vh] max-w-4xl items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={current.public_url}
              alt={`ช่วงเวลาดีๆ ${index + 1}`}
              className="max-h-[88vh] w-auto rounded-xl object-contain"
            />
            {hasMultiple && (
              <>
                <button
                  type="button"
                  onClick={prev}
                  aria-label="ก่อนหน้า"
                  className="absolute left-2 flex h-10 w-10 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/75"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={next}
                  aria-label="ถัดไป"
                  className="absolute right-2 flex h-10 w-10 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/75"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
