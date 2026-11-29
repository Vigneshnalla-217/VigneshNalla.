import { useEffect, useRef, useState } from 'react';
import { Camera, RefreshCcw, X } from 'lucide-react';
import { useDeviceCapabilities } from '../hooks/useDeviceCapabilities';

interface Props {
  onCapture: (file: File) => void;
  onClose: () => void;
}

export default function CameraCaptureModal({ onCapture, onClose }: Props) {
  const { reducedMotion } = useDeviceCapabilities();
  const modalRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facing, setFacing] = useState<'environment' | 'user'>('environment');
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    streamRef.current?.getTracks().forEach((t) => t.stop());

    if (
      typeof window !== 'undefined' &&
      !window.isSecureContext &&
      window.location.hostname !== 'localhost' &&
      window.location.hostname !== '127.0.0.1'
    ) {
      setError('Camera requires HTTPS or localhost. Use "Attach file" instead.');
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera is not supported in this browser. Use "Attach file" instead.');
      return;
    }

    setError('');
    navigator.mediaDevices
      .getUserMedia({
        video: {
          facingMode: facing,
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const name = err instanceof Error ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setError(
            'Camera permission was denied. Allow camera access in your browser settings or use "Attach file".'
          );
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setError('No camera was found on this device. Use "Attach file" instead.');
        } else {
          setError(
            'Camera blocked or unavailable. Allow camera access (HTTPS required) or use "Attach file".'
          );
        }
      });

    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [facing]);

  // Trap keyboard focus inside modal and close on Escape
  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 20);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }

      if (e.key !== 'Tab' || !modalRef.current) return;
      const focusable = Array.from(
        modalRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first || !modalRef.current.contains(document.activeElement)) {
          e.preventDefault();
          last.focus();
        }
      } else if (
        document.activeElement === last ||
        !modalRef.current.contains(document.activeElement)
      ) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown, true);
      previousFocus?.focus?.();
    };
  }, [onClose]);

  const snap = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth || !v.videoHeight) return;
    const c = document.createElement('canvas');
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(v, 0, 0);
    c.toBlob(
      (b) => {
        if (b) {
          onCapture(new File([b], `camera-${Date.now()}.jpg`, { type: 'image/jpeg' }));
        }
      },
      'image/jpeg',
      0.92
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Camera"
      onClick={onClose}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
    >
      <div
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-canvas)] text-[var(--vn-ink)] shadow-2xl ${
          reducedMotion ? '' : 'transition-opacity duration-150'
        }`}
      >
        <div className="flex items-center justify-between border-b border-[var(--vn-border)] px-4 py-3">
          <span className="font-display text-sm font-semibold">Take a photo</span>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close camera"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--vn-border)] text-[var(--vn-muted)] hover:border-[#FF557F]/60 hover:text-[var(--vn-ink)] focus-visible:outline-2 focus-visible:outline-[#FF557F]"
          >
            <X size={18} />
          </button>
        </div>
        {error ? (
          <div className="p-6 text-sm leading-relaxed text-[#FF557F]">{error}</div>
        ) : (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="aspect-video w-full bg-black object-cover"
          />
        )}
        <div className="flex items-center justify-center gap-4 border-t border-[var(--vn-border)] p-4">
          <button
            type="button"
            onClick={() => setFacing((f) => (f === 'user' ? 'environment' : 'user'))}
            aria-label="Switch camera"
            title="Switch camera"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--vn-border)] bg-[var(--vn-surface)] text-[var(--vn-ink)] hover:border-[#9272FF]/60 focus-visible:outline-2 focus-visible:outline-[#9272FF]"
          >
            <RefreshCcw size={18} />
          </button>
          <button
            type="button"
            onClick={snap}
            disabled={!!error}
            aria-label="Capture"
            title="Capture photo"
            className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-r from-[#FF557F] to-[#9272FF] text-[#09070D] shadow-lg hover:brightness-110 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF557F]"
          >
            <Camera size={22} />
          </button>
        </div>
      </div>
    </div>
  );
}
