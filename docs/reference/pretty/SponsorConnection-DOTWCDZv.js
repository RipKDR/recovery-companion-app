import { j as e } from "./vendor-ui-BH4o8ZjN.js";
import { r as j } from "./vendor-react-DDFP909V.js";
import {
  c as Z,
  t as G,
  u as f,
  C as v,
  l as k,
  m as A,
  p as P,
  b as E,
  f as C,
  d as ee,
  n as F,
  F as L,
  q as V,
  a as B,
  U,
  e as se,
} from "./index-BvL1uxkl.js";
import { I as te } from "./input-BzWLhMD6.js";
import { B as R } from "./badge-Bqerwj3l.js";
import { C as H } from "./check-wcA01S1z.js";
import { C as ne } from "./copy-CNq0qv6p.js";
import { L as K } from "./loader-circle-D77LyyXZ.js";
import { T as _, a as q, b as M, c as T } from "./tabs-F8CV-DYV.js";
import { T as ae } from "./triangle-alert-DH-KhEXD.js";
import { P as re } from "./phone-BtgSq2MZ.js";
import { M as O } from "./message-square-wodZkxIk.js";
import { C as Y } from "./calendar-D_566OT3.js";
import { H as ce } from "./heart-Y2rC4_gs.js";
import { T as oe } from "./textarea-B2mGJUgk.js";
import { S as ie, a as le } from "./scroll-area-Bcq9mSwl.js";
import { L as z } from "./lock-t-Q_W7CS.js";
import "./vendor-utils-BCmzG2VI.js";
import "./vendor-animations-Bl0yB18n.js";
/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */ const de = Z("CheckCheck", [
  ["path", { d: "M18 6 7 17l-5-5", key: "116fxf" }],
  ["path", { d: "m22 10-7.5 7.5L13 16", key: "ke71qq" }],
]);
function me() {
  const [r, a] = j.useState("select"),
    [o, l] = j.useState(""),
    [d, p] = j.useState(""),
    [y, s] = j.useState(!1),
    [x, u] = j.useState(!1),
    { toast: m } = G(),
    h = f((n) => n.profile),
    t = f((n) => n.generateSponsorCode),
    w = f((n) => n.connectToSponsor),
    S = f((n) => n.getActiveRelationships),
    c = f((n) => n.acceptConnection),
    N = f((n) => n.revokeConnection),
    D = S();
  j.useEffect(() => {
    if (r === "sponsor" && !o) {
      const n = t();
      l(n);
    }
  }, [r, o, t]);
  const I = async () => {
      if (o)
        try {
          (await navigator.clipboard.writeText(o),
            u(!0),
            F.impact("light"),
            m({ title: "Code copied", description: "Share this code with your sponsee" }),
            setTimeout(() => u(!1), 2e3));
        } catch {
          m({ title: "Failed to copy", description: "Please copy the code manually", variant: "destructive" });
        }
    },
    i = async () => {
      if (!d || d.length !== 6) {
        m({ title: "Invalid code", description: "Please enter a 6-digit code", variant: "destructive" });
        return;
      }
      (s(!0), F.impact("medium"));
      try {
        (await w(d, h == null ? void 0 : h.name),
          m({ title: "Connection requested", description: "Waiting for sponsor to accept..." }),
          a("select"),
          p(""));
      } catch (n) {
        m({
          title: "Connection failed",
          description: n instanceof Error ? n.message : "Please check the code and try again",
          variant: "destructive",
        });
      } finally {
        s(!1);
      }
    },
    g = (n) => {
      (c(n), F.impact("medium"), m({ title: "Connection accepted", description: "You can now view shared items" }));
    },
    b = (n) => {
      (N(n), F.impact("medium"), m({ title: "Connection revoked", description: "Sharing has been stopped" }));
    };
  return r === "select"
    ? e.jsxs("div", {
        className: "space-y-4",
        children: [
          e.jsxs(v, {
            children: [
              e.jsxs(k, {
                children: [
                  e.jsx(A, { children: "Sponsor Connection" }),
                  e.jsx(P, { children: "Connect with your sponsor or sponsee to share recovery progress" }),
                ],
              }),
              e.jsxs(E, {
                className: "space-y-4",
                children: [
                  e.jsx(C, {
                    onClick: () => a("sponsor"),
                    className: "w-full min-h-[44px]",
                    size: "lg",
                    children: "I'm a Sponsor",
                  }),
                  e.jsx(C, {
                    onClick: () => a("sponsee"),
                    variant: "outline",
                    className: "w-full min-h-[44px]",
                    size: "lg",
                    children: "I'm a Sponsee",
                  }),
                ],
              }),
            ],
          }),
          D.length > 0 &&
            e.jsxs(v, {
              children: [
                e.jsx(k, { children: e.jsx(A, { children: "Active Connections" }) }),
                e.jsx(E, {
                  className: "space-y-3",
                  children: D.map((n) =>
                    e.jsxs(
                      "div",
                      {
                        className: "flex items-center justify-between p-3 border rounded-lg",
                        children: [
                          e.jsxs("div", {
                            className: "flex-1",
                            children: [
                              e.jsx("div", {
                                className: "font-medium",
                                children:
                                  n.role === "sponsor" ? n.sponseeName || "Sponsee" : n.sponsorName || "Sponsor",
                              }),
                              e.jsx("div", {
                                className: "text-sm text-muted-foreground",
                                children: n.status === "active" ? "Active" : "Pending",
                              }),
                            ],
                          }),
                          e.jsxs("div", {
                            className: "flex gap-2",
                            children: [
                              n.status === "pending" &&
                                n.role === "sponsor" &&
                                e.jsx(C, { size: "sm", onClick: () => g(n.id), children: "Accept" }),
                              e.jsx(C, { size: "sm", variant: "outline", onClick: () => b(n.id), children: "Revoke" }),
                            ],
                          }),
                        ],
                      },
                      n.id,
                    ),
                  ),
                }),
              ],
            }),
        ],
      })
    : r === "sponsor"
      ? e.jsxs(v, {
          children: [
            e.jsxs(k, {
              children: [
                e.jsx(A, { children: "Share Your Code" }),
                e.jsx(P, { children: "Share this code with your sponsee so they can connect with you" }),
              ],
            }),
            e.jsxs(E, {
              className: "space-y-6",
              children: [
                e.jsxs("div", {
                  className: "text-center space-y-4",
                  children: [
                    e.jsx("div", { className: "text-6xl font-bold tracking-wider text-primary", children: o }),
                    e.jsx(R, {
                      variant: "outline",
                      className: "text-lg px-4 py-2",
                      children: o ? "Active" : "Generating...",
                    }),
                  ],
                }),
                e.jsxs("div", {
                  className: "flex gap-2",
                  children: [
                    e.jsx(C, {
                      onClick: I,
                      className: "flex-1 min-h-[44px]",
                      variant: "outline",
                      children: x
                        ? e.jsxs(e.Fragment, { children: [e.jsx(H, { className: "h-4 w-4" }), "Copied"] })
                        : e.jsxs(e.Fragment, { children: [e.jsx(ne, { className: "h-4 w-4" }), "Copy Code"] }),
                    }),
                    e.jsx(C, {
                      onClick: () => a("select"),
                      variant: "ghost",
                      className: "min-h-[44px]",
                      children: "Back",
                    }),
                  ],
                }),
                e.jsxs("div", {
                  className: "text-sm text-muted-foreground space-y-2",
                  children: [
                    e.jsx("p", { children: "• Share this code securely with your sponsee" }),
                    e.jsx("p", { children: "• They will enter it in their app to connect" }),
                    e.jsx("p", { children: "• You'll need to accept the connection request" }),
                  ],
                }),
              ],
            }),
          ],
        })
      : r === "sponsee"
        ? e.jsxs(v, {
            children: [
              e.jsxs(k, {
                children: [
                  e.jsx(A, { children: "Enter Sponsor Code" }),
                  e.jsx(P, { children: "Enter the 6-digit code your sponsor shared with you" }),
                ],
              }),
              e.jsxs(E, {
                className: "space-y-4",
                children: [
                  e.jsxs("div", {
                    className: "space-y-2",
                    children: [
                      e.jsx(te, {
                        type: "text",
                        inputMode: "numeric",
                        pattern: "[0-9]*",
                        maxLength: 6,
                        value: d,
                        onChange: (n) => {
                          const Q = n.target.value.replace(/\D/g, "").slice(0, 6);
                          p(Q);
                        },
                        placeholder: "000000",
                        className: "text-center text-2xl font-mono tracking-widest h-16",
                        "aria-label": "Sponsor code",
                      }),
                      e.jsxs("div", {
                        className: "text-sm text-muted-foreground text-center",
                        children: [d.length, "/6 digits"],
                      }),
                    ],
                  }),
                  e.jsx(C, {
                    onClick: i,
                    disabled: d.length !== 6 || y,
                    className: "w-full min-h-[44px]",
                    size: "lg",
                    children: y
                      ? e.jsxs(e.Fragment, {
                          children: [e.jsx(K, { className: "h-4 w-4 animate-spin" }), "Connecting..."],
                        })
                      : "Connect",
                  }),
                  e.jsx(C, {
                    onClick: () => {
                      (a("select"), p(""));
                    },
                    variant: "ghost",
                    className: "w-full min-h-[44px]",
                    children: "Back",
                  }),
                  d.length === 6 &&
                    e.jsx("div", {
                      className: "p-3 bg-muted rounded-lg text-sm",
                      children: e.jsxs("div", {
                        className: "flex items-start gap-2",
                        children: [
                          e.jsx(ee, { className: "h-4 w-4 mt-0.5 text-muted-foreground" }),
                          e.jsxs("div", {
                            children: [
                              e.jsx("p", { className: "font-medium", children: "Ready to connect" }),
                              e.jsx("p", {
                                className: "text-muted-foreground",
                                children: "Make sure this matches the code your sponsor gave you",
                              }),
                            ],
                          }),
                        ],
                      }),
                    }),
                ],
              }),
            ],
          })
        : null;
}
function he() {
  const r = f((s) => s.getActiveRelationships),
    a = f((s) => s.getSharedItems),
    o = f((s) => s.dailyCards),
    l = f((s) => s.journalEntries),
    d = f((s) => s.stepAnswers),
    p = r().filter((s) => s.role === "sponsor"),
    y = j.useMemo(
      () =>
        p.map((s) => {
          const x = a(s.id),
            u = x
              .filter((c) => c.itemType === "daily-entry")
              .map((c) => o[c.itemId])
              .filter(Boolean)
              .slice(0, 7),
            m = x
              .filter((c) => c.itemType === "journal-entry")
              .map((c) => l[c.id])
              .filter(Boolean)
              .slice(0, 5),
            h = u.some((c) => {
              var N;
              return (
                ((N = c == null ? void 0 : c.middayPulseCheck) == null ? void 0 : N.craving) &&
                c.middayPulseCheck.craving >= 7
              );
            }),
            t = u.some((c) => {
              var N;
              return (
                ((N = c == null ? void 0 : c.middayPulseCheck) == null ? void 0 : N.mood) &&
                c.middayPulseCheck.mood <= 2
              );
            }),
            w = u.filter((c) => !(c != null && c.morningCompleted) && !(c != null && c.eveningCompleted)).length,
            S = [h ? 1 : 0, t ? 1 : 0, w > 2 ? 1 : 0].reduce((c, N) => c + N, 0);
          return {
            relationship: s,
            sharedItems: x,
            recentDailyCards: u,
            recentJournals: m,
            riskIndicators: { highCravings: h, lowMood: t, missedCheckIns: w, riskScore: S },
          };
        }),
      [p, a, o, l],
    );
  return p.length === 0
    ? e.jsx(v, {
        children: e.jsxs(E, {
          className: "py-12 text-center",
          children: [
            e.jsx("p", {
              className: "text-muted-foreground",
              children: "You don't have any active sponsee connections yet.",
            }),
            e.jsx("p", {
              className: "text-sm text-muted-foreground mt-2",
              children: "Generate a code to share with your sponsee to get started.",
            }),
          ],
        }),
      })
    : e.jsx("div", {
        className: "space-y-4",
        children: y.map(
          ({ relationship: s, sharedItems: x, recentDailyCards: u, recentJournals: m, riskIndicators: h }) =>
            e.jsxs(
              v,
              {
                children: [
                  e.jsx(k, {
                    children: e.jsxs("div", {
                      className: "flex items-center justify-between",
                      children: [
                        e.jsxs("div", {
                          children: [
                            e.jsx(A, { children: s.sponseeName || "Sponsee" }),
                            e.jsxs(P, { children: [x.length, " item", x.length !== 1 ? "s" : "", " shared"] }),
                          ],
                        }),
                        h.riskScore > 0 &&
                          e.jsxs(R, {
                            variant: "destructive",
                            className: "flex items-center gap-1",
                            children: [e.jsx(ae, { className: "h-3 w-3" }), "Risk Indicators"],
                          }),
                      ],
                    }),
                  }),
                  e.jsxs(E, {
                    className: "space-y-4",
                    children: [
                      h.riskScore > 0 &&
                        e.jsxs("div", {
                          className: "p-3 bg-destructive/10 rounded-lg space-y-2",
                          children: [
                            e.jsx("div", { className: "font-medium text-sm", children: "Risk Indicators" }),
                            e.jsxs("div", {
                              className: "flex flex-wrap gap-2",
                              children: [
                                h.highCravings &&
                                  e.jsx(R, { variant: "destructive", className: "text-xs", children: "High Cravings" }),
                                h.lowMood &&
                                  e.jsx(R, { variant: "destructive", className: "text-xs", children: "Low Mood" }),
                                h.missedCheckIns > 0 &&
                                  e.jsxs(R, {
                                    variant: "destructive",
                                    className: "text-xs",
                                    children: [h.missedCheckIns, " Missed Check-ins"],
                                  }),
                              ],
                            }),
                          ],
                        }),
                      e.jsxs("div", {
                        className: "flex gap-2",
                        children: [
                          s.sponsorPhone &&
                            e.jsxs(C, {
                              variant: "outline",
                              size: "sm",
                              className: "flex-1 min-h-[44px]",
                              onClick: () => {
                                window.location.href = `tel:${s.sponsorPhone}`;
                              },
                              children: [e.jsx(re, { className: "h-4 w-4 mr-2" }), "Call"],
                            }),
                          e.jsxs(C, {
                            variant: "outline",
                            size: "sm",
                            className: "flex-1 min-h-[44px]",
                            onClick: () => {},
                            children: [e.jsx(O, { className: "h-4 w-4 mr-2" }), "Message"],
                          }),
                        ],
                      }),
                      e.jsxs(_, {
                        defaultValue: "all",
                        className: "w-full",
                        children: [
                          e.jsxs(q, {
                            className: "grid w-full grid-cols-4",
                            children: [
                              e.jsx(M, { value: "all", children: "All" }),
                              e.jsx(M, { value: "daily", children: "Daily" }),
                              e.jsx(M, { value: "journal", children: "Journal" }),
                              e.jsx(M, { value: "steps", children: "Steps" }),
                            ],
                          }),
                          e.jsx(T, {
                            value: "all",
                            className: "space-y-2 mt-4",
                            children:
                              x.length === 0
                                ? e.jsx("p", {
                                    className: "text-sm text-muted-foreground text-center py-4",
                                    children: "No items shared yet",
                                  })
                                : x.map((t) => e.jsx(xe, { item: t }, t.id)),
                          }),
                          e.jsx(T, {
                            value: "daily",
                            className: "space-y-2 mt-4",
                            children:
                              u.length === 0
                                ? e.jsx("p", {
                                    className: "text-sm text-muted-foreground text-center py-4",
                                    children: "No daily cards shared",
                                  })
                                : u.map((t) =>
                                    e.jsx(
                                      v,
                                      {
                                        className: "p-3",
                                        children: e.jsxs("div", {
                                          className: "flex items-center gap-2",
                                          children: [
                                            e.jsx(Y, { className: "h-4 w-4 text-muted-foreground" }),
                                            e.jsxs("div", {
                                              className: "flex-1",
                                              children: [
                                                e.jsx("div", {
                                                  className: "font-medium text-sm",
                                                  children: t == null ? void 0 : t.date,
                                                }),
                                                (t == null ? void 0 : t.middayPulseCheck) &&
                                                  e.jsxs("div", {
                                                    className: "text-xs text-muted-foreground mt-1",
                                                    children: [
                                                      "Mood: ",
                                                      t.middayPulseCheck.mood,
                                                      "/5 • Cravings: ",
                                                      t.middayPulseCheck.craving,
                                                      "/10",
                                                    ],
                                                  }),
                                              ],
                                            }),
                                          ],
                                        }),
                                      },
                                      t == null ? void 0 : t.id,
                                    ),
                                  ),
                          }),
                          e.jsx(T, {
                            value: "journal",
                            className: "space-y-2 mt-4",
                            children:
                              m.length === 0
                                ? e.jsx("p", {
                                    className: "text-sm text-muted-foreground text-center py-4",
                                    children: "No journal entries shared",
                                  })
                                : m.map((t) =>
                                    e.jsx(
                                      v,
                                      {
                                        className: "p-3",
                                        children: e.jsxs("div", {
                                          className: "flex items-start gap-2",
                                          children: [
                                            e.jsx(L, { className: "h-4 w-4 text-muted-foreground mt-0.5" }),
                                            e.jsxs("div", {
                                              className: "flex-1",
                                              children: [
                                                e.jsx("div", {
                                                  className: "font-medium text-sm",
                                                  children: new Date(
                                                    (t == null ? void 0 : t.date) || "",
                                                  ).toLocaleDateString(),
                                                }),
                                                e.jsx("div", {
                                                  className: "text-xs text-muted-foreground mt-1 line-clamp-2",
                                                  children: t == null ? void 0 : t.content,
                                                }),
                                              ],
                                            }),
                                          ],
                                        }),
                                      },
                                      t == null ? void 0 : t.id,
                                    ),
                                  ),
                          }),
                          e.jsx(T, {
                            value: "steps",
                            className: "space-y-2 mt-4",
                            children:
                              x.filter((t) => t.itemType === "step-entry").length === 0
                                ? e.jsx("p", {
                                    className: "text-sm text-muted-foreground text-center py-4",
                                    children: "No step entries shared",
                                  })
                                : x
                                    .filter((t) => t.itemType === "step-entry")
                                    .map((t) => {
                                      var w;
                                      return e.jsx(
                                        v,
                                        {
                                          className: "p-3",
                                          children: e.jsxs("div", {
                                            className: "flex items-center gap-2",
                                            children: [
                                              e.jsx(V, { className: "h-4 w-4 text-muted-foreground" }),
                                              e.jsxs("div", {
                                                className: "flex-1",
                                                children: [
                                                  e.jsxs("div", {
                                                    className: "font-medium text-sm",
                                                    children: [
                                                      "Step ",
                                                      ((w = d[t.itemId]) == null ? void 0 : w.stepNumber) || "N/A",
                                                    ],
                                                  }),
                                                  e.jsxs("div", {
                                                    className: "text-xs text-muted-foreground mt-1",
                                                    children: ["Shared ", new Date(t.sharedAtISO).toLocaleDateString()],
                                                  }),
                                                ],
                                              }),
                                            ],
                                          }),
                                        },
                                        t.id,
                                      );
                                    }),
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              },
              s.id,
            ),
        ),
      });
}
function xe({ item: r }) {
  const a = (l) => {
      switch (l) {
        case "daily-entry":
          return e.jsx(Y, { className: "h-4 w-4" });
        case "journal-entry":
          return e.jsx(L, { className: "h-4 w-4" });
        case "step-entry":
          return e.jsx(V, { className: "h-4 w-4" });
        case "scene":
          return e.jsx(ce, { className: "h-4 w-4" });
        default:
          return e.jsx(L, { className: "h-4 w-4" });
      }
    },
    o = (l) => {
      switch (l) {
        case "daily-entry":
          return "Daily Card";
        case "journal-entry":
          return "Journal Entry";
        case "step-entry":
          return "Step Entry";
        case "scene":
          return "Recovery Scene";
        case "safety-plan":
          return "Safety Plan";
        default:
          return "Item";
      }
    };
  return e.jsx(v, {
    className: "p-3",
    children: e.jsxs("div", {
      className: "flex items-center gap-2",
      children: [
        a(r.itemType),
        e.jsxs("div", {
          className: "flex-1",
          children: [
            e.jsx("div", { className: "font-medium text-sm", children: o(r.itemType) }),
            e.jsxs("div", {
              className: "text-xs text-muted-foreground",
              children: [
                "Shared ",
                new Date(r.sharedAtISO).toLocaleDateString(),
                r.lastViewedAtISO &&
                  e.jsxs(e.Fragment, { children: [" • Viewed ", new Date(r.lastViewedAtISO).toLocaleDateString()] }),
              ],
            }),
          ],
        }),
      ],
    }),
  });
}
const J = "sponsor_secret_";
async function pe(r) {
  const a = new Uint8Array(32);
  crypto.getRandomValues(a);
  const o = Array.from(a, (l) => l.toString(16).padStart(2, "0")).join("");
  try {
    localStorage.setItem(`${J}${r}`, o);
  } catch (l) {
    throw (console.error("Failed to store shared secret:", l), new Error("Failed to store encryption key"));
  }
  return o;
}
async function X(r) {
  try {
    return localStorage.getItem(`${J}${r}`);
  } catch (a) {
    return (console.error("Failed to retrieve shared secret:", a), null);
  }
}
async function ue(r) {
  let a = await X(r);
  return (a || (a = await pe(r)), a);
}
const $ = "sponsor_salt_";
function W(r) {
  try {
    const a = localStorage.getItem(`${$}${r}`);
    if (a) return a;
    const o = new Uint8Array(16);
    crypto.getRandomValues(o);
    const l = Array.from(o, (p) => p.toString(16).padStart(2, "0")).join(""),
      d = btoa(String.fromCharCode(...o));
    return (localStorage.setItem(`${$}${r}`, d), d);
  } catch (a) {
    return (console.error("Failed to get/create salt:", a), "");
  }
}
async function ge(r, a) {
  try {
    const o = await ue(a),
      l = W(a),
      d = Uint8Array.from(atob(l), (h) => h.charCodeAt(0)),
      p = await crypto.subtle.importKey("raw", new TextEncoder().encode(o), { name: "PBKDF2" }, !1, ["deriveKey"]),
      y = await crypto.subtle.deriveKey(
        { name: "PBKDF2", salt: d, iterations: 1e5, hash: "SHA-256" },
        p,
        { name: "AES-GCM", length: 256 },
        !1,
        ["encrypt", "decrypt"],
      ),
      s = crypto.getRandomValues(new Uint8Array(12)),
      x = await crypto.subtle.encrypt({ name: "AES-GCM", iv: s }, y, new TextEncoder().encode(r)),
      u = btoa(String.fromCharCode(...new Uint8Array(x))),
      m = btoa(String.fromCharCode(...s));
    return { ciphertext: u, nonce: m };
  } catch (o) {
    throw (console.error("Failed to encrypt message:", o), new Error("Failed to encrypt message"));
  }
}
async function je(r, a, o) {
  try {
    const l = await X(o);
    if (!l) throw new Error("Shared secret not found for this relationship");
    const d = W(o);
    if (!d) throw new Error("Salt not found for this relationship");
    const p = Uint8Array.from(atob(d), (h) => h.charCodeAt(0)),
      y = Uint8Array.from(atob(a), (h) => h.charCodeAt(0)),
      s = Uint8Array.from(atob(r), (h) => h.charCodeAt(0)),
      x = await crypto.subtle.importKey("raw", new TextEncoder().encode(l), { name: "PBKDF2" }, !1, ["deriveKey"]),
      u = await crypto.subtle.deriveKey(
        { name: "PBKDF2", salt: p, iterations: 1e5, hash: "SHA-256" },
        x,
        { name: "AES-GCM", length: 256 },
        !1,
        ["encrypt", "decrypt"],
      ),
      m = await crypto.subtle.decrypt({ name: "AES-GCM", iv: y }, u, s);
    return new TextDecoder().decode(m);
  } catch (l) {
    throw (console.error("Failed to decrypt message:", l), new Error("Failed to decrypt message"));
  }
}
function fe({ relationshipId: r, relationship: a }) {
  const [o, l] = j.useState(""),
    [d, p] = j.useState(!1),
    [y, s] = j.useState(!1),
    x = j.useRef(null),
    { toast: u } = G(),
    m = f((i) => i.profile),
    h = f((i) => i.sendSponsorMessage),
    t = f((i) => i.getMessages),
    w = f((i) => i.markMessageRead),
    S = t(r),
    [c, N] = j.useState([]);
  (j.useEffect(() => {
    const i = async () => {
      s(!0);
      try {
        const g = await Promise.all(
          S.map(async (b) => {
            try {
              const n = await je(b.contentCiphertext, b.nonce, r);
              return { ...b, decryptedContent: n };
            } catch (n) {
              return (
                console.error("Failed to decrypt message:", n),
                { ...b, decryptedContent: "[Unable to decrypt]" }
              );
            }
          }),
        );
        N(g);
      } catch (g) {
        (console.error("Failed to decrypt messages:", g), N(S.map((b) => ({ ...b, decryptedContent: "[Error]" }))));
      } finally {
        s(!1);
      }
    };
    S.length > 0 ? i() : N([]);
  }, [S, r]),
    j.useEffect(() => {
      x.current && (x.current.scrollTop = x.current.scrollHeight);
    }, [c]),
    j.useEffect(() => {
      S.filter((g) => !g.readAtISO && g.recipientId === (m == null ? void 0 : m.id)).forEach((g) => {
        w(g.id);
      });
    }, [S, m == null ? void 0 : m.id, w]));
  const D = async () => {
      if (!(!o.trim() || d)) {
        (p(!0), F.impact("medium"));
        try {
          const { ciphertext: i, nonce: g } = await ge(o, r);
          (await h(r, i, g), l(""), u({ title: "Message sent", description: "Your encrypted message has been sent" }));
        } catch (i) {
          (console.error("Failed to send message:", i),
            u({
              title: "Failed to send",
              description: i instanceof Error ? i.message : "Please try again",
              variant: "destructive",
            }));
        } finally {
          p(!1);
        }
      }
    },
    I = a.role === "sponsor" ? a.sponseeName || "Sponsee" : a.sponsorName || "Sponsor";
  return e.jsxs(v, {
    className: "flex flex-col h-[600px]",
    children: [
      e.jsx(k, {
        className: "border-b",
        children: e.jsxs("div", {
          className: "flex items-center justify-between",
          children: [
            e.jsx(A, { className: "text-lg", children: I }),
            e.jsxs(R, {
              variant: "outline",
              className: "flex items-center gap-1",
              children: [e.jsx(z, { className: "h-3 w-3" }), "Encrypted"],
            }),
          ],
        }),
      }),
      e.jsx(ie, {
        className: "flex-1 p-4",
        ref: x,
        children:
          y && c.length === 0
            ? e.jsx("div", {
                className: "flex items-center justify-center h-full",
                children: e.jsx(K, { className: "h-6 w-6 animate-spin text-muted-foreground" }),
              })
            : c.length === 0
              ? e.jsx("div", {
                  className: "flex items-center justify-center h-full text-muted-foreground",
                  children: e.jsx("p", { children: "No messages yet. Start the conversation!" }),
                })
              : e.jsx("div", {
                  className: "space-y-4",
                  children: c.map((i) => {
                    const g = i.senderId === (m == null ? void 0 : m.id),
                      b = !!i.readAtISO;
                    return e.jsx(
                      "div",
                      {
                        className: B("flex", g ? "justify-end" : "justify-start"),
                        children: e.jsxs("div", {
                          className: B(
                            "max-w-[80%] rounded-lg px-4 py-2",
                            g ? "bg-primary text-primary-foreground" : "bg-muted",
                          ),
                          children: [
                            e.jsx("div", {
                              className: "text-sm whitespace-pre-wrap",
                              children: i.decryptedContent || "[Decrypting...]",
                            }),
                            e.jsxs("div", {
                              className: B(
                                "text-xs mt-1 flex items-center gap-1",
                                g ? "text-primary-foreground/70" : "text-muted-foreground",
                              ),
                              children: [
                                new Date(i.createdAtISO).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                                g &&
                                  e.jsx("span", {
                                    className: "ml-1",
                                    children: b
                                      ? e.jsx(de, { className: "h-3 w-3" })
                                      : e.jsx(H, { className: "h-3 w-3" }),
                                  }),
                              ],
                            }),
                          ],
                        }),
                      },
                      i.id,
                    );
                  }),
                }),
      }),
      e.jsxs("div", {
        className: "border-t p-4",
        children: [
          e.jsxs("div", {
            className: "flex gap-2",
            children: [
              e.jsx(oe, {
                value: o,
                onChange: (i) => l(i.target.value),
                onKeyDown: (i) => {
                  i.key === "Enter" && !i.shiftKey && (i.preventDefault(), D());
                },
                placeholder: "Type a message...",
                className: "min-h-[44px] resize-none",
                rows: 1,
                disabled: d,
              }),
              e.jsx(C, {
                onClick: D,
                disabled: !o.trim() || d,
                size: "icon",
                className: "min-h-[44px] min-w-[44px]",
                children: d ? e.jsx(K, { className: "h-4 w-4 animate-spin" }) : e.jsx(le, { className: "h-4 w-4" }),
              }),
            ],
          }),
          e.jsxs("p", {
            className: "text-xs text-muted-foreground mt-2 flex items-center gap-1",
            children: [e.jsx(z, { className: "h-3 w-3" }), "Messages are end-to-end encrypted"],
          }),
        ],
      }),
    ],
  });
}
function Ke() {
  const [r, a] = j.useState(null),
    l = f((s) => s.getActiveRelationships)(),
    d = l.find((s) => s.id === r),
    p = l.filter((s) => s.role === "sponsor"),
    y = l.filter((s) => s.role === "sponsee");
  return e.jsxs("div", {
    className: "max-w-4xl mx-auto px-6 pb-8 sm:pb-12 pt-6",
    children: [
      e.jsx("header", {
        className: "space-y-4 mb-8",
        children: e.jsxs("div", {
          className: "flex items-center gap-2",
          children: [
            e.jsx(U, { className: "h-6 w-6 text-primary" }),
            e.jsxs("div", {
              children: [
                e.jsx("h1", { className: "text-3xl font-bold tracking-tight", children: "Sponsor Connection" }),
                e.jsx("p", {
                  className: "text-sm text-muted-foreground mt-1.5",
                  children: "Connect with your sponsor or sponsee to share recovery progress",
                }),
              ],
            }),
          ],
        }),
      }),
      e.jsxs(_, {
        defaultValue: "connection",
        className: "w-full",
        children: [
          e.jsxs(q, {
            className: "grid w-full grid-cols-3",
            children: [
              e.jsxs(M, {
                value: "connection",
                className: "min-h-[44px]",
                children: [e.jsx(U, { className: "h-4 w-4 mr-2" }), "Connection"],
              }),
              p.length > 0 &&
                e.jsxs(M, {
                  value: "dashboard",
                  className: "min-h-[44px]",
                  children: [e.jsx(se, { className: "h-4 w-4 mr-2" }), "Dashboard"],
                }),
              d &&
                e.jsxs(M, {
                  value: "messages",
                  className: "min-h-[44px]",
                  children: [e.jsx(O, { className: "h-4 w-4 mr-2" }), "Messages"],
                }),
            ],
          }),
          e.jsx(T, { value: "connection", className: "mt-6", children: e.jsx(me, {}) }),
          p.length > 0 && e.jsx(T, { value: "dashboard", className: "mt-6", children: e.jsx(he, {}) }),
          d &&
            e.jsx(T, {
              value: "messages",
              className: "mt-6",
              children: e.jsx(fe, { relationshipId: d.id, relationship: d }),
            }),
        ],
      }),
      y.length > 0 &&
        e.jsxs(v, {
          className: "mt-6",
          children: [
            e.jsx(k, { children: e.jsx(A, { children: "Your Connections" }) }),
            e.jsx(E, {
              className: "space-y-2",
              children: y.map((s) =>
                e.jsxs(
                  "div",
                  {
                    className:
                      "flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors",
                    onClick: () => a(s.id),
                    children: [
                      e.jsxs("div", {
                        children: [
                          e.jsx("div", { className: "font-medium", children: s.sponsorName || "Sponsor" }),
                          e.jsx("div", {
                            className: "text-sm text-muted-foreground",
                            children: s.status === "active" ? "Active" : "Pending",
                          }),
                        ],
                      }),
                      e.jsx(O, { className: "h-4 w-4 text-muted-foreground" }),
                    ],
                  },
                  s.id,
                ),
              ),
            }),
          ],
        }),
    ],
  });
}
export { Ke as default };
