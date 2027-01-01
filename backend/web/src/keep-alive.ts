const KEEP_ALIVE_DELAY_MS = 150_000; // 2.5 minutes after each completed attempt

/** Public health ping while this process is alive; an external monitor is still needed to wake a sleeping host. */
export function startKeepAlive(): () => void {
  const url = "https://e-commerce-i9co.onrender.com/api/v1/health";
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  const ping = async () => {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
      await response.body?.cancel();
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      console.info(`[keep-alive] GET ${url} -> ${response.status}`);
    } catch (error) {
      console.error("[keep-alive] health request failed:", error);
    } finally {
      if (!stopped) timer = setTimeout(ping, KEEP_ALIVE_DELAY_MS);
    }
  };
  timer = setTimeout(ping, KEEP_ALIVE_DELAY_MS);
  console.info(`[keep-alive] public health ping enabled: ${url} (2.5-minute delay)`);
  return () => { stopped = true; if (timer) clearTimeout(timer); };
}
