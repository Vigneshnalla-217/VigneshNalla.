export function safeStorageGet(storage: 'local' | 'session', key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const target = storage === 'local' ? window.localStorage : window.sessionStorage;
    return target.getItem(key);
  } catch {
    return null;
  }
}

export function safeStorageSet(storage: 'local' | 'session', key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    const target = storage === 'local' ? window.localStorage : window.sessionStorage;
    target.setItem(key, value);
  } catch {
    // Ignore storage quota or blocked third-party iframe storage errors
  }
}

export function safeMatchMedia(query: string): MediaQueryList | null {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return null;
  }
  try {
    return window.matchMedia(query);
  } catch {
    return null;
  }
}

export function probeWebGLSupport(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return false;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const gpu = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL));
      if (/SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu)) {
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return false;
      }
    }
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function getNetworkSaveData(): boolean {
  if (typeof navigator === 'undefined') return false;
  try {
    const nav = navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    };
    return Boolean(nav.connection?.saveData);
  } catch {
    return false;
  }
}

export function isCapable3DDevice(): boolean {
  if (typeof navigator === 'undefined' || typeof window === 'undefined') return false;
  try {
    if (getNetworkSaveData()) return false;
    const nav = navigator as Navigator & { deviceMemory?: number };
    const memory = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : 8;
    const cores = typeof navigator.hardwareConcurrency === 'number' ? navigator.hardwareConcurrency : 4;
    if (memory < 2 || cores < 2) return false;
    return probeWebGLSupport();
  } catch {
    return false;
  }
}
