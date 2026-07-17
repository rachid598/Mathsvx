import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";

interface QrScannerProps {
  /** Appelé pour chaque QR décodé (déjà dédoublonné sur 3 s). */
  onDecode: (text: string) => void;
}

/**
 * Scanner QR par caméra arrière, basé sur jsQR (pur JS : fonctionne sur
 * iOS/Android/desktop, hors-ligne, sans dépendre de l'API BarcodeDetector
 * encore inégalement supportée). Boucle rAF : une frame vidéo → canvas →
 * décodage. Un même code n'est pas re-livré pendant 3 s pour éviter les
 * scans en rafale quand l'élève garde son téléphone devant la caméra.
 */
export function QrScanner({ onDecode }: QrScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let active = true;
    let stream: MediaStream | null = null;
    let rafId = 0;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    let lastText = "";
    let lastAt = 0;

    const tick = () => {
      if (!active) return;
      if (ctx && video.readyState >= HTMLMediaElement.HAVE_ENOUGH_DATA) {
        // Décode sur une frame réduite : largement suffisant pour un QR
        // plein écran et 4× moins de pixels à balayer par frame.
        const scale = Math.min(1, 640 / video.videoWidth);
        canvas.width = Math.round(video.videoWidth * scale);
        canvas.height = Math.round(video.videoHeight * scale);
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(image.data, image.width, image.height, {
          inversionAttempts: "dontInvert",
        });
        if (code && code.data) {
          const now = Date.now();
          if (code.data !== lastText || now - lastAt > 3000) {
            lastText = code.data;
            lastAt = now;
            onDecode(code.data);
          }
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment" } })
      .then((s) => {
        if (!active) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        video.srcObject = s;
        void video.play();
        rafId = requestAnimationFrame(tick);
      })
      .catch(() => {
        setError(
          "Impossible d'accéder à la caméra. Vérifie que l'autorisation est accordée dans les réglages du navigateur.",
        );
      });

    return () => {
      active = false;
      cancelAnimationFrame(rafId);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [onDecode]);

  if (error) {
    return (
      <div className="flex aspect-square items-center justify-center rounded-lg border border-danger-500/40 bg-slate-900 p-6 text-center text-sm text-slate-300">
        {error}
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-lg bg-black">
      <video
        ref={videoRef}
        playsInline
        muted
        className="aspect-square w-full object-cover"
        aria-label="Flux caméra pour scanner les QR codes"
      />
      {/* Viseur */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="size-3/5 rounded-xl border-2 border-white/70 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
      </div>
    </div>
  );
}
