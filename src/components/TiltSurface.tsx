import { ReactNode, useRef } from 'react';
import { useDeviceCapabilities } from '../hooks/useDeviceCapabilities';

interface TiltSurfaceProps {
  children: ReactNode;
  className?: string;
  maxTiltDeg?: number;
  spotlight?: boolean;
}

export function TiltSurface({
  children,
  className = '',
  maxTiltDeg = 5,
  spotlight = true,
}: TiltSurfaceProps) {
  const { reducedMotion, hasFinePointer, isCompactViewport } = useDeviceCapabilities();
  const cardRef = useRef<HTMLDivElement>(null);
  const spotRef = useRef<HTMLDivElement>(null);

  const interactiveEnabled = !reducedMotion && hasFinePointer && !isCompactViewport;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactiveEnabled || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const x = px / rect.width - 0.5;
    const normY = py / rect.height - 0.5;
    const rotateY = (x * maxTiltDeg * 2).toFixed(2);
    const rotateX = (-normY * maxTiltDeg * 2).toFixed(2);

    cardRef.current.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.01, 1.01, 1.01)`;

    if (spotlight && spotRef.current) {
      spotRef.current.style.opacity = '1';
      spotRef.current.style.background = `radial-gradient(360px circle at ${px}px ${py}px, rgba(255, 85, 127, 0.12), rgba(146, 114, 255, 0.06) 45%, transparent 72%)`;
    }
  };

  const handlePointerLeave = () => {
    if (!interactiveEnabled || !cardRef.current) return;
    cardRef.current.style.transform =
      'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
    if (spotlight && spotRef.current) {
      spotRef.current.style.opacity = '0';
    }
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative transition-transform duration-200 ease-out will-change-transform ${className}`}
    >
      {spotlight && interactiveEnabled && (
        <div
          ref={spotRef}
          aria-hidden="true"
          style={{ opacity: 0 }}
          className="pointer-events-none absolute inset-0 z-10 rounded-[inherit] transition-opacity duration-300"
        />
      )}
      {children}
    </div>
  );
}
