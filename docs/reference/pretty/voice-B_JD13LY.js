import { c as h } from "./index-BvL1uxkl.js";
/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */ const w = h("Pause", [
  ["rect", { x: "14", y: "4", width: "4", height: "16", rx: "1", key: "zuxfzm" }],
  ["rect", { x: "6", y: "4", width: "4", height: "16", rx: "1", key: "1okwgv" }],
]);
/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */ const f = h("Volume2", [
  [
    "path",
    {
      d: "M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z",
      key: "uqj9uw",
    },
  ],
  ["path", { d: "M16 9a5 5 0 0 1 0 6", key: "1q6k2b" }],
  ["path", { d: "M19.364 18.364a9 9 0 0 0 0-12.728", key: "ijwkga" }],
]);
/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */ const y = h("VolumeX", [
  [
    "path",
    {
      d: "M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z",
      key: "uqj9uw",
    },
  ],
  ["line", { x1: "22", x2: "16", y1: "9", y2: "15", key: "1ewh16" }],
  ["line", { x1: "16", x2: "22", y1: "9", y2: "15", key: "5ykzw1" }],
]);
function l() {
  return "webkitSpeechRecognition" in window || "SpeechRecognition" in window;
}
function g() {
  return "MediaRecorder" in window && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
}
function k(r, o, c, s) {
  if (!l()) return (o("Speech recognition not supported in this browser"), () => {});
  const e = window,
    u = e.SpeechRecognition || e.webkitSpeechRecognition;
  if (!u) return (o("Speech recognition not available"), () => {});
  const i = new u();
  return (
    (i.continuous = !0),
    (i.interimResults = !0),
    (i.lang = "en-US"),
    (i.onresult = (n) => {
      for (let t = n.resultIndex; t < n.results.length; t++) {
        const d = n.results[t],
          a = d[0];
        r({ transcript: a.transcript, isFinal: d.isFinal, confidence: a.confidence });
      }
    }),
    (i.onerror = (n) => {
      o(n.error || "Speech recognition error");
    }),
    (i.onend = () => {
      c();
    }),
    i.start(),
    () => {
      try {
        i.stop();
      } catch {}
    }
  );
}
async function R(r, o, c = 300) {
  if (!g()) return (o("Audio recording not supported in this browser"), () => {});
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: !0 }),
      e = new MediaRecorder(s),
      u = [],
      i = Date.now();
    ((e.ondataavailable = (t) => {
      t.data.size > 0 && u.push(t.data);
    }),
      (e.onstop = async () => {
        const t = new Blob(u, { type: e.mimeType }),
          d = (Date.now() - i) / 1e3,
          a = new FileReader();
        ((a.onloadend = () => {
          const p = a.result;
          r({ audioData: p, duration: d, mimeType: e.mimeType });
        }),
          (a.onerror = () => {
            o("Failed to convert audio to base64");
          }),
          a.readAsDataURL(t),
          s.getTracks().forEach((p) => p.stop()));
      }),
      (e.onerror = () => {
        (o("Audio recording error"), s.getTracks().forEach((t) => t.stop()));
      }),
      e.start());
    const n = setTimeout(() => {
      e.state === "recording" && e.stop();
    }, c * 1e3);
    return () => {
      (clearTimeout(n), e.state === "recording" ? e.stop() : s.getTracks().forEach((t) => t.stop()));
    };
  } catch {
    return (o("Failed to access microphone. Please grant permission."), () => {});
  }
}
function S(r) {
  const o = Math.floor(r / 60),
    c = Math.floor(r % 60);
  return `${o}:${c.toString().padStart(2, "0")}`;
}
export { w as P, y as V, f as a, g as b, R as c, S as f, l as i, k as s };
