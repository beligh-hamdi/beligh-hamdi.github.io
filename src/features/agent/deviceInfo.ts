export interface DeviceInfo {
  /** GPU name from the WebGPU adapter, when the browser reports it. */
  gpu: string | null;
  /** Logical CPU cores. */
  cores: number | null;
  /** Approximate device memory in GB (the browser rounds and caps it). */
  deviceMemoryGb: number | null;
  /** Bytes used by this page's JavaScript heap (Chrome only). */
  jsHeapBytes: number | null;
  /** Bytes used by the whole page including WebAssembly, when the browser can measure it. */
  pageMemoryBytes: number | null;
}

interface GpuAdapterInfo {
  vendor?: string;
  architecture?: string;
  device?: string;
  description?: string;
}

/**
 * Reads what the browser exposes about the device. Browsers do not report live CPU or GPU load,
 * so only static hardware facts and memory numbers are available.
 */
export async function readDeviceInfo(): Promise<DeviceInfo> {
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    gpu?: { requestAdapter: () => Promise<{ info?: GpuAdapterInfo } | null> };
  };
  let gpu: string | null = null;
  try {
    const info = (await nav.gpu?.requestAdapter())?.info;
    const parts = [info?.vendor, info?.architecture, info?.description || info?.device].filter(Boolean);
    gpu = parts.length ? parts.join(' ') : null;
  } catch {
    gpu = null;
  }

  const perf = performance as Performance & {
    memory?: { usedJSHeapSize?: number };
    measureUserAgentSpecificMemory?: () => Promise<{ bytes: number }>;
  };
  let pageMemoryBytes: number | null = null;
  if (window.crossOriginIsolated && perf.measureUserAgentSpecificMemory) {
    try {
      pageMemoryBytes = (await perf.measureUserAgentSpecificMemory()).bytes;
    } catch {
      pageMemoryBytes = null;
    }
  }

  return {
    gpu,
    cores: nav.hardwareConcurrency || null,
    deviceMemoryGb: nav.deviceMemory ?? null,
    jsHeapBytes: perf.memory?.usedJSHeapSize ?? null,
    pageMemoryBytes,
  };
}
