var ve = Object.defineProperty;
var Ne = (o, s, a) => (s in o ? ve(o, s, { enumerable: !0, configurable: !0, writable: !0, value: a }) : (o[s] = a));
var z = (o, s, a) => Ne(o, typeof s != "symbol" ? s + "" : s, a);
import { j as e } from "./vendor-ui-BH4o8ZjN.js";
import {
  c as B,
  f as x,
  u as h,
  t as be,
  v as we,
  e as G,
  C as y,
  l as v,
  m as N,
  b,
  p as k,
  s as ke,
  F as Ce,
  r as Ie,
  D as V,
  g as _,
  h as X,
  i as Z,
  j as ee,
  k as te,
} from "./index-BvL1uxkl.js";
import { L as n } from "./label-Cvz-UdO1.js";
import { I as p } from "./input-BzWLhMD6.js";
import { S as l } from "./switch-C-NudicW.js";
import { S as L } from "./separator-B1vVGEja.js";
import { T as Me, a as Re, b as D, c as E } from "./tabs-F8CV-DYV.js";
import { A as se, a as ie, b as ae } from "./alert-Bm-IntSK.js";
import { D as Te, a as Se, b as De, e as q } from "./dropdown-menu-CZtIg_Kx.js";
import { r as u } from "./vendor-react-DDFP909V.js";
import { M as ne } from "./moon-CPzMxr4r.js";
import { d as Ee, a as Ae, b as Fe } from "./export-BSqySDGF.js";
import { f as Pe } from "./time-lf_g_ixL.js";
import { B as re } from "./bell-CxoK1Qg6.js";
import { S as Le } from "./shield-DG7ZwDmj.js";
import { U as qe } from "./user-BBCfHR9p.js";
import { T as oe } from "./triangle-alert-DH-KhEXD.js";
import { L as He } from "./lock-t-Q_W7CS.js";
import "./vendor-utils-BCmzG2VI.js";
import "./vendor-animations-Bl0yB18n.js";
import "./chevron-right-COgSQvRD.js";
import "./check-wcA01S1z.js";
import "./circle-C2eXnEwe.js";
/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */ const Be = B("Monitor", [
  ["rect", { width: "20", height: "14", x: "2", y: "3", rx: "2", key: "48i651" }],
  ["line", { x1: "8", x2: "16", y1: "21", y2: "21", key: "1svkeh" }],
  ["line", { x1: "12", x2: "12", y1: "17", y2: "21", key: "vw1qmm" }],
]);
/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */ const ce = B("Sun", [
  ["circle", { cx: "12", cy: "12", r: "4", key: "4exip2" }],
  ["path", { d: "M12 2v2", key: "tus03m" }],
  ["path", { d: "M12 20v2", key: "1lh1kg" }],
  ["path", { d: "m4.93 4.93 1.41 1.41", key: "149t6j" }],
  ["path", { d: "m17.66 17.66 1.41 1.41", key: "ptbguv" }],
  ["path", { d: "M2 12h2", key: "1t8f8n" }],
  ["path", { d: "M20 12h2", key: "1q8mjw" }],
  ["path", { d: "m6.34 17.66-1.41 1.41", key: "1m8zz5" }],
  ["path", { d: "m19.07 4.93-1.41 1.41", key: "1shlcs" }],
]);
/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */ const Oe = B("Upload", [
  ["path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4", key: "ih7n3h" }],
  ["polyline", { points: "17 8 12 3 7 8", key: "t8dd8p" }],
  ["line", { x1: "12", x2: "12", y1: "3", y2: "15", key: "widbto" }],
]);
function We() {
  const [o, s] = u.useState("system");
  u.useEffect(() => {
    const r = localStorage.getItem("theme");
    r ? (s(r), a(r)) : a("system");
  }, []);
  const a = (r) => {
      const c = document.documentElement;
      if (r === "system") {
        const m = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
        c.classList.toggle("dark", m === "dark");
      } else c.classList.toggle("dark", r === "dark");
    },
    i = (r) => {
      (s(r), localStorage.setItem("theme", r), a(r));
    };
  return e.jsxs(Te, {
    children: [
      e.jsx(Se, {
        asChild: !0,
        children: e.jsxs(x, {
          variant: "outline",
          size: "icon",
          "data-testid": "theme-toggle",
          "aria-label": "Toggle theme",
          children: [
            e.jsx(ce, { className: "h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" }),
            e.jsx(ne, { className: "absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" }),
          ],
        }),
      }),
      e.jsxs(De, {
        align: "end",
        children: [
          e.jsxs(q, {
            onClick: () => i("light"),
            "data-testid": "theme-light",
            children: [e.jsx(ce, { className: "mr-2 h-4 w-4" }), "Light"],
          }),
          e.jsxs(q, {
            onClick: () => i("dark"),
            "data-testid": "theme-dark",
            children: [e.jsx(ne, { className: "mr-2 h-4 w-4" }), "Dark"],
          }),
          e.jsxs(q, {
            onClick: () => i("system"),
            "data-testid": "theme-system",
            children: [e.jsx(Be, { className: "mr-2 h-4 w-4" }), "System"],
          }),
        ],
      }),
    ],
  });
}
async function Ue(o) {
  return new Promise((s, a) => {
    const i = new FileReader();
    ((i.onload = (r) => {
      var c;
      try {
        const m = (c = r.target) == null ? void 0 : c.result,
          g = JSON.parse(m);
        s(g);
      } catch {
        a(new Error("Invalid JSON file"));
      }
    }),
      (i.onerror = () => a(new Error("Failed to read file"))),
      i.readAsText(o));
  });
}
async function $e(o, s) {
  return new Promise((a, i) => {
    const r = new FileReader();
    ((r.onload = async (c) => {
      var m;
      try {
        const g = (m = c.target) == null ? void 0 : m.result,
          F = await Ee(g, s),
          C = JSON.parse(F);
        a(C);
      } catch {
        i(new Error("Failed to decrypt file. Check your passphrase."));
      }
    }),
      (r.onerror = () => i(new Error("Failed to read file"))),
      r.readAsText(o));
  });
}
function Qe(o) {
  return !(
    typeof o != "object" ||
    o === null ||
    ("version" in o && typeof o.version != "number") ||
    ("profile" in o && o.profile !== void 0 && (typeof o.profile != "object" || !o.profile.cleanDate))
  );
}
const w = class w {
  constructor() {}
  static getInstance() {
    return (w.instance || (w.instance = new w()), w.instance);
  }
  async requestPermission() {
    return "Notification" in window
      ? await Notification.requestPermission()
      : (console.warn("Notifications not supported"), "denied");
  }
  async scheduleNotifications(s) {
    !s.enabled ||
      s.permission !== "granted" ||
      ("serviceWorker" in navigator &&
        navigator.serviceWorker.controller &&
        navigator.serviceWorker.controller.postMessage({ type: "SCHEDULE_NOTIFICATIONS", settings: s }));
  }
  async clearNotifications() {
    "serviceWorker" in navigator &&
      navigator.serviceWorker.controller &&
      navigator.serviceWorker.controller.postMessage({ type: "CLEAR_NOTIFICATIONS" });
  }
  async showMilestoneNotification(s, a, i) {
    if (!("Notification" in window) || Notification.permission !== "granted" || this.isQuietHours(i)) return;
    const r = await navigator.serviceWorker.ready,
      c = {
        body: a,
        icon: "/favicon.png",
        badge: "/favicon.png",
        tag: "milestone",
        vibrate: [200, 100, 200],
        data: { type: "milestone" },
        actions: [
          { action: "celebrate", title: "Celebrate!" },
          { action: "later", title: "Later" },
        ],
      };
    r.showNotification(`🎉 ${s}!`, c);
  }
  async showStreakReminder(s, a) {
    if (!("Notification" in window) || Notification.permission !== "granted" || this.isQuietHours(a)) return;
    const r = new Date().getHours();
    if (r < 20 || r >= 23) return;
    const c = await navigator.serviceWorker.ready,
      m = {
        body: `Don't forget to ${s} today to maintain your streak`,
        icon: "/favicon.png",
        badge: "/favicon.png",
        tag: "streak-reminder",
        data: { type: "streak-reminder", streakType: s },
        actions: [
          { action: "open", title: "Open App" },
          { action: "dismiss", title: "Dismiss" },
        ],
      };
    c.showNotification("Keep your streak going! 🔥", m);
  }
  async scheduleMeetingReminder(s, a, i) {
    i.meetingReminders.enabled &&
      (!("Notification" in window) ||
        Notification.permission !== "granted" ||
        ("serviceWorker" in navigator &&
          navigator.serviceWorker.controller &&
          navigator.serviceWorker.controller.postMessage({
            type: "SCHEDULE_MEETING_REMINDER",
            meeting: { id: s.id, name: s.name, dayOfWeek: s.dayOfWeek, time: s.time, reminderMinutesBefore: a },
            settings: i.meetingReminders,
            quietHours: i.quietHours,
          })));
  }
  async cancelMeetingReminder(s) {
    "serviceWorker" in navigator &&
      navigator.serviceWorker.controller &&
      navigator.serviceWorker.controller.postMessage({ type: "CANCEL_MEETING_REMINDER", meetingId: s });
  }
  async showMeetingReminder(s, a, i) {
    if (
      !("Notification" in window) ||
      Notification.permission !== "granted" ||
      (i.meetingReminders.respectQuietHours && this.isQuietHours(i))
    )
      return;
    const r = await navigator.serviceWorker.ready,
      c = s.location ? `${s.location.city}, ${s.location.state || s.location.country}` : "Online meeting",
      m = {
        body: `${s.name} starts ${a === 0 ? "now" : `in ${a} minute${a !== 1 ? "s" : ""}`}. ${c}`,
        icon: "/favicon.png",
        badge: "/favicon.png",
        tag: `meeting-reminder-${s.id}`,
        data: { type: "meeting-reminder", meetingId: s.id, meetingName: s.name },
        actions: [
          { action: "open", title: "Open" },
          { action: "directions", title: "Directions" },
          { action: "dismiss", title: "Dismiss" },
        ],
      };
    r.showNotification(`Meeting Reminder: ${s.name}`, m);
  }
  isQuietHours(s) {
    if (!s.quietHours.enabled) return !1;
    const a = new Date(),
      i = `${a.getHours().toString().padStart(2, "0")}:${a.getMinutes().toString().padStart(2, "0")}`,
      { start: r, end: c } = s.quietHours;
    return r > c ? i >= r || i <= c : i >= r && i <= c;
  }
};
z(w, "instance");
let H = w;
const A = H.getInstance();
function xt() {
  const o = h((t) => t.profile),
    s = h((t) => t.settings),
    a = h((t) => t.updateSettings),
    i = h((t) => t.updateNotificationSettings),
    r = h((t) => t.enableNotifications),
    c = h((t) => t.disableNotifications),
    m = h((t) => t.updateNotificationPermission),
    g = h((t) => t.exportData),
    F = h((t) => t.importData),
    C = h((t) => t.bmltApiRoot),
    O = h((t) => t.bmltApiKey),
    le = h((t) => t.setBMLTConfig),
    [de, M] = u.useState(!1),
    [me, R] = u.useState(!1),
    [j, T] = u.useState(""),
    [W, U] = u.useState(""),
    [S, $] = u.useState(null),
    [Q, J] = u.useState(!1),
    [P, he] = u.useState(C || ""),
    [K, pe] = u.useState(O || ""),
    ue = u.useRef(null),
    { toast: d } = be(),
    xe = () => {
      const t = g();
      (Ae(t), d({ title: "Export successful", description: "Your data has been exported as JSON." }));
    },
    fe = async () => {
      if (j !== W) {
        d({
          title: "Passphrases do not match",
          description: "Please ensure both passphrases are identical.",
          variant: "destructive",
        });
        return;
      }
      if (j.length < 8) {
        d({ title: "Passphrase too short", description: "Please use at least 8 characters.", variant: "destructive" });
        return;
      }
      try {
        const t = g();
        (await Fe(t, j),
          d({ title: "Encrypted backup created", description: "Your data has been encrypted and exported." }),
          M(!1),
          T(""),
          U(""));
      } catch {
        d({ title: "Export failed", description: "Failed to create encrypted backup.", variant: "destructive" });
      }
    },
    ge = async () => {
      if (S)
        try {
          let t;
          if (Q) {
            if (!j) {
              d({
                title: "Passphrase required",
                description: "Please enter the passphrase for this backup.",
                variant: "destructive",
              });
              return;
            }
            t = await $e(S, j);
          } else t = await Ue(S);
          if (!Qe(t)) throw new Error("Invalid data format");
          (F(t),
            d({ title: "Import successful", description: "Your data has been imported and merged." }),
            R(!1),
            $(null),
            T(""),
            J(!1));
        } catch (t) {
          const f = t instanceof Error ? t.message : "Failed to import data.";
          d({ title: "Import failed", description: f, variant: "destructive" });
        }
    },
    je = async () => {
      try {
        const t = await A.requestPermission();
        (m(t),
          t === "granted"
            ? (r(),
              await A.scheduleNotifications(s.notifications),
              d({ title: "Notifications enabled", description: "You will receive reminders based on your settings." }))
            : d({
                title: "Permission denied",
                description: "Please enable notifications in your browser settings.",
                variant: "destructive",
              }));
      } catch {
        d({ title: "Error", description: "Failed to enable notifications.", variant: "destructive" });
      }
    },
    ye = async () => {
      (c(),
        await A.clearNotifications(),
        d({ title: "Notifications disabled", description: "You will no longer receive notifications." }));
    },
    Y = async (t, f) => {
      const I = s.notifications[t];
      (i({ [t]: { ...I, time: f } }),
        s.notifications.enabled && (await A.scheduleNotifications({ ...s.notifications, [t]: { ...I, time: f } })));
    };
  return e.jsxs("div", {
    className: "max-w-4xl mx-auto px-6 pb-8 sm:pb-12 pt-8",
    children: [
      e.jsxs("header", {
        className: "mb-8",
        children: [
          e.jsx("h1", { className: "text-3xl font-semibold text-foreground mb-2", children: "Settings" }),
          e.jsx("p", { className: "text-base text-muted-foreground", children: "Manage your preferences and data" }),
        ],
      }),
      e.jsxs(Me, {
        defaultValue: "general",
        className: "space-y-6",
        "data-testid": "tabs-settings",
        children: [
          e.jsxs(Re, {
            className: "grid w-full grid-cols-4",
            children: [
              e.jsxs(D, {
                value: "general",
                "data-testid": "tab-general",
                children: [
                  e.jsx(we, { className: "h-4 w-4 mr-2" }),
                  e.jsx("span", { className: "hidden sm:inline", children: "General" }),
                ],
              }),
              e.jsxs(D, {
                value: "notifications",
                "data-testid": "tab-notifications",
                children: [
                  e.jsx(re, { className: "h-4 w-4 mr-2" }),
                  e.jsx("span", { className: "hidden sm:inline", children: "Notifications" }),
                ],
              }),
              e.jsxs(D, {
                value: "analytics",
                "data-testid": "tab-analytics",
                children: [
                  e.jsx(G, { className: "h-4 w-4 mr-2" }),
                  e.jsx("span", { className: "hidden sm:inline", children: "Analytics" }),
                ],
              }),
              e.jsxs(D, {
                value: "privacy",
                "data-testid": "tab-privacy",
                children: [
                  e.jsx(Le, { className: "h-4 w-4 mr-2" }),
                  e.jsx("span", { className: "hidden sm:inline", children: "Privacy" }),
                ],
              }),
            ],
          }),
          e.jsxs(E, {
            value: "general",
            className: "space-y-6",
            children: [
              e.jsxs(y, {
                children: [
                  e.jsx(v, {
                    children: e.jsxs("div", {
                      className: "flex items-center gap-3",
                      children: [e.jsx(qe, { className: "h-5 w-5 text-primary" }), e.jsx(N, { children: "Profile" })],
                    }),
                  }),
                  e.jsxs(b, {
                    className: "space-y-4",
                    children: [
                      e.jsxs("div", {
                        children: [
                          e.jsx(n, { className: "text-sm text-muted-foreground", children: "Name" }),
                          e.jsx("p", {
                            className: "text-base font-medium",
                            children: (o == null ? void 0 : o.name) || "Not set",
                          }),
                        ],
                      }),
                      (o == null ? void 0 : o.cleanDate) &&
                        e.jsxs("div", {
                          children: [
                            e.jsx(n, { className: "text-sm text-muted-foreground", children: "Clean Date" }),
                            e.jsx("p", {
                              className: "text-base font-medium",
                              children: Pe(o.cleanDate, o.timezone, { weekday: void 0, hour: void 0, minute: void 0 }),
                            }),
                          ],
                        }),
                      e.jsx(x, {
                        variant: "outline",
                        className: "w-full",
                        "data-testid": "button-edit-profile",
                        children: "Edit Profile",
                      }),
                    ],
                  }),
                ],
              }),
              e.jsxs(y, {
                children: [
                  e.jsxs(v, {
                    children: [
                      e.jsx(N, { children: "Appearance" }),
                      e.jsx(k, { children: "Customize how the app looks" }),
                    ],
                  }),
                  e.jsxs(b, {
                    className: "space-y-6",
                    children: [
                      e.jsxs("div", {
                        className: "flex items-center justify-between",
                        children: [
                          e.jsxs("div", {
                            className: "space-y-0.5",
                            children: [
                              e.jsx(n, { children: "Theme" }),
                              e.jsx("p", {
                                className: "text-sm text-muted-foreground",
                                children: "Light, dark, or system",
                              }),
                            ],
                          }),
                          e.jsx(We, {}),
                        ],
                      }),
                      e.jsxs("div", {
                        className: "flex items-center justify-between",
                        children: [
                          e.jsxs("div", {
                            className: "space-y-0.5",
                            children: [
                              e.jsx(n, { htmlFor: "high-contrast", children: "High Contrast" }),
                              e.jsx("p", {
                                className: "text-sm text-muted-foreground",
                                children: "Increase visual contrast",
                              }),
                            ],
                          }),
                          e.jsx(l, {
                            id: "high-contrast",
                            checked: s.highContrast,
                            onCheckedChange: (t) => a({ highContrast: t }),
                            "data-testid": "switch-high-contrast",
                          }),
                        ],
                      }),
                      e.jsxs("div", {
                        className: "flex items-center justify-between",
                        children: [
                          e.jsxs("div", {
                            className: "space-y-0.5",
                            children: [
                              e.jsx(n, { htmlFor: "reduced-motion", children: "Reduced Motion" }),
                              e.jsx("p", {
                                className: "text-sm text-muted-foreground",
                                children: "Minimize animations",
                              }),
                            ],
                          }),
                          e.jsx(l, {
                            id: "reduced-motion",
                            checked: s.reducedMotion,
                            onCheckedChange: (t) => a({ reducedMotion: t }),
                            "data-testid": "switch-reduced-motion",
                          }),
                        ],
                      }),
                      e.jsxs("div", {
                        className: "flex items-center justify-between",
                        children: [
                          e.jsxs("div", {
                            className: "space-y-0.5",
                            children: [
                              e.jsx(n, { htmlFor: "voice-recording", children: "Voice Recording" }),
                              e.jsx("p", {
                                className: "text-sm text-muted-foreground",
                                children: "Enable audio recording in journal (stored locally)",
                              }),
                            ],
                          }),
                          e.jsx(l, {
                            id: "voice-recording",
                            checked: s.enableVoiceRecording,
                            onCheckedChange: (t) => a({ enableVoiceRecording: t }),
                            "data-testid": "switch-voice-recording",
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
          e.jsxs(E, {
            value: "notifications",
            className: "space-y-6",
            children: [
              e.jsxs(y, {
                children: [
                  e.jsxs(v, {
                    children: [
                      e.jsxs("div", {
                        className: "flex items-center gap-3",
                        children: [
                          e.jsx(re, { className: "h-5 w-5 text-primary" }),
                          e.jsx(N, { children: "Notifications" }),
                        ],
                      }),
                      e.jsx(k, { children: "Manage reminders and alerts" }),
                    ],
                  }),
                  e.jsxs(b, {
                    className: "space-y-6",
                    children: [
                      e.jsxs("div", {
                        className: "flex items-center justify-between",
                        children: [
                          e.jsxs("div", {
                            className: "space-y-0.5",
                            children: [
                              e.jsx(n, { htmlFor: "notifications-enabled", children: "Enable Notifications" }),
                              e.jsx("p", {
                                className: "text-sm text-muted-foreground",
                                children:
                                  s.notifications.permission === "granted"
                                    ? "Get helpful reminders and alerts"
                                    : s.notifications.permission === "denied"
                                      ? "Blocked - please enable in browser settings"
                                      : "Request permission to show notifications",
                              }),
                            ],
                          }),
                          e.jsx(l, {
                            id: "notifications-enabled",
                            checked: s.notifications.enabled,
                            onCheckedChange: async (t) => {
                              t ? await je() : await ye();
                            },
                            disabled: s.notifications.permission === "denied",
                            "data-testid": "switch-notifications-enabled",
                          }),
                        ],
                      }),
                      s.notifications.enabled &&
                        e.jsxs(e.Fragment, {
                          children: [
                            e.jsxs("div", {
                              className: "space-y-2 pt-2 border-t",
                              children: [
                                e.jsxs("div", {
                                  className: "flex items-center justify-between",
                                  children: [
                                    e.jsx(n, { htmlFor: "morning-checkin", children: "Morning Check-in" }),
                                    e.jsx(l, {
                                      id: "morning-checkin",
                                      checked: s.notifications.morningCheckIn.enabled,
                                      onCheckedChange: (t) =>
                                        i({ morningCheckIn: { ...s.notifications.morningCheckIn, enabled: t } }),
                                      "data-testid": "switch-morning-checkin",
                                    }),
                                  ],
                                }),
                                s.notifications.morningCheckIn.enabled &&
                                  e.jsxs("div", {
                                    className: "flex items-center gap-2",
                                    children: [
                                      e.jsx(n, {
                                        htmlFor: "morning-time",
                                        className: "text-sm text-muted-foreground",
                                        children: "Time:",
                                      }),
                                      e.jsx(p, {
                                        id: "morning-time",
                                        type: "time",
                                        value: s.notifications.morningCheckIn.time,
                                        onChange: (t) => Y("morningCheckIn", t.target.value),
                                        className: "w-32",
                                        "data-testid": "input-morning-time",
                                      }),
                                    ],
                                  }),
                              ],
                            }),
                            e.jsxs("div", {
                              className: "space-y-2 pt-2 border-t",
                              children: [
                                e.jsxs("div", {
                                  className: "flex items-center justify-between",
                                  children: [
                                    e.jsx(n, { htmlFor: "evening-reflection", children: "Evening Reflection" }),
                                    e.jsx(l, {
                                      id: "evening-reflection",
                                      checked: s.notifications.eveningReflection.enabled,
                                      onCheckedChange: (t) =>
                                        i({ eveningReflection: { ...s.notifications.eveningReflection, enabled: t } }),
                                      "data-testid": "switch-evening-reflection",
                                    }),
                                  ],
                                }),
                                s.notifications.eveningReflection.enabled &&
                                  e.jsxs("div", {
                                    className: "flex items-center gap-2",
                                    children: [
                                      e.jsx(n, {
                                        htmlFor: "evening-time",
                                        className: "text-sm text-muted-foreground",
                                        children: "Time:",
                                      }),
                                      e.jsx(p, {
                                        id: "evening-time",
                                        type: "time",
                                        value: s.notifications.eveningReflection.time,
                                        onChange: (t) => Y("eveningReflection", t.target.value),
                                        className: "w-32",
                                        "data-testid": "input-evening-time",
                                      }),
                                    ],
                                  }),
                              ],
                            }),
                            e.jsxs("div", {
                              className: "space-y-3 pt-2 border-t",
                              children: [
                                e.jsxs("div", {
                                  className: "flex items-center justify-between",
                                  children: [
                                    e.jsxs("div", {
                                      className: "space-y-0.5",
                                      children: [
                                        e.jsx(n, { htmlFor: "milestone-alerts", children: "Milestone Alerts" }),
                                        e.jsx("p", {
                                          className: "text-sm text-muted-foreground",
                                          children: "Celebrate achievements",
                                        }),
                                      ],
                                    }),
                                    e.jsx(l, {
                                      id: "milestone-alerts",
                                      checked: s.notifications.milestoneAlerts,
                                      onCheckedChange: (t) => i({ milestoneAlerts: t }),
                                      "data-testid": "switch-milestone-alerts",
                                    }),
                                  ],
                                }),
                                e.jsxs("div", {
                                  className: "flex items-center justify-between",
                                  children: [
                                    e.jsxs("div", {
                                      className: "space-y-0.5",
                                      children: [
                                        e.jsx(n, { htmlFor: "streak-reminders", children: "Streak Reminders" }),
                                        e.jsx("p", {
                                          className: "text-sm text-muted-foreground",
                                          children: "Maintain your habits",
                                        }),
                                      ],
                                    }),
                                    e.jsx(l, {
                                      id: "streak-reminders",
                                      checked: s.notifications.streakReminders,
                                      onCheckedChange: (t) => i({ streakReminders: t }),
                                      "data-testid": "switch-streak-reminders",
                                    }),
                                  ],
                                }),
                              ],
                            }),
                            e.jsxs("div", {
                              className: "space-y-2 pt-2 border-t",
                              children: [
                                e.jsxs("div", {
                                  className: "flex items-center justify-between",
                                  children: [
                                    e.jsxs("div", {
                                      className: "space-y-0.5",
                                      children: [
                                        e.jsx(n, { htmlFor: "quiet-hours", children: "Quiet Hours" }),
                                        e.jsx("p", {
                                          className: "text-sm text-muted-foreground",
                                          children: "No notifications during these times",
                                        }),
                                      ],
                                    }),
                                    e.jsx(l, {
                                      id: "quiet-hours",
                                      checked: s.notifications.quietHours.enabled,
                                      onCheckedChange: (t) =>
                                        i({ quietHours: { ...s.notifications.quietHours, enabled: t } }),
                                      "data-testid": "switch-quiet-hours",
                                    }),
                                  ],
                                }),
                                s.notifications.quietHours.enabled &&
                                  e.jsxs("div", {
                                    className: "flex items-center gap-3",
                                    children: [
                                      e.jsxs("div", {
                                        className: "flex items-center gap-2",
                                        children: [
                                          e.jsx(n, {
                                            htmlFor: "quiet-start",
                                            className: "text-sm text-muted-foreground",
                                            children: "From:",
                                          }),
                                          e.jsx(p, {
                                            id: "quiet-start",
                                            type: "time",
                                            value: s.notifications.quietHours.start,
                                            onChange: (t) =>
                                              i({
                                                quietHours: { ...s.notifications.quietHours, start: t.target.value },
                                              }),
                                            className: "w-32",
                                            "data-testid": "input-quiet-start",
                                          }),
                                        ],
                                      }),
                                      e.jsxs("div", {
                                        className: "flex items-center gap-2",
                                        children: [
                                          e.jsx(n, {
                                            htmlFor: "quiet-end",
                                            className: "text-sm text-muted-foreground",
                                            children: "To:",
                                          }),
                                          e.jsx(p, {
                                            id: "quiet-end",
                                            type: "time",
                                            value: s.notifications.quietHours.end,
                                            onChange: (t) =>
                                              i({ quietHours: { ...s.notifications.quietHours, end: t.target.value } }),
                                            className: "w-32",
                                            "data-testid": "input-quiet-end",
                                          }),
                                        ],
                                      }),
                                    ],
                                  }),
                              ],
                            }),
                          ],
                        }),
                      e.jsx(L, {}),
                      e.jsxs("div", {
                        className: "space-y-4",
                        children: [
                          e.jsxs("div", {
                            className: "flex items-center justify-between",
                            children: [
                              e.jsxs("div", {
                                className: "space-y-0.5",
                                children: [
                                  e.jsx(n, { htmlFor: "meeting-reminders-enabled", children: "Meeting Reminders" }),
                                  e.jsx("p", {
                                    className: "text-sm text-muted-foreground",
                                    children: "Get notified before your favorite meetings",
                                  }),
                                ],
                              }),
                              e.jsx(l, {
                                id: "meeting-reminders-enabled",
                                checked: s.notifications.meetingReminders.enabled,
                                onCheckedChange: (t) =>
                                  i({ meetingReminders: { ...s.notifications.meetingReminders, enabled: t } }),
                                "data-testid": "switch-meeting-reminders-enabled",
                              }),
                            ],
                          }),
                          s.notifications.meetingReminders.enabled &&
                            e.jsxs("div", {
                              className: "space-y-4 pl-6 border-l-2",
                              children: [
                                e.jsxs("div", {
                                  className: "flex items-center justify-between",
                                  children: [
                                    e.jsx(n, {
                                      htmlFor: "respect-quiet-hours-meetings",
                                      children: "Respect Quiet Hours",
                                    }),
                                    e.jsx(l, {
                                      id: "respect-quiet-hours-meetings",
                                      checked: s.notifications.meetingReminders.respectQuietHours,
                                      onCheckedChange: (t) =>
                                        i({
                                          meetingReminders: {
                                            ...s.notifications.meetingReminders,
                                            respectQuietHours: t,
                                          },
                                        }),
                                    }),
                                  ],
                                }),
                                e.jsxs("div", {
                                  className: "space-y-2",
                                  children: [
                                    e.jsx(n, { children: "Default Reminder Times" }),
                                    e.jsxs("p", {
                                      className: "text-sm text-muted-foreground",
                                      children: [
                                        "Available reminder times: ",
                                        s.notifications.meetingReminders.minutesBefore.join(", "),
                                        " minutes before",
                                      ],
                                    }),
                                  ],
                                }),
                              ],
                            }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
              e.jsxs(y, {
                children: [
                  e.jsx(v, {
                    children: e.jsxs("div", {
                      className: "flex items-center gap-3",
                      children: [
                        e.jsx(ke, { className: "h-5 w-5 text-primary" }),
                        e.jsxs("div", {
                          children: [
                            e.jsx(N, { children: "Meeting Finder (BMLT)" }),
                            e.jsx(k, { children: "Configure BMLT API for NA meeting search" }),
                          ],
                        }),
                      ],
                    }),
                  }),
                  e.jsxs(b, {
                    className: "space-y-4",
                    children: [
                      e.jsxs(se, {
                        children: [
                          e.jsx(oe, { className: "h-4 w-4" }),
                          e.jsx(ie, { children: "BMLT API Setup" }),
                          e.jsxs(ae, {
                            className: "mt-2",
                            children: [
                              e.jsx("p", {
                                className: "mb-2",
                                children:
                                  "To use the meeting finder, you need to provide your BMLT (Basic Meeting List Tool) API root URL.",
                              }),
                              e.jsx("p", {
                                className: "mb-2",
                                children: e.jsx("strong", { children: "How to get your BMLT API root:" }),
                              }),
                              e.jsxs("ol", {
                                className: "list-decimal list-inside space-y-1 text-sm",
                                children: [
                                  e.jsx("li", { children: "Contact your local NA service body or area" }),
                                  e.jsx("li", { children: "Ask for the BMLT server URL for your region" }),
                                  e.jsx("li", {
                                    children: "Enter the root URL below (e.g., https://bmlt.example.com)",
                                  }),
                                ],
                              }),
                              e.jsx("p", {
                                className: "mt-2 text-xs text-muted-foreground",
                                children:
                                  "Some BMLT servers may require an API key. Check with your service body if searches fail.",
                              }),
                            ],
                          }),
                        ],
                      }),
                      e.jsxs("div", {
                        className: "space-y-4",
                        children: [
                          e.jsxs("div", {
                            className: "space-y-2",
                            children: [
                              e.jsxs(n, {
                                htmlFor: "bmlt-api-root",
                                children: [
                                  "BMLT API Root URL ",
                                  e.jsx("span", { className: "text-muted-foreground", children: "(required)" }),
                                ],
                              }),
                              e.jsx(p, {
                                id: "bmlt-api-root",
                                type: "url",
                                placeholder: "https://bmlt.example.com",
                                value: P,
                                onChange: (t) => he(t.target.value),
                                "data-testid": "input-bmlt-api-root",
                              }),
                              e.jsx("p", {
                                className: "text-xs text-muted-foreground",
                                children: "The root URL of your BMLT server (without trailing slash)",
                              }),
                            ],
                          }),
                          e.jsxs("div", {
                            className: "space-y-2",
                            children: [
                              e.jsxs(n, {
                                htmlFor: "bmlt-api-key",
                                children: [
                                  "API Key ",
                                  e.jsx("span", { className: "text-muted-foreground", children: "(optional)" }),
                                ],
                              }),
                              e.jsx(p, {
                                id: "bmlt-api-key",
                                type: "password",
                                placeholder: "Enter API key if required",
                                value: K,
                                onChange: (t) => pe(t.target.value),
                                "data-testid": "input-bmlt-api-key",
                              }),
                              e.jsx("p", {
                                className: "text-xs text-muted-foreground",
                                children: "Some BMLT servers require an API key for access",
                              }),
                            ],
                          }),
                          e.jsx(x, {
                            onClick: () => {
                              if (!P.trim()) {
                                d({
                                  title: "API root required",
                                  description: "Please enter a BMLT API root URL",
                                  variant: "destructive",
                                });
                                return;
                              }
                              (le(P.trim(), K.trim() || void 0),
                                d({
                                  title: "BMLT configuration saved",
                                  description: "Your BMLT API settings have been saved",
                                }));
                            },
                            "data-testid": "button-save-bmlt-config",
                            children: "Save BMLT Configuration",
                          }),
                          C &&
                            e.jsxs("div", {
                              className: "p-3 bg-muted rounded-lg",
                              children: [
                                e.jsx("p", {
                                  className: "text-sm font-medium mb-1",
                                  children: "Current Configuration",
                                }),
                                e.jsxs("p", {
                                  className: "text-xs text-muted-foreground",
                                  children: [
                                    "Root: ",
                                    C,
                                    O && e.jsx("span", { className: "ml-2", children: "• API Key: ••••••••" }),
                                  ],
                                }),
                              ],
                            }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
          e.jsx(E, {
            value: "analytics",
            className: "space-y-6",
            children: e.jsxs(y, {
              children: [
                e.jsxs(v, {
                  children: [
                    e.jsxs("div", {
                      className: "flex items-center gap-3",
                      children: [
                        e.jsx(G, { className: "h-5 w-5 text-primary" }),
                        e.jsx(N, { children: "Usage Analytics" }),
                      ],
                    }),
                    e.jsx(k, { children: "Privacy-first insights (stored locally only)" }),
                  ],
                }),
                e.jsxs(b, {
                  className: "space-y-6",
                  children: [
                    e.jsxs("div", {
                      className: "flex items-center justify-between",
                      children: [
                        e.jsxs("div", {
                          className: "space-y-0.5",
                          children: [
                            e.jsx(n, { htmlFor: "analytics-enabled", children: "Enable Analytics" }),
                            e.jsx("p", {
                              className: "text-sm text-muted-foreground",
                              children: "Track your usage patterns (never sent to servers)",
                            }),
                          ],
                        }),
                        e.jsx(l, {
                          id: "analytics-enabled",
                          checked: s.analytics.enabled,
                          onCheckedChange: (t) => a({ analytics: { ...s.analytics, enabled: t } }),
                          "data-testid": "switch-analytics-enabled",
                        }),
                      ],
                    }),
                    s.analytics.enabled &&
                      e.jsxs(e.Fragment, {
                        children: [
                          e.jsx(L, {}),
                          e.jsxs("div", {
                            className: "flex items-center justify-between",
                            children: [
                              e.jsxs("div", {
                                className: "space-y-0.5",
                                children: [
                                  e.jsx(n, { htmlFor: "usage-data", children: "Collect Usage Data" }),
                                  e.jsx("p", {
                                    className: "text-sm text-muted-foreground",
                                    children: "Track feature usage and activity",
                                  }),
                                ],
                              }),
                              e.jsx(l, {
                                id: "usage-data",
                                checked: s.analytics.collectUsageData,
                                onCheckedChange: (t) => a({ analytics: { ...s.analytics, collectUsageData: t } }),
                                "data-testid": "switch-usage-data",
                              }),
                            ],
                          }),
                          e.jsxs("div", {
                            className: "flex items-center justify-between",
                            children: [
                              e.jsxs("div", {
                                className: "space-y-0.5",
                                children: [
                                  e.jsx(n, { htmlFor: "performance-data", children: "Collect Performance Data" }),
                                  e.jsx("p", {
                                    className: "text-sm text-muted-foreground",
                                    children: "Track app performance metrics",
                                  }),
                                ],
                              }),
                              e.jsx(l, {
                                id: "performance-data",
                                checked: s.analytics.collectPerformanceData,
                                onCheckedChange: (t) => a({ analytics: { ...s.analytics, collectPerformanceData: t } }),
                                "data-testid": "switch-performance-data",
                              }),
                            ],
                          }),
                          e.jsxs("div", {
                            className: "space-y-2",
                            children: [
                              e.jsx(n, { htmlFor: "retention-days", children: "Data Retention (days)" }),
                              e.jsxs("div", {
                                className: "flex items-center gap-4",
                                children: [
                                  e.jsx(p, {
                                    id: "retention-days",
                                    type: "number",
                                    min: "7",
                                    max: "365",
                                    value: s.analytics.retentionDays,
                                    onChange: (t) =>
                                      a({
                                        analytics: { ...s.analytics, retentionDays: parseInt(t.target.value) || 90 },
                                      }),
                                    className: "w-24",
                                    "data-testid": "input-retention-days",
                                  }),
                                  e.jsx("p", {
                                    className: "text-sm text-muted-foreground",
                                    children: "Delete analytics data older than this",
                                  }),
                                ],
                              }),
                            ],
                          }),
                          e.jsx(L, {}),
                          e.jsxs("div", {
                            className: "rounded-lg bg-muted p-4 space-y-2",
                            children: [
                              e.jsx("p", { className: "text-sm font-medium", children: "Privacy Guarantee" }),
                              e.jsx("p", {
                                className: "text-xs text-muted-foreground",
                                children:
                                  "All analytics data is stored locally on your device. Nothing is ever sent to external servers. You can view and export all collected data on the Usage Insights page.",
                              }),
                            ],
                          }),
                        ],
                      }),
                  ],
                }),
              ],
            }),
          }),
          e.jsxs(E, {
            value: "privacy",
            className: "space-y-6",
            children: [
              e.jsxs(y, {
                children: [
                  e.jsxs(v, {
                    children: [
                      e.jsxs("div", {
                        className: "flex items-center gap-3",
                        children: [
                          e.jsx(Ce, { className: "h-5 w-5 text-primary" }),
                          e.jsx(N, { children: "Data Management" }),
                        ],
                      }),
                      e.jsx(k, { children: "Export, import, and backup your data" }),
                    ],
                  }),
                  e.jsxs(b, {
                    className: "space-y-3",
                    children: [
                      e.jsxs(x, {
                        variant: "outline",
                        className: "w-full justify-start gap-3",
                        onClick: xe,
                        "data-testid": "button-export",
                        children: [e.jsx(Ie, { className: "h-4 w-4" }), "Export Data (JSON)"],
                      }),
                      e.jsxs(x, {
                        variant: "outline",
                        className: "w-full justify-start gap-3",
                        onClick: () => R(!0),
                        "data-testid": "button-import",
                        children: [e.jsx(Oe, { className: "h-4 w-4" }), "Import Data"],
                      }),
                      e.jsxs(x, {
                        variant: "outline",
                        className: "w-full justify-start gap-3",
                        onClick: () => M(!0),
                        "data-testid": "button-backup",
                        children: [e.jsx(He, { className: "h-4 w-4" }), "Create Encrypted Backup"],
                      }),
                    ],
                  }),
                ],
              }),
              e.jsxs(y, {
                className: "border-muted",
                children: [
                  e.jsxs(v, {
                    children: [
                      e.jsx(N, { children: "Cloud Sync (Beta)" }),
                      e.jsx(k, { children: "Sync your data across devices (feature coming soon)" }),
                    ],
                  }),
                  e.jsx(b, {
                    children: e.jsxs("div", {
                      className: "flex items-center justify-between",
                      children: [
                        e.jsx(n, { htmlFor: "cloud-sync", children: "Enable Cloud Sync" }),
                        e.jsx(l, {
                          id: "cloud-sync",
                          checked: s.cloudSync,
                          disabled: !0,
                          "data-testid": "switch-cloud-sync",
                        }),
                      ],
                    }),
                  }),
                ],
              }),
              e.jsxs("div", {
                className: "text-center text-sm text-muted-foreground pt-4",
                children: [
                  e.jsx("p", { children: "Recovery Companion v1.0.0" }),
                  e.jsx("p", { className: "mt-1", children: "Privacy-first • Offline-capable • Open source" }),
                ],
              }),
            ],
          }),
        ],
      }),
      e.jsx(V, {
        open: de,
        onOpenChange: M,
        children: e.jsxs(_, {
          children: [
            e.jsxs(X, {
              children: [
                e.jsx(Z, { children: "Create Encrypted Backup" }),
                e.jsx(ee, { children: "Protect your backup with a passphrase" }),
              ],
            }),
            e.jsxs(se, {
              variant: "destructive",
              children: [
                e.jsx(oe, { className: "h-4 w-4" }),
                e.jsx(ie, { children: "Important Warning" }),
                e.jsx(ae, {
                  children:
                    "If you lose your passphrase, you will NOT be able to recover this backup. Write it down and store it safely.",
                }),
              ],
            }),
            e.jsxs("div", {
              className: "space-y-4 py-4",
              children: [
                e.jsxs("div", {
                  className: "space-y-2",
                  children: [
                    e.jsx(n, { htmlFor: "passphrase", children: "Passphrase" }),
                    e.jsx(p, {
                      id: "passphrase",
                      type: "password",
                      value: j,
                      onChange: (t) => T(t.target.value),
                      placeholder: "Enter a strong passphrase",
                      "data-testid": "input-passphrase",
                    }),
                  ],
                }),
                e.jsxs("div", {
                  className: "space-y-2",
                  children: [
                    e.jsx(n, { htmlFor: "confirm-passphrase", children: "Confirm Passphrase" }),
                    e.jsx(p, {
                      id: "confirm-passphrase",
                      type: "password",
                      value: W,
                      onChange: (t) => U(t.target.value),
                      placeholder: "Re-enter your passphrase",
                      "data-testid": "input-confirm-passphrase",
                    }),
                  ],
                }),
              ],
            }),
            e.jsxs(te, {
              children: [
                e.jsx(x, { variant: "outline", onClick: () => M(!1), children: "Cancel" }),
                e.jsx(x, { onClick: fe, "data-testid": "button-create-backup", children: "Create Backup" }),
              ],
            }),
          ],
        }),
      }),
      e.jsx(V, {
        open: me,
        onOpenChange: R,
        children: e.jsxs(_, {
          children: [
            e.jsxs(X, {
              children: [
                e.jsx(Z, { children: "Import Data" }),
                e.jsx(ee, { children: "Upload a backup file to restore your data" }),
              ],
            }),
            e.jsxs("div", {
              className: "space-y-4 py-4",
              children: [
                e.jsxs("div", {
                  className: "space-y-2",
                  children: [
                    e.jsx(n, { children: "Select File" }),
                    e.jsx(p, {
                      ref: ue,
                      type: "file",
                      accept: ".json,.enc",
                      onChange: (t) => {
                        var I;
                        const f = (I = t.target.files) == null ? void 0 : I[0];
                        f && ($(f), J(f.name.endsWith(".enc")));
                      },
                      "data-testid": "input-file",
                    }),
                  ],
                }),
                Q &&
                  e.jsxs("div", {
                    className: "space-y-2",
                    children: [
                      e.jsx(n, { htmlFor: "import-passphrase", children: "Passphrase" }),
                      e.jsx(p, {
                        id: "import-passphrase",
                        type: "password",
                        value: j,
                        onChange: (t) => T(t.target.value),
                        placeholder: "Enter backup passphrase",
                        "data-testid": "input-import-passphrase",
                      }),
                    ],
                  }),
              ],
            }),
            e.jsxs(te, {
              children: [
                e.jsx(x, { variant: "outline", onClick: () => R(!1), children: "Cancel" }),
                e.jsx(x, { onClick: ge, disabled: !S, "data-testid": "button-import-confirm", children: "Import" }),
              ],
            }),
          ],
        }),
      }),
    ],
  });
}
export { xt as default };
