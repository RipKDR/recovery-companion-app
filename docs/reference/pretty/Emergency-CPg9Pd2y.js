import { j as e } from "./vendor-ui-BH4o8ZjN.js";
import {
  c as fe,
  C as p,
  b as N,
  f as r,
  l as y,
  m as v,
  n as ce,
  t as ge,
  u as P,
  p as de,
  q as Be,
  D as z,
  g as H,
  h as je,
  i as Ne,
  j as Ae,
  d as Oe,
  U as ie,
  F as Re,
  k as Ue,
} from "./index-BvL1uxkl.js";
import { B as G } from "./badge-Bqerwj3l.js";
import { S as ee } from "./separator-B1vVGEja.js";
import { I as me } from "./input-BzWLhMD6.js";
import { L as se } from "./label-Cvz-UdO1.js";
import { U as ue } from "./user-BBCfHR9p.js";
import { P as ye } from "./phone-BtgSq2MZ.js";
import { M as re } from "./message-circle-C1o48Ra_.js";
import { r as n, u as De } from "./vendor-react-DDFP909V.js";
import { S as ze } from "./switch-C-NudicW.js";
import { T as le } from "./textarea-B2mGJUgk.js";
import { P as He, S as Fe } from "./slider-RrQGhNC5.js";
import { V as $e, a as We, P as Ve, f as he } from "./voice-B_JD13LY.js";
import { L as ve } from "./loader-circle-D77LyyXZ.js";
import { S as te } from "./sparkles-CuCd_Sy0.js";
import { C as xe, f as be, g as Ye } from "./SceneQuickAccess-CvnpPp6s.js";
import { T as Ge } from "./trending-up-Cae2oXl4.js";
import { S as we } from "./SafetyPlanBuilder-DiO38-HE.js";
import { S as Y } from "./shield-DG7ZwDmj.js";
import { C as qe } from "./clock-BDNevLqY.js";
import { H as pe } from "./heart-Y2rC4_gs.js";
import "./vendor-utils-BCmzG2VI.js";
import "./vendor-animations-Bl0yB18n.js";
import "./circle-C2eXnEwe.js";
import "./select-BlWMxMqR.js";
import "./chevron-down-D7YHioDF.js";
import "./check-wcA01S1z.js";
import "./circle-check-big-BqFfBN84.js";
import "./message-square-wodZkxIk.js";
import "./calendar-D_566OT3.js";
import "./progress-DctNXYlJ.js";
import "./chevron-left-DMkiVgQT.js";
import "./chevron-right-COgSQvRD.js";
import "./plus-BmQU7de2.js";
/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */ const Qe = fe("Vibrate", [
  ["path", { d: "m2 8 2 2-2 2 2 2-2 2", key: "sv1b1" }],
  ["path", { d: "m22 8-2 2 2 2-2 2 2 2", key: "101i4y" }],
  ["rect", { width: "8", height: "14", x: "8", y: "5", rx: "1", key: "1oyrl4" }],
]);
/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */ const oe = fe("Waves", [
  [
    "path",
    { d: "M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1", key: "knzxuh" },
  ],
  [
    "path",
    { d: "M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1", key: "2jd2cc" },
  ],
  [
    "path",
    { d: "M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1", key: "rd2r6e" },
  ],
]);
function Je({ sponsorName: a, sponsorPhone: d, onEdit: b, testId: i = "sponsor-card" }) {
  const g = () => {
      d && (ce.success(), (window.location.href = `tel:${d}`));
    },
    o = () => {
      d && (ce.success(), (window.location.href = `sms:${d}`));
    };
  return !a || !d
    ? e.jsx(p, {
        className: "w-full border-2 border-dashed",
        "data-testid": i,
        children: e.jsxs(N, {
          className: "pt-6 text-center space-y-4",
          children: [
            e.jsx("div", {
              className: "flex justify-center",
              children: e.jsx("div", {
                className: "w-12 h-12 rounded-full bg-muted flex items-center justify-center",
                children: e.jsx(ue, { className: "h-6 w-6 text-muted-foreground" }),
              }),
            }),
            e.jsxs("div", {
              children: [
                e.jsx("p", { className: "font-medium mb-1", children: "Add Your Sponsor" }),
                e.jsx("p", {
                  className: "text-sm text-muted-foreground mb-4",
                  children: "Quick access when you need support",
                }),
                e.jsx(r, { onClick: b, "data-testid": `${i}-add-button`, children: "Add Sponsor Info" }),
              ],
            }),
          ],
        }),
      })
    : e.jsxs(p, {
        className: "w-full",
        "data-testid": i,
        children: [
          e.jsxs(y, {
            className: "flex flex-row items-center justify-between gap-2 space-y-0 pb-3",
            children: [
              e.jsxs("div", {
                className: "flex items-center gap-3",
                children: [
                  e.jsx("div", { className: "text-primary", children: e.jsx(ue, { className: "h-5 w-5" }) }),
                  e.jsx(v, { className: "text-lg", children: "My Sponsor" }),
                ],
              }),
              e.jsx(r, {
                size: "sm",
                variant: "ghost",
                onClick: b,
                "data-testid": `${i}-edit-button`,
                children: "Edit",
              }),
            ],
          }),
          e.jsxs(N, {
            className: "space-y-4",
            children: [
              e.jsxs("div", {
                children: [
                  e.jsx("p", { className: "text-xl font-semibold", "data-testid": `${i}-name`, children: a }),
                  e.jsx("p", { className: "text-sm text-muted-foreground", "data-testid": `${i}-phone`, children: d }),
                ],
              }),
              e.jsxs("div", {
                className: "grid grid-cols-2 gap-3",
                children: [
                  e.jsxs(r, {
                    onClick: g,
                    className: "gap-2",
                    "data-testid": `${i}-call-button`,
                    children: [e.jsx(ye, { className: "h-4 w-4" }), "Call"],
                  }),
                  e.jsxs(r, {
                    onClick: o,
                    variant: "outline",
                    className: "gap-2",
                    "data-testid": `${i}-text-button`,
                    children: [e.jsx(re, { className: "h-4 w-4" }), "Text"],
                  }),
                ],
              }),
            ],
          }),
        ],
      });
}
function Xe() {
  const [a, d] = n.useState(null),
    [b, i] = n.useState(!0),
    [g, o] = n.useState(null),
    [f, S] = n.useState(!1),
    [C, l] = n.useState(!1),
    [k, x] = n.useState(0),
    [j, F] = n.useState(0),
    [T, $] = n.useState(!1),
    [I, W] = n.useState(!0),
    [E, O] = n.useState(!1),
    [L, ae] = n.useState({ sensation: "", compassionateAction: "" }),
    w = n.useRef(null),
    { toast: R } = ge(),
    U = P((s) => s.logMindfulnessSession);
  (n.useEffect(() => {
    let s = !0;
    async function m() {
      try {
        const u = await fetch("/content/mindfulness.json");
        if (!u.ok) throw new Error("Unable to load mindfulness pack.");
        const D = await u.json();
        s && d(D);
      } catch (u) {
        s && o(u instanceof Error ? u.message : "Failed to load mindfulness pack.");
      } finally {
        s && i(!1);
      }
    }
    return (
      m(),
      () => {
        ((s = !1), w.current && w.current.pause());
      }
    );
  }, []),
    n.useEffect(() => {
      const s = w.current;
      if (!s) return;
      const m = () => {
          F(s.duration || (a != null && a.durationMinutes ? a.durationMinutes * 60 : 0));
        },
        u = () => {
          x(s.currentTime);
        },
        D = () => {
          (S(!1),
            x(s.duration),
            !E &&
              a &&
              (U({
                title: a.title,
                durationSeconds: Math.round(s.duration || j || a.durationMinutes * 60 || 0),
                audioUrl: a.audioUrl,
                hapticsEnabled: I,
                reflections: L,
              }),
              O(!0),
              R({ title: "Mindfulness complete", description: "Session logged in your recovery journey." })));
        },
        K = () => S(!0),
        Z = () => S(!1);
      return (
        s.addEventListener("loadedmetadata", m),
        s.addEventListener("timeupdate", u),
        s.addEventListener("ended", D),
        s.addEventListener("play", K),
        s.addEventListener("pause", Z),
        () => {
          (s.removeEventListener("loadedmetadata", m),
            s.removeEventListener("timeupdate", u),
            s.removeEventListener("ended", D),
            s.removeEventListener("play", K),
            s.removeEventListener("pause", Z));
        }
      );
    }, [j, I, U, a, L, E, R]));
  const q = n.useMemo(
      () => [
        "Notice your breath as an anchor—steady, present, and always available to you.",
        "Scan through the body and acknowledge each sensation without needing to change it.",
        "When an urge arises, picture it as a wave. Watch it swell, crest, and soften.",
        "Name what you are feeling: pressure, heat, buzzing, longing. Breathe spaciousness around it.",
        'Remind yourself: "This is temporary. I can ride this wave without acting on it."',
        "Offer yourself kindness for staying with the experience. You are building new pathways.",
      ],
      [],
    ),
    Q = n.useMemo(
      () => [
        "Pause and ground through your senses. Feel your feet, soften your jaw, and notice three sounds around you.",
        "Label the urge. Describe where you feel it in your body and how it moves or changes.",
        "Breathe into the sensation for four slow counts. Imagine sending compassion to that part of you.",
        "Visualize the urge as a wave. Ride it with curiosity, reminding yourself it will pass.",
        "Check in after the swell: What do you need right now to stay aligned with your recovery?",
      ],
      [],
    ),
    B = n.useMemo(
      () => [
        "What sensations or emotions stood out most during the practice?",
        "How did the urge shift as you stayed with it?",
        "What supportive action will you take after this session?",
      ],
      [],
    ),
    J = () => {
      const s = w.current;
      s && (s.paused ? s.play() : s.pause());
    },
    ne = () => {
      const s = w.current;
      s && ((s.muted = !C), l(!C));
    },
    X = (s) => {
      const m = w.current;
      if (!m) return;
      const u = s[0];
      ((m.currentTime = u), x(u));
    },
    A = () => {
      !a ||
        E ||
        (U({
          title: a.title,
          durationSeconds: Math.round(j || a.durationMinutes * 60 || 0),
          audioUrl: a.audioUrl,
          hapticsEnabled: I,
          reflections: L,
        }),
        O(!0),
        R({ title: "Mindfulness saved", description: "Session marked complete with your reflections." }));
    },
    _ = (s) => (m) => {
      ae((u) => ({ ...u, [s]: m }));
    };
  return b
    ? e.jsx(p, {
        "aria-live": "polite",
        children: e.jsx(y, {
          children: e.jsxs(v, {
            className: "flex items-center gap-2",
            children: [e.jsx(ve, { className: "h-4 w-4 animate-spin" }), "Loading mindfulness tools"],
          }),
        }),
      })
    : g || !a
      ? e.jsx(p, {
          role: "alert",
          children: e.jsxs(y, {
            children: [
              e.jsx(v, { children: "Mindfulness pack unavailable" }),
              e.jsx(de, { children: g ?? "Please try again later." }),
            ],
          }),
        })
      : e.jsxs(p, {
          className: "border-primary/40",
          children: [
            e.jsx(y, {
              children: e.jsxs("div", {
                className: "flex flex-wrap items-center justify-between gap-3",
                children: [
                  e.jsxs("div", {
                    children: [
                      e.jsxs(v, {
                        className: "flex items-center gap-2 text-primary",
                        children: [e.jsx(oe, { className: "h-5 w-5", "aria-hidden": !0 }), a.title],
                      }),
                      e.jsx(de, { children: a.overview ?? "Ride out cravings with guided urge-surfing mindfulness." }),
                    ],
                  }),
                  e.jsxs(G, {
                    variant: "outline",
                    className: "uppercase tracking-wide",
                    children: [a.durationMinutes, " min session"],
                  }),
                ],
              }),
            }),
            e.jsxs(N, {
              className: "space-y-6",
              children: [
                e.jsxs("div", {
                  className: "space-y-3",
                  children: [
                    e.jsxs("div", {
                      className: "flex items-center justify-between gap-3",
                      children: [
                        e.jsxs("div", {
                          className: "flex items-center gap-2 text-sm text-muted-foreground",
                          children: [e.jsx(te, { className: "h-4 w-4", "aria-hidden": !0 }), "Mindful audio guidance"],
                        }),
                        e.jsx(r, {
                          variant: "outline",
                          size: "sm",
                          onClick: ne,
                          className: "gap-2",
                          children: C
                            ? e.jsxs(e.Fragment, {
                                children: [e.jsx($e, { className: "h-4 w-4", "aria-hidden": !0 }), "Unmute"],
                              })
                            : e.jsxs(e.Fragment, {
                                children: [e.jsx(We, { className: "h-4 w-4", "aria-hidden": !0 }), "Mute"],
                              }),
                        }),
                      ],
                    }),
                    e.jsxs("div", {
                      className: "rounded-lg border bg-muted/40 p-4",
                      children: [
                        e.jsxs("div", {
                          className: "flex items-center gap-3",
                          children: [
                            e.jsxs(r, {
                              onClick: J,
                              size: "icon",
                              variant: "secondary",
                              className: "h-10 w-10",
                              children: [
                                f
                                  ? e.jsx(Ve, { className: "h-5 w-5", "aria-hidden": !0 })
                                  : e.jsx(He, { className: "h-5 w-5", "aria-hidden": !0 }),
                                e.jsx("span", { className: "sr-only", children: f ? "Pause audio" : "Play audio" }),
                              ],
                            }),
                            e.jsxs("div", {
                              className: "flex-1 space-y-2",
                              children: [
                                e.jsx(Fe, {
                                  value: [k],
                                  max: j || a.durationMinutes * 60,
                                  min: 0,
                                  step: 0.1,
                                  onValueChange: X,
                                  "aria-label": "Mindfulness audio progress",
                                }),
                                e.jsxs("div", {
                                  className: "flex justify-between text-xs text-muted-foreground",
                                  children: [
                                    e.jsx("span", { children: he(k) }),
                                    e.jsx("span", { children: he(j || a.durationMinutes * 60) }),
                                  ],
                                }),
                              ],
                            }),
                          ],
                        }),
                        e.jsx("audio", {
                          ref: w,
                          src: a.audioUrl,
                          preload: "metadata",
                          "aria-label": `${a.title} audio`,
                        }),
                      ],
                    }),
                  ],
                }),
                e.jsx(ee, {}),
                e.jsxs("section", {
                  "aria-labelledby": "urge-surfing-guidance",
                  className: "space-y-3",
                  children: [
                    e.jsxs("div", {
                      className: "flex items-center gap-2",
                      children: [
                        e.jsx(oe, { className: "h-4 w-4 text-primary", "aria-hidden": !0 }),
                        e.jsx("h3", {
                          id: "urge-surfing-guidance",
                          className: "font-semibold",
                          children: "Urge-surfing guidance",
                        }),
                      ],
                    }),
                    e.jsx("ol", {
                      className: "space-y-3 text-sm text-muted-foreground",
                      children: Q.map((s, m) =>
                        e.jsxs(
                          "li",
                          {
                            className: "flex gap-3",
                            children: [
                              e.jsxs("span", { className: "font-semibold text-primary", children: [m + 1, "."] }),
                              e.jsx("span", { children: s }),
                            ],
                          },
                          m,
                        ),
                      ),
                    }),
                  ],
                }),
                e.jsxs("section", {
                  "aria-labelledby": "accessibility-support",
                  className: "space-y-4",
                  children: [
                    e.jsxs("div", {
                      className: "flex flex-wrap items-center justify-between gap-3",
                      children: [
                        e.jsxs("div", {
                          className: "flex items-center gap-2 text-sm text-muted-foreground",
                          children: [
                            e.jsx(Be, { className: "h-4 w-4", "aria-hidden": !0 }),
                            "Transcript & accessibility tools",
                          ],
                        }),
                        e.jsxs("div", {
                          className: "flex items-center gap-4",
                          children: [
                            e.jsxs("div", {
                              className: "flex items-center gap-2",
                              children: [
                                e.jsx(ze, {
                                  id: "haptics-toggle",
                                  checked: I,
                                  onCheckedChange: W,
                                  "aria-describedby": "haptics-hint",
                                }),
                                e.jsxs(se, {
                                  htmlFor: "haptics-toggle",
                                  className: "flex items-center gap-2 text-sm",
                                  children: [e.jsx(Qe, { className: "h-4 w-4", "aria-hidden": !0 }), "Haptics"],
                                }),
                              ],
                            }),
                            e.jsx(r, {
                              variant: "ghost",
                              size: "sm",
                              onClick: () => $((s) => !s),
                              children: T ? "Hide transcript" : "View transcript",
                            }),
                          ],
                        }),
                      ],
                    }),
                    e.jsx("p", {
                      id: "haptics-hint",
                      className: "text-xs text-muted-foreground",
                      children:
                        "Toggle to note whether you used device vibrations or tactile tools alongside the session.",
                    }),
                    T &&
                      e.jsx("div", {
                        className: "rounded-md border bg-muted/30 p-4 text-sm leading-relaxed",
                        role: "region",
                        "aria-live": "polite",
                        children: q.map((s, m) => e.jsx("p", { className: "mb-2 last:mb-0", children: s }, m)),
                      }),
                  ],
                }),
                e.jsxs("section", {
                  "aria-labelledby": "post-session-reflection",
                  className: "space-y-4",
                  children: [
                    e.jsxs("div", {
                      className: "flex items-center gap-2",
                      children: [
                        e.jsx(te, { className: "h-4 w-4 text-primary", "aria-hidden": !0 }),
                        e.jsx("h3", {
                          id: "post-session-reflection",
                          className: "font-semibold",
                          children: "Post-session reflection",
                        }),
                      ],
                    }),
                    e.jsxs("div", {
                      className: "space-y-4",
                      children: [
                        e.jsx(le, {
                          placeholder: "Noticed sensations, emotions, or insights...",
                          value: L.sensation,
                          onChange: (s) => _("sensation")(s.target.value),
                          "aria-label": B[0],
                        }),
                        e.jsx(le, {
                          placeholder: "Supportive action I'll take next...",
                          value: L.compassionateAction,
                          onChange: (s) => _("compassionateAction")(s.target.value),
                          "aria-label": B[2],
                        }),
                        e.jsxs("div", {
                          className: "rounded-lg border border-dashed p-4 text-sm text-muted-foreground",
                          children: [
                            e.jsx("p", { className: "font-medium text-foreground", children: "Reflection prompts" }),
                            e.jsx("ul", {
                              className: "mt-2 space-y-2",
                              children: B.map((s, m) =>
                                e.jsxs(
                                  "li",
                                  {
                                    className: "flex gap-2",
                                    children: [
                                      e.jsx("span", { className: "text-primary", children: "•" }),
                                      e.jsx("span", { children: s }),
                                    ],
                                  },
                                  m,
                                ),
                              ),
                            }),
                          ],
                        }),
                      ],
                    }),
                  ],
                }),
                e.jsx(ee, {}),
                e.jsxs("div", {
                  className: "flex flex-wrap items-center justify-between gap-3",
                  children: [
                    e.jsxs("div", {
                      className: "flex items-center gap-2 text-sm text-muted-foreground",
                      children: [
                        e.jsx(xe, { className: "h-4 w-4 text-primary", "aria-hidden": !0 }),
                        E ? "Session logged in your recovery record." : "Mark complete once you finish the practice.",
                      ],
                    }),
                    e.jsxs(r, {
                      onClick: A,
                      disabled: E,
                      className: "gap-2",
                      children: [
                        e.jsx(xe, { className: "h-4 w-4", "aria-hidden": !0 }),
                        E ? "Logged" : "Mark session complete",
                      ],
                    }),
                  ],
                }),
              ],
            }),
          ],
        });
}
function _e() {
  var S, C;
  const a = P((l) => l.getRecommendedTools),
    d = P((l) => l.recordToolUsage),
    [, b] = De(),
    i = P((l) => {
      const k = new Date().toISOString().split("T")[0];
      return l.dailyCards[k];
    }),
    g = {
      mood: (S = i == null ? void 0 : i.middayPulseCheck) == null ? void 0 : S.mood,
      craving: (C = i == null ? void 0 : i.middayPulseCheck) == null ? void 0 : C.craving,
    },
    o = a(g);
  if (o.length === 0) return null;
  const f = (l) => {
    var x, j;
    const k = {
      mood: (x = i == null ? void 0 : i.middayPulseCheck) == null ? void 0 : x.mood,
      craving: (j = i == null ? void 0 : i.middayPulseCheck) == null ? void 0 : j.craving,
    };
    (d(l, { ...k }), b("/emergency"));
  };
  return e.jsxs(p, {
    className: "border-primary/20 bg-primary/5",
    children: [
      e.jsx(y, {
        children: e.jsxs(v, {
          className: "flex items-center gap-2",
          children: [e.jsx(te, { className: "h-5 w-5 text-primary" }), "Recommended for Right Now"],
        }),
      }),
      e.jsx(N, {
        className: "space-y-3",
        children: o
          .slice(0, 3)
          .map((l) =>
            e.jsxs(
              "div",
              {
                className: "space-y-2",
                children: [
                  e.jsxs("div", {
                    className: "flex items-center gap-2",
                    children: [
                      e.jsx(r, {
                        variant: "outline",
                        className: "flex-1 justify-start capitalize",
                        onClick: () => f(l.toolName),
                        children: l.toolName.replace(/-/g, " "),
                      }),
                      l.confidence === "high" &&
                        e.jsxs(G, {
                          variant: "default",
                          className: "shrink-0",
                          children: [e.jsx(Ge, { className: "h-3 w-3 mr-1" }), "High"],
                        }),
                    ],
                  }),
                  e.jsx("p", { className: "text-xs text-muted-foreground pl-1", children: l.reason }),
                ],
              },
              l.toolName,
            ),
          ),
      }),
    ],
  });
}
function Ke({ usageId: a, toolName: d, open: b, onOpenChange: i }) {
  const g = P((T) => T.recordToolOutcome),
    [o, f] = n.useState(null),
    [S, C] = n.useState(0),
    [l, k] = n.useState(0),
    [x, j] = n.useState(""),
    F = () => {
      o &&
        (g(a, {
          checkedAtISO: new Date().toISOString(),
          result: o,
          cravingChange: S !== 0 ? S : void 0,
          moodChange: l !== 0 ? l : void 0,
          notes: x.trim() || void 0,
        }),
        i(!1),
        f(null),
        C(0),
        k(0),
        j(""));
    };
  return e.jsx(z, {
    open: b,
    onOpenChange: i,
    children: e.jsxs(H, {
      children: [
        e.jsxs(je, {
          children: [
            e.jsxs(Ne, { children: ["Did ", d.replace(/-/g, " "), " help?"] }),
            e.jsx(Ae, { children: "Your feedback helps us learn what works best for you." }),
          ],
        }),
        e.jsxs("div", {
          className: "space-y-4",
          children: [
            e.jsxs("div", {
              className: "flex gap-2",
              children: [
                e.jsx(r, {
                  variant: o === "better" ? "default" : "outline",
                  onClick: () => f("better"),
                  className: "flex-1",
                  children: "Better",
                }),
                e.jsx(r, {
                  variant: o === "same" ? "default" : "outline",
                  onClick: () => f("same"),
                  className: "flex-1",
                  children: "Same",
                }),
                e.jsx(r, {
                  variant: o === "worse" ? "default" : "outline",
                  onClick: () => f("worse"),
                  className: "flex-1",
                  children: "Worse",
                }),
              ],
            }),
            e.jsxs("div", {
              className: "space-y-2",
              children: [
                e.jsx(se, { htmlFor: "outcome-notes", children: "Notes (optional)" }),
                e.jsx(le, {
                  id: "outcome-notes",
                  placeholder: "Any additional thoughts...",
                  value: x,
                  onChange: (T) => j(T.target.value),
                  rows: 3,
                }),
              ],
            }),
            e.jsxs("div", {
              className: "flex gap-2",
              children: [
                e.jsx(r, { onClick: F, disabled: !o, className: "flex-1", children: "Submit" }),
                e.jsx(r, { variant: "ghost", onClick: () => i(!1), className: "flex-1", children: "Skip" }),
              ],
            }),
          ],
        }),
      ],
    }),
  });
}
function Ze() {
  const [a, d] = n.useState(!1),
    [b, i] = n.useState(!1),
    g = P((f) => f.getSafetyPlan()),
    o = () => {
      g ? d(!0) : i(!0);
    };
  return e.jsxs(e.Fragment, {
    children: [
      e.jsx(r, {
        onClick: o,
        size: "lg",
        className: "fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-lg z-50 min-h-[56px] min-w-[56px]",
        "aria-label": g ? "I Need Help - Open Safety Plan" : "I Need Help - Create Safety Plan",
        title: g ? "Open Safety Plan" : "Create Safety Plan",
        children: e.jsx(Y, { className: "h-6 w-6", "aria-hidden": "true" }),
      }),
      e.jsx(z, {
        open: a,
        onOpenChange: d,
        children: e.jsx(H, {
          className: "max-w-4xl max-h-[90vh] overflow-y-auto p-0",
          children: e.jsx(be, { onClose: () => d(!1) }),
        }),
      }),
      e.jsx(z, {
        open: b,
        onOpenChange: i,
        children: e.jsx(H, {
          className: "max-w-4xl max-h-[90vh] overflow-y-auto p-0",
          children: e.jsx(we, {
            onComplete: () => {
              (i(!1), d(!0));
            },
            onCancel: () => i(!1),
          }),
        }),
      }),
    ],
  });
}
function Os() {
  const a = P((t) => t.profile),
    d = P((t) => t.updateProfile),
    b = P((t) => t.recordToolUsage),
    i = P((t) => t.getSafetyPlan),
    { toast: g } = ge(),
    [o, f] = n.useState(!1),
    [S, C] = n.useState(300),
    [l, k] = n.useState(!1),
    [x, j] = n.useState("inhale"),
    [F, T] = n.useState(4),
    [$, I] = n.useState(!1),
    [W, E] = n.useState(!1),
    [O, L] = n.useState(!1),
    [ae, w] = n.useState(!1),
    [R, U] = n.useState(""),
    [q, Q] = n.useState(""),
    [B, J] = n.useState(null),
    [ne, X] = n.useState(""),
    A = n.useRef(new Map()),
    [_, s] = n.useState(!1),
    [m, u] = n.useState(!1),
    D = i();
  (n.useEffect(() => {
    if (!o) return;
    const t = setInterval(() => {
      C((c) => (c <= 1 ? (clearInterval(t), f(!1), 300) : c - 1));
    }, 1e3);
    return () => clearInterval(t);
  }, [o]),
    n.useEffect(() => {
      if (!l) return;
      const t = [
        { phase: "inhale", duration: 4 },
        { phase: "hold", duration: 4 },
        { phase: "exhale", duration: 6 },
      ];
      let c = 0,
        h = t[0].duration;
      (j(t[0].phase), T(h));
      const M = setInterval(() => {
        (h--, T(h), h === 0 && ((c = (c + 1) % t.length), (h = t[c].duration), j(t[c].phase), T(h)));
      }, 1e3);
      return () => clearInterval(M);
    }, [l]));
  const K = (t) => {
      const c = Math.floor(t / 60),
        h = t % 60;
      return `${c}:${h.toString().padStart(2, "0")}`;
    },
    Z = () => {
      (f(!1), C(300));
    },
    Se = () => {
      var h, M;
      const t = new Date().toISOString().split("T")[0],
        c = P.getState().dailyCards[t];
      return {
        mood: (h = c == null ? void 0 : c.middayPulseCheck) == null ? void 0 : h.mood,
        craving: (M = c == null ? void 0 : c.middayPulseCheck) == null ? void 0 : M.craving,
      };
    };
  n.useEffect(
    () => () => {
      (A.current.forEach((t) => clearTimeout(t)), A.current.clear());
    },
    [],
  );
  const V = (t) => {
      const c = Se(),
        h = b(t, c),
        M = A.current.get(h);
      M && clearTimeout(M);
      const Ie = setTimeout(
        () => {
          (J(h), X(t), A.current.delete(h));
        },
        10 * 60 * 1e3,
      );
      A.current.set(h, Ie);
    },
    Ce = [
      {
        name: "Lifeline Australia",
        number: "13 11 14",
        tel: "131114",
        description: "24/7 crisis support and suicide prevention",
        testId: "link-lifeline",
      },
      {
        name: "Alcohol & Drug Info Service",
        number: "1800 250 015",
        tel: "1800250015",
        description: "24/7 information and support",
        testId: "link-drug-support",
      },
      {
        name: "Beyond Blue",
        number: "1300 22 4636",
        tel: "1300224636",
        description: "Depression, anxiety and mental health support",
        testId: "link-beyond-blue",
      },
      {
        name: "Suicide Call Back Service",
        number: "1300 659 467",
        tel: "1300659467",
        description: "24/7 suicide prevention counselling",
        testId: "link-suicide-callback",
      },
    ],
    ke = [
      {
        title: "5-4-3-2-1 Grounding",
        steps: [
          "Name 5 things you can see",
          "Name 4 things you can touch",
          "Name 3 things you can hear",
          "Name 2 things you can smell",
          "Name 1 thing you can taste",
        ],
      },
      {
        title: "Physical Grounding",
        steps: [
          "Place your feet flat on the floor",
          "Press your hands together",
          "Grip the arms of your chair",
          "Touch something cold or textured",
          "Splash cold water on your face",
        ],
      },
      {
        title: "Mental Grounding",
        steps: [
          "Count backwards from 100 by 7s",
          "Name all the colors you can see",
          "List items in a category (cities, animals, etc.)",
          "Recite a poem, prayer, or song lyrics",
          "Say today's date, time, and your location",
        ],
      },
    ],
    Pe = [
      "Call your sponsor or support person",
      "Go to a meeting (in person or online)",
      "Read recovery literature",
      "Practice the Serenity Prayer",
      "Call a fellowship helpline",
      "Text a recovery friend",
      "Go for a walk",
      "Listen to recovery podcasts",
      "Write in your journal",
      "This too shall pass - ride the wave",
    ],
    Te = () => {
      switch (x) {
        case "inhale":
          return "Breathe in slowly through your nose";
        case "hold":
          return "Hold your breath gently";
        case "exhale":
          return "Breathe out slowly through your mouth";
      }
    },
    Me = () => {
      switch (x) {
        case "inhale":
          return "text-blue-500";
        case "hold":
          return "text-amber-500";
        case "exhale":
          return "text-green-500";
      }
    },
    Ee = () => {
      (U((a == null ? void 0 : a.sponsorName) || ""), Q((a == null ? void 0 : a.sponsorPhone) || ""), w(!0));
    },
    Le = () => {
      (d({ sponsorName: R.trim() || void 0, sponsorPhone: q.trim() || void 0 }),
        g({ title: "Sponsor info saved", description: "Your sponsor contact information has been updated." }),
        w(!1));
    };
  return e.jsxs("div", {
    className: "max-w-3xl mx-auto px-6 pb-8 sm:pb-12 pt-8",
    children: [
      e.jsxs("header", {
        className: "text-center mb-8",
        children: [
          e.jsx("div", {
            className: "w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mx-auto mb-4",
            children: e.jsx(Oe, { className: "h-8 w-8 text-destructive" }),
          }),
          e.jsx("h1", {
            className: "text-3xl font-semibold text-foreground mb-2",
            "data-testid": "text-emergency-title",
            children: "Emergency Help",
          }),
          e.jsx("p", {
            className: "text-base text-muted-foreground",
            children: "You're not alone. Help is available right now.",
          }),
        ],
      }),
      e.jsxs("div", {
        className: "space-y-6",
        children: [
          D
            ? e.jsxs(p, {
                className: "bg-primary/10 border-primary/30",
                children: [
                  e.jsx(y, {
                    children: e.jsxs(v, {
                      className: "flex items-center gap-2 text-primary",
                      children: [e.jsx(Y, { className: "h-5 w-5" }), "Your Safety Plan"],
                    }),
                  }),
                  e.jsxs(N, {
                    children: [
                      e.jsx("p", {
                        className: "text-sm text-muted-foreground mb-4",
                        children: "Your personalized safety plan is ready. Open it when you need support.",
                      }),
                      e.jsxs(r, {
                        onClick: () => s(!0),
                        className: "w-full min-h-[44px]",
                        size: "lg",
                        children: [e.jsx(Y, { className: "h-5 w-5 mr-2" }), "Open Safety Plan"],
                      }),
                    ],
                  }),
                ],
              })
            : e.jsxs(p, {
                className: "bg-primary/5 border-primary/20",
                children: [
                  e.jsx(y, {
                    children: e.jsxs(v, {
                      className: "flex items-center gap-2 text-primary",
                      children: [e.jsx(Y, { className: "h-5 w-5" }), "Create Your Safety Plan"],
                    }),
                  }),
                  e.jsxs(N, {
                    children: [
                      e.jsx("p", {
                        className: "text-sm text-muted-foreground mb-4",
                        children:
                          "Build a personalized safety plan when you're stable. It will be ready when you need it most.",
                      }),
                      e.jsxs(r, {
                        onClick: () => u(!0),
                        className: "w-full min-h-[44px]",
                        size: "lg",
                        children: [e.jsx(Y, { className: "h-5 w-5 mr-2" }), "Create Safety Plan"],
                      }),
                    ],
                  }),
                ],
              }),
          e.jsx(_e, {}),
          e.jsxs(p, {
            className: "bg-destructive/5 border-destructive/20",
            children: [
              e.jsx(y, {
                children: e.jsxs(v, {
                  className: "flex items-center gap-2 text-destructive",
                  children: [e.jsx(ye, { className: "h-5 w-5" }), "Crisis Lines - Available 24/7"],
                }),
              }),
              e.jsx(N, {
                className: "space-y-3",
                children: Ce.map((t) =>
                  e.jsxs(
                    "div",
                    {
                      className: "flex justify-between items-start gap-4",
                      children: [
                        e.jsxs("div", {
                          className: "flex-1",
                          children: [
                            e.jsx("div", { className: "font-semibold", children: t.name }),
                            e.jsx("div", { className: "text-sm text-muted-foreground", children: t.description }),
                          ],
                        }),
                        e.jsx("a", {
                          href: `tel:${t.tel}`,
                          className: "text-primary font-bold hover:underline text-lg whitespace-nowrap",
                          "data-testid": t.testId,
                          children: t.number,
                        }),
                      ],
                    },
                    t.tel,
                  ),
                ),
              }),
            ],
          }),
          e.jsxs(p, {
            className: "bg-primary/5 border-primary/20",
            children: [
              e.jsx(y, {
                children: e.jsxs(v, {
                  className: "flex items-center gap-2 text-primary",
                  children: [e.jsx(ie, { className: "h-5 w-5" }), "NA Australia Fellowship Support"],
                }),
              }),
              e.jsxs(N, {
                className: "space-y-4",
                children: [
                  e.jsxs("div", {
                    className: "flex justify-between items-start gap-4",
                    children: [
                      e.jsxs("div", {
                        className: "flex-1",
                        children: [
                          e.jsx("div", { className: "font-semibold", children: "NA Helpline" }),
                          e.jsx("div", {
                            className: "text-sm text-muted-foreground",
                            children: "24/7 recovery support and information",
                          }),
                        ],
                      }),
                      e.jsx("a", {
                        href: "tel:1300652820",
                        className: "text-primary font-bold hover:underline text-lg whitespace-nowrap",
                        "data-testid": "link-na-helpline",
                        children: "1300 652 820",
                      }),
                    ],
                  }),
                  e.jsx(ee, {}),
                  e.jsxs("div", {
                    className: "space-y-2",
                    children: [
                      e.jsxs("div", {
                        className: "flex justify-between items-start gap-4",
                        children: [
                          e.jsxs("div", {
                            className: "flex-1",
                            children: [
                              e.jsx("div", { className: "font-semibold", children: "Meeting Info Line" }),
                              e.jsx("div", {
                                className: "text-sm text-muted-foreground",
                                children: "Call or SMS for nearby meetings",
                              }),
                            ],
                          }),
                          e.jsx("div", {
                            className: "flex flex-col items-end gap-1",
                            children: e.jsx("a", {
                              href: "tel:0488811247",
                              className: "text-primary font-bold hover:underline text-lg whitespace-nowrap",
                              "data-testid": "link-na-meeting-voice",
                              children: "0488 811 247",
                            }),
                          }),
                        ],
                      }),
                      e.jsx("div", {
                        className: "flex gap-2 justify-end",
                        children: e.jsx("a", {
                          href: "sms:0488811247",
                          className: "inline-block",
                          children: e.jsxs(r, {
                            size: "sm",
                            variant: "outline",
                            "data-testid": "button-sms-meeting",
                            children: [e.jsx(re, { className: "h-4 w-4 mr-2" }), "SMS for Meetings"],
                          }),
                        }),
                      }),
                      e.jsxs("div", {
                        className: "text-xs text-muted-foreground mt-2 p-3 bg-muted/30 rounded-md",
                        children: [
                          e.jsx("strong", { children: "SMS Tip:" }),
                          ' Text your postcode and state (e.g., "2000 NSW") to receive a list of meetings in your area within the next 24 hours.',
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
          e.jsx(Je, {
            sponsorName: a == null ? void 0 : a.sponsorName,
            sponsorPhone: a == null ? void 0 : a.sponsorPhone,
            onEdit: Ee,
            testId: "sponsor-card",
          }),
          e.jsxs(p, {
            className: "bg-primary/5 border-primary/20",
            children: [
              e.jsx(y, {
                children: e.jsxs(v, {
                  className: "flex items-center gap-2",
                  children: [e.jsx(te, { className: "h-5 w-5" }), "Recovery Scenes"],
                }),
              }),
              e.jsxs(N, {
                children: [
                  e.jsx("p", {
                    className: "text-sm text-muted-foreground mb-4",
                    children:
                      "Open a situation-specific playbook for your current moment. These scenes help you navigate high-risk situations with prepared actions.",
                  }),
                  e.jsx(Ye, { variant: "button" }),
                ],
              }),
            ],
          }),
          e.jsx("a", {
            href: "https://www.na.org.au/multi/searchable-map/",
            target: "_blank",
            rel: "noopener noreferrer",
            className: "block",
            children: e.jsxs(r, {
              variant: "default",
              size: "lg",
              className: "w-full h-16 text-lg",
              "data-testid": "button-find-meeting",
              children: [e.jsx(ie, { className: "h-6 w-6 mr-3" }), "Find NA Meeting Near Me"],
            }),
          }),
          e.jsxs("div", {
            className: "grid gap-4 sm:grid-cols-2",
            children: [
              e.jsxs(r, {
                variant: o ? "default" : "outline",
                className: "h-24 flex-col gap-2",
                onClick: () => {
                  o ? Z() : (V("timer"), f(!0));
                },
                "data-testid": "button-timer",
                children: [
                  o ? e.jsx(ve, { className: "h-8 w-8 animate-spin" }) : e.jsx(qe, { className: "h-8 w-8" }),
                  e.jsx("span", { className: "font-medium", children: o ? "Stop Timer" : "5 Minute Timer" }),
                ],
              }),
              e.jsxs(r, {
                variant: l ? "default" : "outline",
                className: "h-24 flex-col gap-2",
                onClick: () => {
                  l ? k(!1) : (V("breathing"), k(!0));
                },
                "data-testid": "button-breathing",
                children: [
                  e.jsx(pe, { className: "h-8 w-8" }),
                  e.jsx("span", { className: "font-medium", children: l ? "Stop Breathing" : "Breathing Exercise" }),
                ],
              }),
              e.jsxs(r, {
                variant: $ ? "default" : "outline",
                className: "h-24 flex-col gap-2",
                onClick: () => {
                  $ ? I(!1) : (V("grounding"), I(!0));
                },
                "data-testid": "button-grounding",
                children: [
                  e.jsx(ie, { className: "h-8 w-8" }),
                  e.jsx("span", { className: "font-medium", children: "Grounding Techniques" }),
                ],
              }),
              e.jsxs(r, {
                variant: W ? "default" : "outline",
                className: "h-24 flex-col gap-2",
                onClick: () => {
                  W ? E(!1) : (V("mindfulness"), E(!0));
                },
                "data-testid": "button-mindfulness",
                children: [
                  e.jsx(oe, { className: "h-8 w-8" }),
                  e.jsx("span", { className: "font-medium", children: "Mindfulness Pack" }),
                ],
              }),
              e.jsxs(r, {
                variant: O ? "default" : "outline",
                className: "h-24 flex-col gap-2",
                onClick: () => {
                  O ? L(!1) : (V("coping-strategies"), L(!0));
                },
                "data-testid": "button-coping",
                children: [
                  e.jsx(Re, { className: "h-8 w-8" }),
                  e.jsx("span", { className: "font-medium", children: "Coping Strategies" }),
                ],
              }),
            ],
          }),
          o &&
            e.jsxs(p, {
              className: "border-primary bg-primary/5",
              children: [
                e.jsx(y, { children: e.jsx(v, { className: "text-center", children: "Just Wait - This Will Pass" }) }),
                e.jsxs(N, {
                  children: [
                    e.jsx("div", {
                      className: "text-7xl font-bold text-center text-primary mb-4",
                      "data-testid": "text-timer",
                      children: K(S),
                    }),
                    e.jsx("p", {
                      className: "text-center text-muted-foreground mb-4",
                      children: "You're doing great. Ride this wave. It will pass.",
                    }),
                    e.jsx("div", {
                      className: "text-center text-sm text-muted-foreground",
                      children: "Use this time to breathe, pray, or just be still.",
                    }),
                  ],
                }),
              ],
            }),
          l &&
            e.jsxs(p, {
              className: "border-primary transition-colors duration-1000",
              children: [
                e.jsx(y, { children: e.jsx(v, { className: "text-center", children: "Box Breathing Exercise" }) }),
                e.jsxs(N, {
                  className: "space-y-6",
                  children: [
                    e.jsx("div", {
                      className: `text-8xl font-bold text-center transition-colors duration-500 ${Me()}`,
                      "data-testid": "text-breathing-count",
                      children: F,
                    }),
                    e.jsxs("div", {
                      className: "text-center space-y-2",
                      children: [
                        e.jsx("div", {
                          className: "text-2xl font-semibold",
                          "data-testid": "text-breathing-phase",
                          children: x.toUpperCase(),
                        }),
                        e.jsx("div", { className: "text-muted-foreground", children: Te() }),
                      ],
                    }),
                    e.jsxs("div", {
                      className: "flex justify-center gap-2",
                      children: [
                        e.jsx(G, { variant: x === "inhale" ? "default" : "outline", children: "Inhale 4s" }),
                        e.jsx(G, { variant: x === "hold" ? "default" : "outline", children: "Hold 4s" }),
                        e.jsx(G, { variant: x === "exhale" ? "default" : "outline", children: "Exhale 6s" }),
                      ],
                    }),
                  ],
                }),
              ],
            }),
          W && e.jsx(Xe, {}),
          $ &&
            e.jsxs("div", {
              className: "space-y-4",
              children: [
                e.jsx("h2", { className: "text-xl font-semibold", children: "Grounding Techniques" }),
                e.jsx("p", {
                  className: "text-muted-foreground text-sm",
                  children: "These exercises help you reconnect with the present moment and calm your nervous system.",
                }),
                ke.map((t, c) =>
                  e.jsxs(
                    p,
                    {
                      children: [
                        e.jsx(y, { children: e.jsx(v, { className: "text-lg", children: t.title }) }),
                        e.jsx(N, {
                          children: e.jsx("ol", {
                            className: "space-y-2",
                            children: t.steps.map((h, M) =>
                              e.jsxs(
                                "li",
                                {
                                  className: "flex gap-3",
                                  children: [
                                    e.jsxs("span", { className: "font-semibold text-primary", children: [M + 1, "."] }),
                                    e.jsx("span", { children: h }),
                                  ],
                                },
                                M,
                              ),
                            ),
                          }),
                        }),
                      ],
                    },
                    c,
                  ),
                ),
              ],
            }),
          O &&
            e.jsxs(p, {
              children: [
                e.jsx(y, {
                  children: e.jsxs(v, {
                    className: "flex items-center gap-2",
                    children: [e.jsx(re, { className: "h-5 w-5" }), "Coping Strategies for Cravings"],
                  }),
                }),
                e.jsxs(N, {
                  children: [
                    e.jsx("p", {
                      className: "text-sm text-muted-foreground mb-4",
                      children: "Remember these strategies when you're struggling:",
                    }),
                    e.jsx("ul", {
                      className: "space-y-2",
                      children: Pe.map((t, c) =>
                        e.jsxs(
                          "li",
                          {
                            className: "flex gap-3 items-start",
                            children: [
                              e.jsx("div", { className: "w-2 h-2 rounded-full bg-primary mt-2 flex-shrink-0" }),
                              e.jsx("span", { children: t }),
                            ],
                          },
                          c,
                        ),
                      ),
                    }),
                    e.jsx(ee, { className: "my-4" }),
                    e.jsx("div", {
                      className: "text-center text-sm text-muted-foreground italic",
                      children: `"This too shall pass. Just for today, I don't have to use."`,
                    }),
                  ],
                }),
              ],
            }),
          e.jsx(p, {
            className: "bg-muted/30",
            children: e.jsxs(N, {
              className: "pt-6",
              children: [
                e.jsxs("h3", {
                  className: "font-semibold mb-3 flex items-center gap-2",
                  children: [e.jsx(pe, { className: "h-4 w-4 text-primary" }), "Remember"],
                }),
                e.jsxs("div", {
                  className: "space-y-2 text-sm text-muted-foreground",
                  children: [
                    e.jsx("p", { children: "• Cravings are temporary - they will pass" }),
                    e.jsx("p", { children: "• You have the tools to get through this" }),
                    e.jsx("p", { children: "• Reaching out is a sign of strength, not weakness" }),
                    e.jsx("p", { children: "• One day at a time - you've got this" }),
                  ],
                }),
              ],
            }),
          }),
          e.jsx(z, {
            open: ae,
            onOpenChange: w,
            children: e.jsxs(H, {
              "data-testid": "dialog-sponsor",
              children: [
                e.jsx(je, { children: e.jsx(Ne, { children: "Sponsor Contact Info" }) }),
                e.jsxs("div", {
                  className: "space-y-4 py-4",
                  children: [
                    e.jsxs("div", {
                      className: "space-y-2",
                      children: [
                        e.jsx(se, { htmlFor: "sponsor-name", children: "Sponsor Name" }),
                        e.jsx(me, {
                          id: "sponsor-name",
                          value: R,
                          onChange: (t) => U(t.target.value),
                          placeholder: "Enter sponsor's name",
                          "data-testid": "input-sponsor-name",
                        }),
                      ],
                    }),
                    e.jsxs("div", {
                      className: "space-y-2",
                      children: [
                        e.jsx(se, { htmlFor: "sponsor-phone", children: "Phone Number" }),
                        e.jsx(me, {
                          id: "sponsor-phone",
                          type: "tel",
                          value: q,
                          onChange: (t) => Q(t.target.value),
                          placeholder: "Enter phone number",
                          "data-testid": "input-sponsor-phone",
                        }),
                      ],
                    }),
                  ],
                }),
                e.jsxs(Ue, {
                  children: [
                    e.jsx(r, {
                      variant: "outline",
                      onClick: () => w(!1),
                      "data-testid": "button-cancel",
                      children: "Cancel",
                    }),
                    e.jsx(r, { onClick: Le, "data-testid": "button-save", children: "Save" }),
                  ],
                }),
              ],
            }),
          }),
          B &&
            e.jsx(Ke, {
              usageId: B,
              toolName: ne,
              open: !!B,
              onOpenChange: (t) => {
                t || (J(null), X(""));
              },
            }),
          e.jsx(Ze, {}),
          e.jsx(z, {
            open: _,
            onOpenChange: s,
            children: e.jsx(H, {
              className: "max-w-4xl max-h-[90vh] overflow-y-auto p-0",
              children: e.jsx(be, { onClose: () => s(!1) }),
            }),
          }),
          e.jsx(z, {
            open: m,
            onOpenChange: u,
            children: e.jsx(H, {
              className: "max-w-4xl max-h-[90vh] overflow-y-auto p-0",
              children: e.jsx(we, {
                onComplete: () => {
                  (u(!1), s(!0));
                },
                onCancel: () => u(!1),
              }),
            }),
          }),
        ],
      }),
    ],
  });
}
export { Os as default };
