import { j as e } from "./vendor-ui-BH4o8ZjN.js";
import { r as o } from "./vendor-react-DDFP909V.js";
import {
  c as ce,
  t as oe,
  u as B,
  C as f,
  l as g,
  U as de,
  m as N,
  p as v,
  b as y,
  f as n,
  X as L,
} from "./index-BvL1uxkl.js";
import { I as $ } from "./input-BzWLhMD6.js";
import { L as h } from "./label-Cvz-UdO1.js";
import { T as q } from "./textarea-B2mGJUgk.js";
import { P as b } from "./progress-DctNXYlJ.js";
import { S as G, a as _, b as z, c as X, d } from "./select-BlWMxMqR.js";
import { P as E } from "./plus-BmQU7de2.js";
import { C as A } from "./chevron-right-COgSQvRD.js";
import { H as me } from "./heart-Y2rC4_gs.js";
import { C as R } from "./chevron-left-DMkiVgQT.js";
import { M as he } from "./message-square-wodZkxIk.js";
import { S as xe } from "./shield-DG7ZwDmj.js";
/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */ const ue = ce("Lightbulb", [
    [
      "path",
      {
        d: "M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5",
        key: "1gvzjb",
      },
    ],
    ["path", { d: "M9 18h6", key: "x1upvd" }],
    ["path", { d: "M10 22h4", key: "ceow96" }],
  ]),
  J = {
    US: [
      {
        id: "988",
        name: "988 Suicide & Crisis Lifeline",
        phone: "988",
        text: "988",
        description: "Free, confidential support available 24/7",
        region: "US",
      },
      {
        id: "crisis-text",
        name: "Crisis Text Line",
        text: "741741",
        description: "Text HOME to 741741 for 24/7 crisis support",
        region: "US",
      },
      {
        id: "samhsa",
        name: "SAMHSA National Helpline",
        phone: "18006624357",
        description: "Free, confidential treatment referral and information service",
        region: "US",
      },
      {
        id: "veterans-crisis",
        name: "Veterans Crisis Line",
        phone: "18002738255",
        text: "838255",
        description: "Press 1 for support, text 838255, or chat online",
        region: "US",
      },
    ],
    AU: [
      {
        id: "lifeline",
        name: "Lifeline",
        phone: "131114",
        description: "24/7 crisis support and suicide prevention",
        region: "AU",
      },
      {
        id: "beyond-blue",
        name: "Beyond Blue",
        phone: "1300224636",
        description: "Depression, anxiety and mental health support",
        region: "AU",
      },
      {
        id: "suicide-callback",
        name: "Suicide Call Back Service",
        phone: "1300659467",
        description: "24/7 suicide prevention counselling",
        region: "AU",
      },
      {
        id: "adf",
        name: "Alcohol & Drug Info Service",
        phone: "1800250015",
        description: "24/7 information and support",
        region: "AU",
      },
    ],
    UK: [
      {
        id: "samaritans",
        name: "Samaritans",
        phone: "116123",
        description: "Free, confidential support available 24/7",
        region: "UK",
      },
      {
        id: "shout",
        name: "Shout",
        text: "85258",
        description: "Text SHOUT to 85258 for 24/7 crisis support",
        region: "UK",
      },
      {
        id: "mind",
        name: "Mind Infoline",
        phone: "03001233393",
        description: "Mental health information and support",
        region: "UK",
      },
    ],
  };
function pe(r) {
  return J[r] || J.US;
}
function je(r) {
  return r
    ? r.includes("Australia") || r.includes("Pacific/Auckland")
      ? "AU"
      : r.includes("Europe/London") || r.includes("Europe/")
        ? "UK"
        : (r.includes("America/") || r.includes("US/"), "US")
    : "US";
}
const x = 5;
function Me({ onComplete: r, onCancel: H }) {
  const [t, I] = o.useState(1),
    { toast: S } = oe(),
    [l, T] = o.useState([]),
    [m, M] = o.useState([""]),
    [c, F] = o.useState([]),
    [C, Q] = o.useState(""),
    [u, Y] = o.useState([]),
    p = B((s) => s.profile),
    W = B((s) => s.getContacts),
    Z = B((s) => s.createSafetyPlan);
  o.useMemo(() => W(), [W]);
  const D = o.useMemo(() => je(p == null ? void 0 : p.timezone), [p == null ? void 0 : p.timezone]),
    K = o.useMemo(() => pe(D), [D]),
    j = o.useMemo(() => ((t - 1) / (x - 1)) * 100, [t]),
    ee = () => {
      if (l.length >= 3) {
        S({ title: "Maximum contacts reached", description: "You can add up to 3 contacts to your safety plan." });
        return;
      }
      T([...l, { id: `contact-${Date.now()}`, name: "", phone: "", relationship: "sponsor", order: l.length + 1 }]);
    },
    P = (s, a) => {
      T(l.map((i) => (i.id === s ? { ...i, ...a } : i)));
    },
    se = (s) => {
      T(l.filter((a) => a.id !== s).map((a, i) => ({ ...a, order: i + 1 })));
    },
    ae = () => {
      if (m.length >= 3) {
        S({ title: "Maximum reasons reached", description: "You can add up to 3 reasons." });
        return;
      }
      M([...m, ""]);
    },
    ie = (s, a) => {
      const i = [...m];
      ((i[s] = a), M(i));
    },
    te = (s) => {
      M(m.filter((a, i) => i !== s));
    },
    ne = () => {
      if (c.length >= 3) {
        S({ title: "Maximum actions reached", description: "You can add up to 3 actions." });
        return;
      }
      F([...c, { id: `action-${Date.now()}`, label: "", type: "custom", order: c.length + 1 }]);
    },
    O = (s, a) => {
      F(c.map((i) => (i.id === s ? { ...i, ...a } : i)));
    },
    re = (s) => {
      F(c.filter((a) => a.id !== s).map((a, i) => ({ ...a, order: i + 1 })));
    },
    V = (s) => {
      u.includes(s) ? Y(u.filter((a) => a !== s)) : Y([...u, s]);
    },
    w = () => {
      switch (t) {
        case 1:
          return (
            l.length > 0 &&
            l.every((s) => {
              var a;
              return s.name.trim() && ((a = s.phone) == null ? void 0 : a.trim());
            })
          );
        case 2:
          return m.some((s) => s.trim());
        case 3:
          return c.length > 0 && c.every((s) => s.label.trim());
        case 4:
          return C.trim().length >= 20;
        case 5:
          return !0;
        default:
          return !1;
      }
    },
    k = () => {
      t < x && I(t + 1);
    },
    U = () => {
      t > 1 && I(t - 1);
    },
    le = () => {
      const s = K.filter((a) => u.includes(a.id));
      (Z({
        contacts: l.filter((a) => {
          var i;
          return a.name.trim() && ((i = a.phone) == null ? void 0 : i.trim());
        }),
        reasonsNotToUse: m.filter((a) => a.trim()),
        actionsBeforeUsing: c.filter((a) => a.label.trim()),
        messageFromSoberMe: C.trim(),
        crisisResources: s,
        active: !0,
      }),
        S({ title: "Safety Plan Created", description: "Your safety plan has been saved and is ready to use." }),
        r == null || r());
    };
  return t === 1
    ? e.jsx("div", {
        className: "min-h-screen flex items-center justify-center p-4 bg-background",
        children: e.jsxs(f, {
          className: "w-full max-w-2xl",
          children: [
            e.jsxs(g, {
              children: [
                e.jsxs("div", {
                  className: "flex items-center gap-3",
                  children: [
                    e.jsx(de, { className: "h-6 w-6 text-primary" }),
                    e.jsx(N, { className: "text-xl font-semibold", children: "People to Contact" }),
                  ],
                }),
                e.jsx(v, {
                  children:
                    "Add up to 3 people you can call or text when you're struggling (sponsor, recovery friend, family member, or crisis line)",
                }),
              ],
            }),
            e.jsxs(y, {
              className: "space-y-6",
              children: [
                e.jsxs("div", {
                  className: "space-y-4",
                  children: [
                    l.map((s) =>
                      e.jsxs(
                        "div",
                        {
                          className: "space-y-3 p-4 border rounded-lg",
                          children: [
                            e.jsxs("div", {
                              className: "flex items-center justify-between",
                              children: [
                                e.jsxs(h, { className: "text-sm font-medium", children: ["Contact ", s.order] }),
                                e.jsx(n, {
                                  variant: "ghost",
                                  size: "sm",
                                  onClick: () => se(s.id),
                                  className: "h-8 w-8 p-0",
                                  children: e.jsx(L, { className: "h-4 w-4" }),
                                }),
                              ],
                            }),
                            e.jsxs("div", {
                              className: "space-y-2",
                              children: [
                                e.jsxs("div", {
                                  children: [
                                    e.jsx(h, { htmlFor: `contact-name-${s.id}`, children: "Name" }),
                                    e.jsx($, {
                                      id: `contact-name-${s.id}`,
                                      value: s.name,
                                      onChange: (a) => P(s.id, { name: a.target.value }),
                                      placeholder: "Name",
                                      className: "mt-1",
                                      "aria-required": "true",
                                    }),
                                  ],
                                }),
                                e.jsxs("div", {
                                  children: [
                                    e.jsx(h, { htmlFor: `contact-phone-${s.id}`, children: "Phone" }),
                                    e.jsx($, {
                                      id: `contact-phone-${s.id}`,
                                      type: "tel",
                                      value: s.phone || "",
                                      onChange: (a) => P(s.id, { phone: a.target.value }),
                                      placeholder: "Phone number",
                                      className: "mt-1",
                                      "aria-required": "true",
                                    }),
                                  ],
                                }),
                                e.jsxs("div", {
                                  children: [
                                    e.jsx(h, { htmlFor: `contact-relationship-${s.id}`, children: "Relationship" }),
                                    e.jsxs(G, {
                                      value: s.relationship,
                                      onValueChange: (a) => P(s.id, { relationship: a }),
                                      children: [
                                        e.jsx(_, { className: "mt-1", children: e.jsx(z, {}) }),
                                        e.jsxs(X, {
                                          children: [
                                            e.jsx(d, { value: "sponsor", children: "Sponsor" }),
                                            e.jsx(d, { value: "recovery-friend", children: "Recovery Friend" }),
                                            e.jsx(d, { value: "family", children: "Family" }),
                                            e.jsx(d, { value: "crisis-line", children: "Crisis Line" }),
                                            e.jsx(d, { value: "other", children: "Other" }),
                                          ],
                                        }),
                                      ],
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
                    l.length < 3 &&
                      e.jsxs(n, {
                        variant: "outline",
                        onClick: ee,
                        className: "w-full h-11",
                        children: [e.jsx(E, { className: "h-4 w-4 mr-2" }), "Add Contact"],
                      }),
                  ],
                }),
                e.jsx(b, { value: j, className: "h-2" }),
                e.jsxs("p", {
                  className: "text-center text-sm text-muted-foreground",
                  children: ["Step ", t, " of ", x],
                }),
                e.jsxs("div", {
                  className: "flex gap-3 pt-4",
                  children: [
                    H && e.jsx(n, { variant: "outline", onClick: H, className: "flex-1", children: "Cancel" }),
                    e.jsxs(n, {
                      onClick: k,
                      disabled: !w(),
                      className: "flex-1",
                      children: ["Next", e.jsx(A, { className: "h-4 w-4 ml-2" })],
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      })
    : t === 2
      ? e.jsx("div", {
          className: "min-h-screen flex items-center justify-center p-4 bg-background",
          children: e.jsxs(f, {
            className: "w-full max-w-2xl",
            children: [
              e.jsxs(g, {
                children: [
                  e.jsxs("div", {
                    className: "flex items-center gap-3",
                    children: [
                      e.jsx(me, { className: "h-6 w-6 text-primary" }),
                      e.jsx(N, { className: "text-xl font-semibold", children: "Reasons Not to Use" }),
                    ],
                  }),
                  e.jsx(v, { children: "What are 3 reasons you don't want to use? Write these in your own words." }),
                ],
              }),
              e.jsxs(y, {
                className: "space-y-6",
                children: [
                  e.jsxs("div", {
                    className: "space-y-4",
                    children: [
                      m.map((s, a) =>
                        e.jsxs(
                          "div",
                          {
                            className: "space-y-2",
                            children: [
                              e.jsxs("div", {
                                className: "flex items-center justify-between",
                                children: [
                                  e.jsxs(h, { htmlFor: `reason-${a}`, children: ["Reason ", a + 1] }),
                                  m.length > 1 &&
                                    e.jsx(n, {
                                      variant: "ghost",
                                      size: "sm",
                                      onClick: () => te(a),
                                      className: "h-8 w-8 p-0",
                                      children: e.jsx(L, { className: "h-4 w-4" }),
                                    }),
                                ],
                              }),
                              e.jsx(q, {
                                id: `reason-${a}`,
                                value: s,
                                onChange: (i) => ie(a, i.target.value),
                                placeholder: "e.g., I want to stay clean for my family...",
                                className: "min-h-[80px]",
                              }),
                            ],
                          },
                          a,
                        ),
                      ),
                      m.length < 3 &&
                        e.jsxs(n, {
                          variant: "outline",
                          onClick: ae,
                          className: "w-full h-11",
                          children: [e.jsx(E, { className: "h-4 w-4 mr-2" }), "Add Reason"],
                        }),
                    ],
                  }),
                  e.jsx(b, { value: j, className: "h-2" }),
                  e.jsxs("p", {
                    className: "text-center text-sm text-muted-foreground",
                    children: ["Step ", t, " of ", x],
                  }),
                  e.jsxs("div", {
                    className: "flex gap-3 pt-4",
                    children: [
                      e.jsxs(n, {
                        variant: "outline",
                        onClick: U,
                        className: "flex-1",
                        children: [e.jsx(R, { className: "h-4 w-4 mr-2" }), "Back"],
                      }),
                      e.jsxs(n, {
                        onClick: k,
                        disabled: !w(),
                        className: "flex-1",
                        children: ["Next", e.jsx(A, { className: "h-4 w-4 ml-2" })],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        })
      : t === 3
        ? e.jsx("div", {
            className: "min-h-screen flex items-center justify-center p-4 bg-background",
            children: e.jsxs(f, {
              className: "w-full max-w-2xl",
              children: [
                e.jsxs(g, {
                  children: [
                    e.jsxs("div", {
                      className: "flex items-center gap-3",
                      children: [
                        e.jsx(ue, { className: "h-6 w-6 text-primary" }),
                        e.jsx(N, { className: "text-xl font-semibold", children: "Actions Before Using" }),
                      ],
                    }),
                    e.jsx(v, {
                      children:
                        "What are 3 things you can do before picking up? (walk, shower, meeting, breathing exercise, etc.)",
                    }),
                  ],
                }),
                e.jsxs(y, {
                  className: "space-y-6",
                  children: [
                    e.jsxs("div", {
                      className: "space-y-4",
                      children: [
                        c.map((s) =>
                          e.jsxs(
                            "div",
                            {
                              className: "space-y-3 p-4 border rounded-lg",
                              children: [
                                e.jsxs("div", {
                                  className: "flex items-center justify-between",
                                  children: [
                                    e.jsxs(h, { className: "text-sm font-medium", children: ["Action ", s.order] }),
                                    e.jsx(n, {
                                      variant: "ghost",
                                      size: "sm",
                                      onClick: () => re(s.id),
                                      className: "h-8 w-8 p-0",
                                      children: e.jsx(L, { className: "h-4 w-4" }),
                                    }),
                                  ],
                                }),
                                e.jsxs("div", {
                                  className: "space-y-2",
                                  children: [
                                    e.jsxs("div", {
                                      children: [
                                        e.jsx(h, { htmlFor: `action-label-${s.id}`, children: "What to do" }),
                                        e.jsx($, {
                                          id: `action-label-${s.id}`,
                                          value: s.label,
                                          onChange: (a) => O(s.id, { label: a.target.value }),
                                          placeholder: "e.g., Go for a walk, Take a shower, Go to a meeting",
                                          className: "mt-1",
                                        }),
                                      ],
                                    }),
                                    e.jsxs("div", {
                                      children: [
                                        e.jsx(h, { htmlFor: `action-type-${s.id}`, children: "Type" }),
                                        e.jsxs(G, {
                                          value: s.type,
                                          onValueChange: (a) => O(s.id, { type: a }),
                                          children: [
                                            e.jsx(_, { className: "mt-1", children: e.jsx(z, {}) }),
                                            e.jsxs(X, {
                                              children: [
                                                e.jsx(d, { value: "custom", children: "Custom Action" }),
                                                e.jsx(d, { value: "tool", children: "Recovery Tool" }),
                                                e.jsx(d, { value: "meeting", children: "Go to Meeting" }),
                                                e.jsx(d, { value: "call", children: "Call Someone" }),
                                                e.jsx(d, { value: "text", children: "Text Someone" }),
                                              ],
                                            }),
                                          ],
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
                        c.length < 3 &&
                          e.jsxs(n, {
                            variant: "outline",
                            onClick: ne,
                            className: "w-full h-11",
                            children: [e.jsx(E, { className: "h-4 w-4 mr-2" }), "Add Action"],
                          }),
                      ],
                    }),
                    e.jsx(b, { value: j, className: "h-2" }),
                    e.jsxs("p", {
                      className: "text-center text-sm text-muted-foreground",
                      children: ["Step ", t, " of ", x],
                    }),
                    e.jsxs("div", {
                      className: "flex gap-3 pt-4",
                      children: [
                        e.jsxs(n, {
                          variant: "outline",
                          onClick: U,
                          className: "flex-1",
                          children: [e.jsx(R, { className: "h-4 w-4 mr-2" }), "Back"],
                        }),
                        e.jsxs(n, {
                          onClick: k,
                          disabled: !w(),
                          className: "flex-1",
                          children: ["Next", e.jsx(A, { className: "h-4 w-4 ml-2" })],
                        }),
                      ],
                    }),
                  ],
                }),
              ],
            }),
          })
        : t === 4
          ? e.jsx("div", {
              className: "min-h-screen flex items-center justify-center p-4 bg-background",
              children: e.jsxs(f, {
                className: "w-full max-w-2xl",
                children: [
                  e.jsxs(g, {
                    children: [
                      e.jsxs("div", {
                        className: "flex items-center gap-3",
                        children: [
                          e.jsx(he, { className: "h-6 w-6 text-primary" }),
                          e.jsx(N, { className: "text-xl font-semibold", children: "Message from Sober You" }),
                        ],
                      }),
                      e.jsx(v, {
                        children:
                          'Write a message from "sober you" to "struggling you". What would you want to hear right now?',
                      }),
                    ],
                  }),
                  e.jsxs(y, {
                    className: "space-y-6",
                    children: [
                      e.jsxs("div", {
                        className: "space-y-2",
                        children: [
                          e.jsx(q, {
                            value: C,
                            onChange: (s) => Q(s.target.value),
                            placeholder:
                              "You are strong. This feeling is temporary. You've gotten through this before. Call someone if you need help...",
                            className: "min-h-[200px] text-base",
                            autoFocus: !0,
                          }),
                          e.jsxs("p", {
                            className: "text-xs text-muted-foreground",
                            children: [C.length, " characters (minimum 20)"],
                          }),
                        ],
                      }),
                      e.jsx(b, { value: j, className: "h-2" }),
                      e.jsxs("p", {
                        className: "text-center text-sm text-muted-foreground",
                        children: ["Step ", t, " of ", x],
                      }),
                      e.jsxs("div", {
                        className: "flex gap-3 pt-4",
                        children: [
                          e.jsxs(n, {
                            variant: "outline",
                            onClick: U,
                            className: "flex-1",
                            children: [e.jsx(R, { className: "h-4 w-4 mr-2" }), "Back"],
                          }),
                          e.jsxs(n, {
                            onClick: k,
                            disabled: !w(),
                            className: "flex-1",
                            children: ["Next", e.jsx(A, { className: "h-4 w-4 ml-2" })],
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            })
          : t === 5
            ? e.jsx("div", {
                className: "min-h-screen flex items-center justify-center p-4 bg-background",
                children: e.jsxs(f, {
                  className: "w-full max-w-2xl",
                  children: [
                    e.jsxs(g, {
                      children: [
                        e.jsxs("div", {
                          className: "flex items-center gap-3",
                          children: [
                            e.jsx(xe, { className: "h-6 w-6 text-primary" }),
                            e.jsx(N, { className: "text-xl font-semibold", children: "Crisis Resources" }),
                          ],
                        }),
                        e.jsx(v, {
                          children:
                            "Select crisis resources available in your region. These will be included in your safety plan.",
                        }),
                      ],
                    }),
                    e.jsxs(y, {
                      className: "space-y-6",
                      children: [
                        e.jsx("div", {
                          className: "space-y-3",
                          children: K.map((s) =>
                            e.jsx(
                              "div",
                              {
                                className: `p-4 border rounded-lg cursor-pointer transition-colors ${u.includes(s.id) ? "border-primary bg-primary/5" : "hover:bg-accent/50"}`,
                                onClick: () => V(s.id),
                                children: e.jsxs("div", {
                                  className: "flex items-start justify-between",
                                  children: [
                                    e.jsxs("div", {
                                      className: "flex-1",
                                      children: [
                                        e.jsx("h3", { className: "font-medium", children: s.name }),
                                        s.description &&
                                          e.jsx("p", {
                                            className: "text-sm text-muted-foreground mt-1",
                                            children: s.description,
                                          }),
                                        e.jsxs("div", {
                                          className: "flex gap-4 mt-2 text-sm",
                                          children: [
                                            s.phone &&
                                              e.jsxs("span", {
                                                className: "text-muted-foreground",
                                                children: ["Phone: ", s.phone],
                                              }),
                                            s.text &&
                                              e.jsxs("span", {
                                                className: "text-muted-foreground",
                                                children: ["Text: ", s.text],
                                              }),
                                          ],
                                        }),
                                      ],
                                    }),
                                    e.jsx("input", {
                                      type: "checkbox",
                                      checked: u.includes(s.id),
                                      onChange: () => V(s.id),
                                      className: "h-5 w-5 mt-1",
                                    }),
                                  ],
                                }),
                              },
                              s.id,
                            ),
                          ),
                        }),
                        e.jsx(b, { value: j, className: "h-2" }),
                        e.jsxs("p", {
                          className: "text-center text-sm text-muted-foreground",
                          children: ["Step ", t, " of ", x],
                        }),
                        e.jsxs("div", {
                          className: "flex gap-3 pt-4",
                          children: [
                            e.jsxs(n, {
                              variant: "outline",
                              onClick: U,
                              className: "flex-1",
                              children: [e.jsx(R, { className: "h-4 w-4 mr-2" }), "Back"],
                            }),
                            e.jsx(n, { onClick: le, className: "flex-1", children: "Save Safety Plan" }),
                          ],
                        }),
                      ],
                    }),
                  ],
                }),
              })
            : null;
}
export { ue as L, Me as S };
