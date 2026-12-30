const KEEP_ALIVE_DELAY_MS = 150_000; // 2.5 minutes after each completed attempt

/** Self-ping while this process is alive; an external monitor is needed to wake a sleeping host. */
export function startKeepAlive(port: number): () => void {
  const url = `http://127.0.0.1:${port}/api/v1/health`;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  const ping = async () => {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
      await response.body?.cancel();
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      console.info(`[keep-alive] GET /api/v1/health -> ${response.status}`);
    } catch (error) {
      console.error("[keep-alive] health request failed:", error);
    } finally {
      if (!stopped) timer = setTimeout(ping, KEEP_ALIVE_DELAY_MS);
    }
  };
  timer = setTimeout(ping, KEEP_ALIVE_DELAY_MS);
  console.info("[keep-alive] recursive health ping enabled (2.5-minute delay)");
  return () => { stopped = true; if (timer) clearTimeout(timer); };
}
