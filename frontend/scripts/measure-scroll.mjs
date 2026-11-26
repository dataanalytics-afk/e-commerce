import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve, sep } from "node:path";

const chromePath = process.env.CHROME_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const target = process.argv[2] || "http://localhost:3100/";
const profile = await mkdtemp(join(tmpdir(), "oltimo-scroll-"));
if (!resolve(profile).startsWith(`${resolve(tmpdir())}${sep}`)) throw new Error("Chrome profile escaped temporary directory");
const chrome = spawn(chromePath, ["--headless=new", "--no-sandbox", "--disable-gpu", "--remote-debugging-port=0", `--user-data-dir=${profile}`, target], { stdio: "ignore", windowsHide: true });
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
let socket;
try {
  let port;
  for (let i = 0; i < 60; i++) {
    try { port = Number((await readFile(join(profile, "DevToolsActivePort"), "utf8")).split("\n")[0]); break; }
    catch { await wait(250); }
  }
  if (!port) throw new Error("Chrome debugging port did not open");
  const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const page = pages.find(item => item.type === "page");
  if (!page) throw new Error("Chrome did not open a page");
  socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.addEventListener("open", resolve, { once: true }); socket.addEventListener("error", reject, { once: true }); });
  let id = 0;
  const pending = new Map();
  socket.addEventListener("message", event => {
    const message = JSON.parse(event.data);
    if (!message.id) return;
    const task = pending.get(message.id);
    if (!task) return;
    pending.delete(message.id);
    if (message.error) task.reject(new Error(message.error.message));
    else task.resolve(message.result);
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const nextId = ++id;
    pending.set(nextId, { resolve, reject });
    socket.send(JSON.stringify({ id: nextId, method, params }));
  });
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await send("Page.navigate", { url: target });
  await wait(4000);
  const expression = `new Promise(async resolve => {
    document.documentElement.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
    await new Promise(done => setTimeout(done, 500));
    const intervals = [];
    let last = performance.now();
    for (let i = 0; i < 180; i++) {
      await new Promise(requestAnimationFrame);
      const now = performance.now();
      intervals.push(now - last);
      last = now;
      window.scrollBy(0, 28);
    }
    resolve({ intervals, distance: window.scrollY });
  })`;
  const result = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  const { intervals, distance } = result.result.value;
  const slowFrames = intervals.filter(value => value > 20).length;
  const missed60HzFrames = intervals.reduce((total, value) => total + Math.max(0, Math.round(value / 16.67) - 1), 0);
  console.log(JSON.stringify({ url: target, sampledFrames: intervals.length, scrollDistancePx: distance, slowFramesOver20ms: slowFrames, estimatedMissed60HzFrames: missed60HzFrames, p95IntervalMs: [...intervals].sort((a, b) => a - b)[Math.floor(intervals.length * .95)] }));
} finally {
  socket?.close();
  const exited = chrome.exitCode !== null ? Promise.resolve() : new Promise(resolve => chrome.once("exit", resolve));
  chrome.kill();
  await Promise.race([exited, wait(3000)]);
  for (let i = 0; i < 5; i++) {
    try { await rm(profile, { recursive: true, force: true }); break; }
    catch (error) { if (i === 4) throw error; await wait(500); }
  }
}
