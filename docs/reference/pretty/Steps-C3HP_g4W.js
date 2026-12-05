import { j as e } from "./vendor-ui-BH4o8ZjN.js";
import { u as F, r as c } from "./vendor-react-DDFP909V.js";
import {
  c as T,
  C as p,
  a as w,
  b as j,
  u as C,
  q as K,
  f as h,
  l as v,
  S as m,
  m as P,
  r as U,
  n as Y,
} from "./index-BvL1uxkl.js";
import { B as Q } from "./badge-Bqerwj3l.js";
import { C as J } from "./check-wcA01S1z.js";
import { L as V } from "./lock-t-Q_W7CS.js";
import { C as R } from "./chevron-right-COgSQvRD.js";
import { T as X } from "./textarea-B2mGJUgk.js";
import { P as Z } from "./progress-DctNXYlJ.js";
import { e as ee } from "./export-BSqySDGF.js";
import { l as se, a as te } from "./contentLoader-hmWmjc4z.js";
import { S as ae } from "./ShareBadge-C0VYSJ4B.js";
import { S as re } from "./sparkles-CuCd_Sy0.js";
import { C as ne } from "./chevron-left-DMkiVgQT.js";
import "./vendor-utils-BCmzG2VI.js";
import "./vendor-animations-Bl0yB18n.js";
import "./dropdown-menu-CZtIg_Kx.js";
import "./circle-C2eXnEwe.js";
/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */ const le = T("ArrowLeft", [
  ["path", { d: "m12 19-7-7 7-7", key: "1l729n" }],
  ["path", { d: "M19 12H5", key: "x3x0zl" }],
]);
/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */ const ie = T("ArrowRight", [
  ["path", { d: "M5 12h14", key: "1ays0h" }],
  ["path", { d: "m12 5 7 7-7 7", key: "xquz4c" }],
]);
function oe({ steps: y, onSelect: r, currentStep: x }) {
  return e.jsxs("div", {
    className: "space-y-4",
    "data-testid": "step-selector",
    children: [
      e.jsx("h2", { className: "text-lg font-semibold text-foreground", children: "All Steps" }),
      e.jsx("div", {
        className: "space-y-2",
        children: y.map((t) => {
          const i = x === t.number,
            o = !t.completed && !i && t.number > (x || 1);
          return e.jsx(
            p,
            {
              className: w(
                "cursor-pointer hover-elevate transition-all duration-200 glow-card",
                i && "border-primary/50",
                t.completed && "border-[hsl(var(--status-completed))]/30",
                o && "opacity-60",
              ),
              onClick: () => !o && r(t.number),
              "data-testid": `step-card-${t.number}`,
              children: e.jsx(j, {
                className: "p-4",
                children: e.jsxs("div", {
                  className: "flex items-center gap-4",
                  children: [
                    e.jsx("div", {
                      className: w(
                        "flex items-center justify-center w-10 h-10 rounded-full shrink-0 transition-colors",
                        t.completed && "bg-[hsl(var(--status-completed))]/20",
                        i && "bg-primary/20 border-2 border-primary/50",
                        o && "bg-[hsl(var(--status-locked))]/20",
                      ),
                      children: t.completed
                        ? e.jsx(J, { className: w("h-5 w-5", "text-[hsl(var(--status-completed))]") })
                        : i
                          ? e.jsx("span", { className: "text-sm font-bold text-primary", children: t.number })
                          : e.jsx(V, { className: "h-5 w-5 text-[hsl(var(--status-locked))]" }),
                    }),
                    e.jsxs("div", {
                      className: "flex-1 min-w-0",
                      children: [
                        e.jsxs("div", {
                          className: "flex items-center gap-2 mb-1",
                          children: [
                            e.jsxs("span", {
                              className: w(
                                "text-base font-semibold",
                                t.completed && "text-[hsl(var(--status-completed))]",
                                i && "text-primary",
                                o && "text-[hsl(var(--status-locked))]",
                              ),
                              children: ["Step ", t.number],
                            }),
                            i &&
                              e.jsx(Q, { variant: "current", className: "text-xs px-2 py-0.5", children: "Current" }),
                          ],
                        }),
                        e.jsx("p", { className: "text-sm text-muted-foreground line-clamp-1", children: t.title }),
                      ],
                    }),
                    !o && e.jsx(R, { className: "h-5 w-5 text-muted-foreground shrink-0" }),
                  ],
                }),
              }),
            },
            t.number,
          );
        }),
      }),
    ],
  });
}
function Ae() {
  var E;
  const [, y] = F(),
    [r, x] = c.useState(null),
    [t, i] = c.useState(null),
    [o, S] = c.useState(!1),
    [q, W] = c.useState(new Map()),
    [l, N] = c.useState(0),
    B = C((s) => s.saveStepAnswer),
    u = C((s) => s.getStepAnswers),
    z = C((s) => s.stepAnswers);
  (c.useEffect(() => {
    se().then((s) => {
      const a = new Map();
      (s.forEach((n, f) => {
        a.set(f, n.questions.length);
      }),
        W(a));
    });
  }, []),
    c.useEffect(() => {
      r !== null
        ? (S(!0),
          te(r)
            .then((s) => {
              if ((i(s), S(!1), s)) {
                const a = u(r),
                  n = s.questions.findIndex((f) => {
                    const d = a.find((b) => b.questionId === f.id);
                    return !d || !d.answer.trim();
                  });
                N(n >= 0 ? n : 0);
              }
            })
            .catch(() => {
              S(!1);
            }))
        : (i(null), N(0));
    }, [r, u]));
  const k = c.useMemo(
      () =>
        Array.from({ length: 12 }, (s, a) => {
          const n = a + 1,
            f = u(n),
            d = q.get(n) || 0,
            b = f.filter((_) => _.answer.trim()).length;
          return {
            number: n,
            title:
              {
                1: "We admitted we were powerless",
                2: "Came to believe in a Power greater",
                3: "Made a decision to turn our will",
                4: "Made a searching and fearless inventory",
                5: "Admitted to God, to ourselves, and to another",
                6: "Were entirely ready to have God remove",
                7: "Humbly asked Him to remove our shortcomings",
                8: "Made a list of all persons we had harmed",
                9: "Made direct amends to such people",
                10: "Continued to take personal inventory",
                11: "Sought through prayer and meditation",
                12: "Having had a spiritual awakening",
              }[n] || `Step ${n}`,
            completed: d > 0 && b === d,
            progress: d > 0 ? Math.round((b / d) * 100) : 0,
          };
        }),
      [u, q, z],
    ),
    H = (s, a) => {
      r && (B({ questionId: s, stepNumber: r, answer: a, updatedAtISO: new Date().toISOString() }), Y.light());
    },
    O = () => {
      if (r) {
        const s = u(r);
        ee(r, s);
      }
    },
    D = () => {
      l > 0 && N(l - 1);
    },
    G = () => {
      t && l < t.questions.length - 1 && N(l + 1);
    },
    g = ((E = k.find((s) => !s.completed)) == null ? void 0 : E.number) || 1,
    A = k.find((s) => s.number === g);
  if (r === null)
    return e.jsxs("div", {
      className: "max-w-3xl mx-auto px-6 pb-8 sm:pb-12 pt-6",
      children: [
        e.jsx("header", {
          className: "space-y-4 mb-8",
          children: e.jsxs("div", {
            className: "flex items-center gap-2",
            children: [
              e.jsx(K, { className: "h-6 w-6 text-primary" }),
              e.jsxs("div", {
                children: [
                  e.jsx("h1", { className: "text-3xl font-bold tracking-tight", children: "Step Work" }),
                  e.jsx("p", {
                    className: "text-sm text-muted-foreground mt-1.5",
                    children: "Work through the 12 steps at your own pace with your sponsor.",
                  }),
                ],
              }),
            ],
          }),
        }),
        A &&
          e.jsx(p, {
            className: "mb-6 bg-card-gradient-strong glow-card border-primary/30",
            children: e.jsxs(j, {
              className: "p-6",
              children: [
                e.jsxs("div", {
                  className: "flex items-start justify-between mb-4",
                  children: [
                    e.jsx("span", {
                      className: "text-xs font-semibold text-muted-foreground uppercase tracking-wide",
                      children: "CURRENTLY WORKING ON",
                    }),
                    e.jsx(Q, { variant: "current", className: "text-xs", children: "In Progress" }),
                  ],
                }),
                e.jsxs("div", {
                  className: "mb-4",
                  children: [
                    e.jsxs("h2", { className: "text-2xl font-bold text-foreground mb-2", children: ["Step ", g] }),
                    e.jsx("p", { className: "text-sm text-muted-foreground line-clamp-2", children: A.title }),
                  ],
                }),
                e.jsxs(h, {
                  variant: "default",
                  className: "w-full",
                  onClick: () => x(g),
                  children: ["Continue Working", e.jsx(ie, { className: "ml-2 h-4 w-4" })],
                }),
              ],
            }),
          }),
        e.jsx(oe, { steps: k, onSelect: x, currentStep: g }),
      ],
    });
  const $ = u(r),
    L = $.filter((s) => s.answer.trim()).length,
    I = (t == null ? void 0 : t.questions.length) || 0,
    M = I > 0 ? Math.round((L / I) * 100) : 0;
  return e.jsxs("div", {
    className: "max-w-3xl mx-auto px-6 pb-8 sm:pb-12 pt-6",
    children: [
      e.jsxs("header", {
        className: "flex items-center gap-4 mb-8",
        children: [
          e.jsx(h, {
            variant: "outline",
            size: "icon",
            onClick: () => x(null),
            "data-testid": "button-back",
            "aria-label": "Back to step list",
            children: e.jsx(le, { className: "h-4 w-4" }),
          }),
          e.jsxs("div", {
            children: [
              e.jsx("h1", {
                className: "text-3xl font-bold tracking-tight",
                children: (t == null ? void 0 : t.title) || `Step ${r}`,
              }),
              (t == null ? void 0 : t.subtitle) &&
                e.jsx("p", { className: "text-sm text-muted-foreground mt-1.5", children: t.subtitle }),
            ],
          }),
        ],
      }),
      o &&
        e.jsxs("div", {
          className: "space-y-8",
          children: [
            e.jsx(p, {
              children: e.jsxs(v, {
                children: [e.jsx(m, { className: "h-5 w-40 mb-3" }), e.jsx(m, { className: "h-7 w-full" })],
              }),
            }),
            e.jsxs("div", {
              className: "space-y-6",
              children: [
                e.jsx(m, { className: "h-3 w-full" }),
                e.jsxs(p, {
                  children: [
                    e.jsxs(v, {
                      children: [
                        e.jsx(m, { className: "h-5 w-32 mb-3" }),
                        e.jsx(m, { className: "h-7 w-3/4 mb-3" }),
                        e.jsx(m, { className: "h-5 w-full" }),
                      ],
                    }),
                    e.jsx(j, { children: e.jsx(m, { className: "h-40 w-full" }) }),
                  ],
                }),
              ],
            }),
          ],
        }),
      !o &&
        !t &&
        e.jsx("div", {
          className: "text-center py-16 text-muted-foreground",
          children: e.jsx("p", {
            className: "text-base",
            children: "Step content not available. Please import step questions in Settings.",
          }),
        }),
      !o &&
        t &&
        t.questions.length > 0 &&
        e.jsxs("div", {
          className: "space-y-8",
          children: [
            t.overviewLabels &&
              t.overviewLabels.length > 0 &&
              e.jsxs(p, {
                children: [
                  e.jsx(v, { children: e.jsx(P, { className: "text-lg", children: "Key Themes" }) }),
                  e.jsx(j, {
                    children: e.jsx("div", {
                      className: "flex flex-wrap gap-3",
                      children: t.overviewLabels.map((s) =>
                        e.jsx(
                          "span",
                          {
                            className: "px-4 py-2 bg-primary/10 text-primary rounded-full text-sm font-medium",
                            children: s,
                          },
                          s,
                        ),
                      ),
                    }),
                  }),
                ],
              }),
            e.jsxs("div", {
              className: "space-y-6",
              children: [
                e.jsx("div", {
                  className: "flex items-center justify-between gap-6",
                  children: e.jsxs("div", {
                    className: "flex-1",
                    children: [
                      e.jsxs("div", {
                        className: "flex items-center justify-between mb-3",
                        children: [
                          e.jsxs("p", {
                            className: "text-base font-medium",
                            children: ["Question ", l + 1, " of ", t.questions.length],
                          }),
                          e.jsxs("p", {
                            className: "text-sm text-muted-foreground",
                            children: [L, " answered • ", M, "% complete"],
                          }),
                        ],
                      }),
                      e.jsx(Z, { value: M, className: "h-3" }),
                    ],
                  }),
                }),
                (() => {
                  const s = t.questions[l],
                    a = $.find((n) => n.questionId === s.id);
                  return e.jsxs(
                    p,
                    {
                      "data-testid": `question-${s.id}`,
                      role: "article",
                      "aria-labelledby": `question-title-${s.id}`,
                      children: [
                        e.jsxs(v, {
                          children: [
                            e.jsxs("div", {
                              className: "flex items-start justify-between gap-4",
                              children: [
                                e.jsxs("div", {
                                  className: "flex-1",
                                  children: [
                                    s.section &&
                                      e.jsx("p", {
                                        className: "text-xs font-semibold text-primary uppercase tracking-wide mb-2",
                                        "aria-label": "Section",
                                        children: s.section,
                                      }),
                                    e.jsx(P, {
                                      className: "text-lg leading-relaxed",
                                      id: `question-title-${s.id}`,
                                      children: s.prompt,
                                    }),
                                  ],
                                }),
                                (a == null ? void 0 : a.answer) &&
                                  e.jsx(ae, { itemType: "step-entry", itemId: s.id, size: "sm" }),
                              ],
                            }),
                            s.help &&
                              e.jsx("p", {
                                className: "text-sm text-muted-foreground mt-2",
                                id: `question-help-${s.id}`,
                                children: s.help,
                              }),
                            e.jsx("div", {
                              className: "mt-3",
                              children: e.jsxs(h, {
                                variant: "outline",
                                size: "sm",
                                onClick: () => {
                                  (sessionStorage.setItem(
                                    "copilot_initial_message",
                                    `I'm working on Step ${r}, Question ${l + 1}: "${s.prompt}". Can you help me think through this?`,
                                  ),
                                    y("/ai-sponsor"));
                                },
                                className: "gap-2",
                                children: [e.jsx(re, { className: "h-3 w-3" }), "Ask Copilot"],
                              }),
                            }),
                          ],
                        }),
                        e.jsxs(j, {
                          className: "space-y-6",
                          children: [
                            e.jsxs("div", {
                              children: [
                                e.jsxs("label", {
                                  htmlFor: `answer-${s.id}`,
                                  className: "sr-only",
                                  children: ["Your answer to: ", s.prompt],
                                }),
                                e.jsx(X, {
                                  id: `answer-${s.id}`,
                                  placeholder: "Write your answer...",
                                  value: (a == null ? void 0 : a.answer) || "",
                                  onChange: (n) => H(s.id, n.target.value),
                                  className: "min-h-56 text-base",
                                  "data-testid": `answer-${s.id}`,
                                  "aria-describedby": s.help ? `question-help-${s.id}` : void 0,
                                  "aria-label": `Answer for question ${l + 1} of ${t.questions.length}`,
                                  autoFocus: !0,
                                }),
                              ],
                            }),
                            e.jsxs("p", {
                              className: "text-xs text-muted-foreground flex items-center gap-2",
                              children: [
                                e.jsx("span", { children: "Auto-saves as you type" }),
                                (a == null ? void 0 : a.answer) &&
                                  e.jsx("span", { className: "text-green-600", children: "✓ Saved" }),
                              ],
                            }),
                            e.jsxs("div", {
                              className: "flex items-center justify-between gap-3 pt-4",
                              children: [
                                e.jsxs(h, {
                                  variant: "outline",
                                  onClick: D,
                                  disabled: l === 0,
                                  "data-testid": "button-previous",
                                  className: "gap-2",
                                  children: [e.jsx(ne, { className: "h-4 w-4" }), "Previous"],
                                }),
                                e.jsxs(h, {
                                  variant: "default",
                                  onClick: G,
                                  disabled: l === t.questions.length - 1,
                                  "data-testid": "button-next",
                                  className: "gap-2",
                                  children: ["Next", e.jsx(R, { className: "h-4 w-4" })],
                                }),
                              ],
                            }),
                          ],
                        }),
                      ],
                    },
                    s.id,
                  );
                })(),
              ],
            }),
            l === t.questions.length - 1 &&
              e.jsxs(h, {
                variant: "outline",
                className: "w-full gap-2",
                onClick: O,
                "data-testid": "button-export",
                children: [e.jsx(U, { className: "h-4 w-4" }), "Export Step ", r, " Answers"],
              }),
          ],
        }),
    ],
  });
}
export { Ae as default };
