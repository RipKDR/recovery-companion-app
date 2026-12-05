const o = new Map(),
  r = new Map();
async function a(t) {
  if (o.has(t)) return o.get(t);
  try {
    const e = await fetch(`/content/steps/${t}.json`);
    if (!e.ok) return (console.warn(`Step ${t} content not found`), null);
    const n = await e.json();
    return (o.set(t, n), n);
  } catch (e) {
    return (console.error(`Failed to load step ${t} content:`, e), null);
  }
}
async function s() {
  const t = Array.from({ length: 12 }, (e, n) => a(n + 1));
  return (await Promise.all(t), o);
}
async function l(t) {
  if (r.has(t)) return r.get(t);
  try {
    const e = await fetch(`/content/worksheets/${t}.json`);
    if (!e.ok) return (console.warn(`Worksheet template ${t} not found`), null);
    const n = await e.json();
    return (r.set(t, n), n);
  } catch (e) {
    return (console.error(`Failed to load worksheet template ${t}:`, e), null);
  }
}
function c() {
  return ["demo-triggers", "demo-halt"];
}
export { a, l as b, c as g, s as l };
