async function y(r, n) {
  const t = new TextEncoder(),
    e = await crypto.subtle.importKey("raw", t.encode(r), { name: "PBKDF2" }, !1, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: n, iterations: 1e5, hash: "SHA-256" },
    e,
    { name: "AES-GCM", length: 256 },
    !1,
    ["encrypt", "decrypt"],
  );
}
function i(r) {
  const n = new Uint8Array(r);
  let t = "";
  for (let e = 0; e < n.length; e++) t += String.fromCharCode(n[e]);
  return btoa(t);
}
function l(r) {
  const n = atob(r),
    t = new Uint8Array(n.length);
  for (let e = 0; e < n.length; e++) t[e] = n.charCodeAt(e);
  return t;
}
async function p(r, n) {
  try {
    const t = crypto.getRandomValues(new Uint8Array(16)),
      e = crypto.getRandomValues(new Uint8Array(12)),
      o = await y(n, t),
      a = new TextEncoder(),
      c = await crypto.subtle.encrypt({ name: "AES-GCM", iv: e }, o, a.encode(r)),
      s = { version: 1, salt: i(t), iv: i(e), data: i(c) };
    return JSON.stringify(s);
  } catch (t) {
    throw (console.error("Encryption failed:", t), new Error("Failed to encrypt data"));
  }
}
async function u(r, n) {
  try {
    const t = JSON.parse(r),
      e = l(t.salt),
      o = l(t.iv),
      a = l(t.data),
      c = await y(n, e),
      s = await crypto.subtle.decrypt({ name: "AES-GCM", iv: o }, c, a);
    return new TextDecoder().decode(s);
  } catch (t) {
    throw (console.error("Decryption failed:", t), new Error("Failed to decrypt data. Check your passphrase."));
  }
}
function w(r) {
  const n = JSON.stringify(r, null, 2),
    t = new Blob([n], { type: "application/json" }),
    e = URL.createObjectURL(t),
    o = document.createElement("a");
  ((o.href = e),
    (o.download = `recovery-companion-backup-${new Date().toISOString().split("T")[0]}.json`),
    o.click(),
    URL.revokeObjectURL(e));
}
async function b(r, n) {
  try {
    const t = JSON.stringify(r),
      e = await p(t, n),
      o = new Blob([e], { type: "application/octet-stream" }),
      a = URL.createObjectURL(o),
      c = document.createElement("a");
    ((c.href = a),
      (c.download = `recovery-companion-backup-${new Date().toISOString().split("T")[0]}.enc`),
      c.click(),
      URL.revokeObjectURL(a));
  } catch (t) {
    throw (console.error("Export failed:", t), new Error("Failed to create encrypted backup"));
  }
}
function f(r, n) {
  const t = { step: r, exportedAt: new Date().toISOString(), answers: n },
    e = JSON.stringify(t, null, 2),
    o = new Blob([e], { type: "application/json" }),
    a = URL.createObjectURL(o),
    c = document.createElement("a");
  ((c.href = a),
    (c.download = `step-${r}-answers-${new Date().toISOString().split("T")[0]}.json`),
    c.click(),
    URL.revokeObjectURL(a));
}
export { w as a, b, u as d, f as e };
