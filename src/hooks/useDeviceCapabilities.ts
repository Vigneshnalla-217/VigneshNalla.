import { useEffect, useState } from 'react';
import { getNetworkSaveData, safeMatchMedia } from '../utils/safeBrowser';

export interface DeviceCapabilities {
  reducedMotion: boolean;
  hasFinePointer: boolean;
  isCompactViewport: boolean;
  saveData: boolean;
  isLowSpec: boolean;
}

function readCapabilities(): DeviceCapabilities {
  if (typeof window === 'undefined') {
    return {
      reducedMotion: false,
      hasFinePointer: true,
      isCompactViewport: false,
      saveData: false,
      isLowSpec: false,
    };
  }

  const reducedMotion = Boolean(safeMatchMedia('(prefers-reduced-motion: reduce)')?.matches);
  const hasFinePointer = Boolean(safeMatchMedia('(pointer: fine)')?.matches);
  const isCompactViewport = window.innerWidth < 768;
  const saveData = getNetworkSaveData();

  let isLowSpec = saveData;
  try {
    const nav = navigator as Navigator & { deviceMemory?: number };
    const mem = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : 8;
    const cores = typeof navigator.hardwareConcurrency === 'number' ? navigator.hardwareConcurrency : 4;
    if (mem <= 2 || cores <= 2) isLowSpec = true;
  } catch {
    // Ignore restricted navigator properties
  }

  return { reducedMotion, hasFinePointer, isCompactViewport, saveData, isLowSpec };
}

export function useDeviceCapabilities(): DeviceCapabilities {
  const [capabilities, setCapabilities] = useState<DeviceCapabilities>(readCapabilities);

  useEffect(() => {
    const motionQuery = safeMatchMedia('(prefers-reduced-motion: reduce)');
    const pointerQuery = safeMatchMedia('(pointer: fine)');

    const update = () => setCapabilities(readCapabilities());
    update();

    motionQuery?.addEventListener?.('change', update);
    pointerQuery?.addEventListener?.('change', update);
    window.addEventListener('resize', update, { passive: true });

    return () => {
      motionQuery?.removeEventListener?.('change', update);
      pointerQuery?.removeEventListener?.('change', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return capabilities;
}
