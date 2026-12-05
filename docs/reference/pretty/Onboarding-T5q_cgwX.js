import { j as e } from "./vendor-ui-BH4o8ZjN.js";
import { u as G, r as t } from "./vendor-react-DDFP909V.js";
import { c as I, u as p, C as n, l as c, m as o, p as d, b as m, f as i, D as M, g as R } from "./index-BvL1uxkl.js";
import { I as j } from "./input-BzWLhMD6.js";
import { L as C } from "./label-Cvz-UdO1.js";
import { T as H } from "./textarea-B2mGJUgk.js";
import { P as f } from "./progress-DctNXYlJ.js";
import { d as E, g as $ } from "./time-lf_g_ixL.js";
import { S as J } from "./SafetyPlanBuilder-DiO38-HE.js";
import { H as N } from "./heart-Y2rC4_gs.js";
import { L as _ } from "./lock-t-Q_W7CS.js";
import { C as Q } from "./calendar-D_566OT3.js";
import { S as g } from "./sparkles-CuCd_Sy0.js";
import { S as k } from "./shield-DG7ZwDmj.js";
import { C as S } from "./circle-check-big-BqFfBN84.js";
import "./vendor-utils-BCmzG2VI.js";
import "./vendor-animations-Bl0yB18n.js";
import "./select-BlWMxMqR.js";
import "./chevron-down-D7YHioDF.js";
import "./check-wcA01S1z.js";
import "./plus-BmQU7de2.js";
import "./chevron-right-COgSQvRD.js";
import "./chevron-left-DMkiVgQT.js";
import "./message-square-wodZkxIk.js";
/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */ const Z = I("Globe", [
    ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }],
    ["path", { d: "M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20", key: "13o1zl" }],
    ["path", { d: "M2 12h20", key: "9i4pu4" }],
  ]),
  y = 4;
function ge() {
  const [, P] = G(),
    [a, r] = t.useState(1),
    [x, T] = t.useState(""),
    [h, D] = t.useState(""),
    [v, L] = t.useState("00:00"),
    [b] = t.useState(E()),
    [u, Y] = t.useState(""),
    [B, l] = t.useState(!1),
    F = p((s) => s.setProfile),
    O = p((s) => s.completeOnboarding),
    W = p((s) => s.updateDailyCard),
    w = t.useMemo(() => ((a - 1) / (y - 1)) * 100, [a]),
    z = () => {
      const s = { id: `user_${Date.now()}`, name: x, cleanDate: `${h}T${v}:00.000Z`, timezone: b, hasPasscode: !1 };
      if ((F(s), u.trim())) {
        const A = $(b);
        W(A, { gratitudeItems: [u.trim()] });
      }
      (O(), P("/"));
    };
  return a === 1
    ? e.jsx("div", {
        className: "min-h-screen flex items-center justify-center p-4 bg-background",
        children: e.jsxs(n, {
          className: "w-full max-w-md",
          children: [
            e.jsxs(c, {
              className: "text-center",
              children: [
                e.jsx("div", {
                  className: "w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4",
                  children: e.jsx(N, { className: "h-8 w-8 text-primary" }),
                }),
                e.jsx(o, { className: "text-2xl font-semibold", children: "Recovery Companion" }),
                e.jsx(d, {
                  className: "text-base mt-3",
                  children: "Your private, offline-first companion for recovery.",
                }),
              ],
            }),
            e.jsxs(m, {
              className: "space-y-6",
              children: [
                e.jsxs("div", {
                  className: "space-y-3",
                  children: [
                    e.jsxs("div", {
                      className: "flex gap-3 items-start",
                      children: [
                        e.jsx(_, { className: "h-5 w-5 text-primary shrink-0 mt-0.5" }),
                        e.jsxs("div", {
                          className: "text-sm",
                          children: [
                            e.jsx("p", { className: "font-medium", children: "100% Private" }),
                            e.jsx("p", {
                              className: "text-muted-foreground",
                              children: "Your data never leaves your device",
                            }),
                          ],
                        }),
                      ],
                    }),
                    e.jsxs("div", {
                      className: "flex gap-3 items-start",
                      children: [
                        e.jsx(Z, { className: "h-5 w-5 text-primary shrink-0 mt-0.5" }),
                        e.jsxs("div", {
                          className: "text-sm",
                          children: [
                            e.jsx("p", { className: "font-medium", children: "No sign-up" }),
                            e.jsx("p", { className: "text-muted-foreground", children: "Start using immediately" }),
                          ],
                        }),
                      ],
                    }),
                    e.jsxs("div", {
                      className: "flex gap-3 items-start",
                      children: [
                        e.jsx(Q, { className: "h-5 w-5 text-primary shrink-0 mt-0.5" }),
                        e.jsxs("div", {
                          className: "text-sm",
                          children: [
                            e.jsx("p", { className: "font-medium", children: "Works offline" }),
                            e.jsx("p", { className: "text-muted-foreground", children: "Access anytime, anywhere" }),
                          ],
                        }),
                      ],
                    }),
                  ],
                }),
                e.jsxs("div", {
                  className: "pt-4 space-y-4",
                  children: [
                    e.jsxs("div", {
                      className: "space-y-2",
                      children: [
                        e.jsx(C, { htmlFor: "name", children: "What should we call you?" }),
                        e.jsx(j, {
                          id: "name",
                          value: x,
                          onChange: (s) => T(s.target.value),
                          placeholder: "First name or nickname",
                          autoFocus: !0,
                          "data-testid": "input-name",
                        }),
                      ],
                    }),
                    e.jsxs("div", {
                      className: "space-y-2",
                      children: [
                        e.jsx(C, { htmlFor: "clean-date", children: "When did you start your recovery?" }),
                        e.jsxs("div", {
                          className: "grid grid-cols-2 gap-2",
                          children: [
                            e.jsx(j, {
                              id: "clean-date",
                              type: "date",
                              value: h,
                              onChange: (s) => D(s.target.value),
                              max: new Date().toISOString().split("T")[0],
                              "data-testid": "input-clean-date",
                            }),
                            e.jsx(j, {
                              id: "clean-time",
                              type: "time",
                              value: v,
                              onChange: (s) => L(s.target.value),
                              "data-testid": "input-clean-time",
                            }),
                          ],
                        }),
                      ],
                    }),
                  ],
                }),
                e.jsx(i, {
                  className: "w-full h-11 mt-6",
                  onClick: () => r(2),
                  disabled: !x.trim() || !h,
                  "data-testid": "button-continue-step-1",
                  children: "Continue",
                }),
              ],
            }),
          ],
        }),
      })
    : a === 2
      ? e.jsx("div", {
          className: "min-h-screen flex items-center justify-center p-4 bg-background",
          children: e.jsxs(n, {
            className: "w-full max-w-md",
            children: [
              e.jsxs(c, {
                children: [
                  e.jsxs("div", {
                    className: "flex items-center gap-3",
                    children: [
                      e.jsx(g, { className: "h-6 w-6 text-primary" }),
                      e.jsx(o, { className: "text-xl font-semibold", children: "Quick Win" }),
                    ],
                  }),
                  e.jsx(d, { children: "Name one thing you're grateful for right now" }),
                ],
              }),
              e.jsxs(m, {
                className: "space-y-6",
                children: [
                  e.jsxs("div", {
                    className: "space-y-2",
                    children: [
                      e.jsx(H, {
                        value: u,
                        onChange: (s) => Y(s.target.value),
                        placeholder: "My sobriety, my family, this moment...",
                        className: "resize-none min-h-[100px]",
                        autoFocus: !0,
                        "data-testid": "input-gratitude",
                      }),
                      e.jsx("p", {
                        className: "text-xs text-muted-foreground",
                        children: "Gratitude builds positive habits and helps you see the good in recovery",
                      }),
                    ],
                  }),
                  e.jsx(f, { value: w, className: "h-2" }),
                  e.jsxs("p", {
                    className: "text-center text-sm text-muted-foreground",
                    children: ["Step ", a, " of ", y],
                  }),
                  e.jsxs("div", {
                    className: "flex gap-3 pt-4",
                    children: [
                      e.jsx(i, { variant: "outline", onClick: () => r(3), className: "flex-1", children: "Skip" }),
                      e.jsx(i, {
                        onClick: () => r(3),
                        className: "flex-1",
                        "data-testid": "button-continue-step-2",
                        children: "Continue",
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        })
      : a === 3
        ? e.jsx("div", {
            className: "min-h-screen flex items-center justify-center p-4 bg-background",
            children: e.jsxs(n, {
              className: "w-full max-w-md",
              children: [
                e.jsxs(c, {
                  children: [
                    e.jsxs("div", {
                      className: "flex items-center gap-3",
                      children: [
                        e.jsx(k, { className: "h-6 w-6 text-primary" }),
                        e.jsx(o, { className: "text-xl font-semibold", children: "Create Your Safety Plan" }),
                      ],
                    }),
                    e.jsx(d, {
                      children:
                        "Build a personalized safety plan for when things get tough. You can skip this and create it later.",
                    }),
                  ],
                }),
                e.jsxs(m, {
                  className: "space-y-6",
                  children: [
                    e.jsxs("div", {
                      className: "space-y-3 text-sm",
                      children: [
                        e.jsxs("div", {
                          className: "flex items-start gap-3 p-3 rounded-lg border bg-card",
                          children: [
                            e.jsx(k, { className: "h-5 w-5 text-primary shrink-0 mt-0.5" }),
                            e.jsxs("div", {
                              children: [
                                e.jsx("p", { className: "font-medium", children: "People to contact" }),
                                e.jsx("p", {
                                  className: "text-muted-foreground",
                                  children: "Your sponsor, recovery friends, crisis lines",
                                }),
                              ],
                            }),
                          ],
                        }),
                        e.jsxs("div", {
                          className: "flex items-start gap-3 p-3 rounded-lg border bg-card",
                          children: [
                            e.jsx(N, { className: "h-5 w-5 text-primary shrink-0 mt-0.5" }),
                            e.jsxs("div", {
                              children: [
                                e.jsx("p", { className: "font-medium", children: "Reasons not to use" }),
                                e.jsx("p", {
                                  className: "text-muted-foreground",
                                  children: "Your own words about why you stay clean",
                                }),
                              ],
                            }),
                          ],
                        }),
                        e.jsxs("div", {
                          className: "flex items-start gap-3 p-3 rounded-lg border bg-card",
                          children: [
                            e.jsx(g, { className: "h-5 w-5 text-primary shrink-0 mt-0.5" }),
                            e.jsxs("div", {
                              children: [
                                e.jsx("p", { className: "font-medium", children: "Actions before using" }),
                                e.jsx("p", {
                                  className: "text-muted-foreground",
                                  children: "What to do when cravings hit",
                                }),
                              ],
                            }),
                          ],
                        }),
                      ],
                    }),
                    e.jsx(f, { value: w, className: "h-2" }),
                    e.jsxs("p", {
                      className: "text-center text-sm text-muted-foreground",
                      children: ["Step ", a, " of ", y],
                    }),
                    e.jsxs("div", {
                      className: "flex gap-3 pt-4",
                      children: [
                        e.jsx(i, {
                          variant: "outline",
                          onClick: () => r(4),
                          className: "flex-1",
                          children: "Skip for Now",
                        }),
                        e.jsx(i, {
                          onClick: () => l(!0),
                          className: "flex-1",
                          "data-testid": "button-create-safety-plan",
                          children: "Create Plan",
                        }),
                      ],
                    }),
                  ],
                }),
              ],
            }),
          })
        : a === 4
          ? e.jsx("div", {
              className: "min-h-screen flex items-center justify-center p-4 bg-background",
              children: e.jsxs(n, {
                className: "w-full max-w-md",
                children: [
                  e.jsxs(c, {
                    className: "text-center",
                    children: [
                      e.jsx("div", {
                        className: "w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4",
                        children: e.jsx(S, { className: "h-8 w-8 text-primary" }),
                      }),
                      e.jsx(o, { className: "text-2xl font-semibold", children: "You're All Set!" }),
                      e.jsx(d, { className: "text-base mt-3", children: "Here's what you can do:" }),
                    ],
                  }),
                  e.jsxs(m, {
                    className: "space-y-6",
                    children: [
                      e.jsxs("div", {
                        className: "space-y-3 text-sm",
                        children: [
                          e.jsxs("div", {
                            className:
                              "flex items-start gap-3 p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors",
                            children: [
                              e.jsx(S, { className: "h-5 w-5 text-primary shrink-0 mt-0.5" }),
                              e.jsxs("div", {
                                children: [
                                  e.jsx("p", { className: "font-medium", children: "Track your clean time" }),
                                  e.jsx("p", {
                                    className: "text-muted-foreground",
                                    children: "See your progress every day",
                                  }),
                                ],
                              }),
                            ],
                          }),
                          e.jsxs("div", {
                            className:
                              "flex items-start gap-3 p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors",
                            children: [
                              e.jsx(g, { className: "h-5 w-5 text-primary shrink-0 mt-0.5" }),
                              e.jsxs("div", {
                                children: [
                                  e.jsx("p", { className: "font-medium", children: "Journal your thoughts" }),
                                  e.jsx("p", {
                                    className: "text-muted-foreground",
                                    children: "Record your recovery journey",
                                  }),
                                ],
                              }),
                            ],
                          }),
                          e.jsxs("div", {
                            className:
                              "flex items-start gap-3 p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors",
                            children: [
                              e.jsx(N, { className: "h-5 w-5 text-primary shrink-0 mt-0.5" }),
                              e.jsxs("div", {
                                children: [
                                  e.jsx("p", { className: "font-medium", children: "Work the steps" }),
                                  e.jsx("p", {
                                    className: "text-muted-foreground",
                                    children: "Guided recovery program",
                                  }),
                                ],
                              }),
                            ],
                          }),
                        ],
                      }),
                      e.jsx(f, { value: 100, className: "h-2" }),
                      e.jsx("p", { className: "text-center text-sm text-muted-foreground", children: "Complete!" }),
                      e.jsx(i, {
                        className: "w-full h-11 mt-6",
                        onClick: z,
                        "data-testid": "button-finish-onboarding",
                        children: "Start My Recovery Journey",
                      }),
                    ],
                  }),
                ],
              }),
            })
          : e.jsx(e.Fragment, {
              children: e.jsx(M, {
                open: B,
                onOpenChange: l,
                children: e.jsx(R, {
                  className: "max-w-4xl max-h-[90vh] overflow-y-auto p-0",
                  children: e.jsx(J, {
                    onComplete: () => {
                      (l(!1), r(4));
                    },
                    onCancel: () => {
                      (l(!1), r(4));
                    },
                  }),
                }),
              }),
            });
}
export { ge as default };
