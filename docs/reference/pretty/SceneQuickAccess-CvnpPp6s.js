import {
  q as gs,
  j as e,
  r as fs,
  s as ke,
  t as js,
  T as Re,
  v as Pe,
  W as vs,
  O as Te,
  X as Ae,
  Y as bs,
  b as Ie,
  c as ve,
  Z as ys,
  P as H,
  u as Z,
  _ as Ns,
  e as Q,
  d as Ee,
  $ as Fe,
  a0 as _e,
} from "./vendor-ui-BH4o8ZjN.js";
import { r as o, u as De, R as Me } from "./vendor-react-DDFP909V.js";
import {
  c as We,
  a as U,
  X as te,
  w as Ss,
  t as Oe,
  u as E,
  C as M,
  b as W,
  l as O,
  m as $,
  f as P,
  D as V,
  g as Y,
  h as oe,
  i as ce,
  j as de,
  k as Cs,
  F as ws,
  p as ge,
} from "./index-BvL1uxkl.js";
import { B as L } from "./badge-Bqerwj3l.js";
import { T as me } from "./textarea-B2mGJUgk.js";
import { L as T } from "./label-Cvz-UdO1.js";
import { C as ks } from "./circle-C2eXnEwe.js";
import { S as ae, a as re, b as ne, c as ie, d as K } from "./select-BlWMxMqR.js";
import { H as Rs } from "./heart-Y2rC4_gs.js";
import { C as Ce } from "./circle-check-big-BqFfBN84.js";
import { P as fe } from "./phone-BtgSq2MZ.js";
import { M as je } from "./message-square-wodZkxIk.js";
import { S as $e } from "./shield-DG7ZwDmj.js";
import { S as Ps } from "./SafetyPlanBuilder-DiO38-HE.js";
import { C as Ts } from "./calendar-D_566OT3.js";
import { I as X } from "./input-BzWLhMD6.js";
import { C as As } from "./check-wcA01S1z.js";
import { P as Is } from "./progress-DctNXYlJ.js";
import { C as Es } from "./chevron-left-DMkiVgQT.js";
import { C as Fs } from "./chevron-right-COgSQvRD.js";
import { P as xe } from "./plus-BmQU7de2.js";
import { S as ze } from "./sparkles-CuCd_Sy0.js";
import { C as _s } from "./clock-BDNevLqY.js";
import { P as we } from "./slider-RrQGhNC5.js";
/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */ const Ds = We("CircleCheck", [
  ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }],
  ["path", { d: "m9 12 2 2 4-4", key: "dzmm74" }],
]);
/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */ const Ms = We("Wrench", [
    [
      "path",
      {
        d: "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z",
        key: "cbrjhi",
      },
    ],
  ]),
  Ws = gs,
  Os = vs,
  $s = fs,
  Be = o.forwardRef(({ className: a, ...l }, n) =>
    e.jsx(Te, {
      className: U(
        "fixed inset-0 z-50 bg-black/80  data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
        a,
      ),
      ...l,
      ref: n,
    }),
  );
Be.displayName = Te.displayName;
const zs = Ss(
    "fixed z-50 gap-4 bg-background p-6 shadow-lg transition ease-in-out data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:duration-300 data-[state=open]:duration-500",
    {
      variants: {
        side: {
          top: "inset-x-0 top-0 border-b data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top",
          bottom:
            "inset-x-0 bottom-0 border-t data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom",
          left: "inset-y-0 left-0 h-full w-3/4 border-r data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left sm:max-w-sm",
          right:
            "inset-y-0 right-0 h-full w-3/4  border-l data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right sm:max-w-sm",
        },
      },
      defaultVariants: { side: "right" },
    },
  ),
  Ue = o.forwardRef(({ side: a = "right", className: l, children: n, ...x }, d) =>
    e.jsxs($s, {
      children: [
        e.jsx(Be, {}),
        e.jsxs(ke, {
          ref: d,
          className: U(zs({ side: a }), l),
          ...x,
          children: [
            n,
            e.jsxs(js, {
              className:
                "absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-secondary",
              children: [
                e.jsx(te, { className: "h-4 w-4" }),
                e.jsx("span", { className: "sr-only", children: "Close" }),
              ],
            }),
          ],
        }),
      ],
    }),
  );
Ue.displayName = ke.displayName;
const Ge = ({ className: a, ...l }) =>
  e.jsx("div", { className: U("flex flex-col space-y-2 text-center sm:text-left", a), ...l });
Ge.displayName = "SheetHeader";
const Le = o.forwardRef(({ className: a, ...l }, n) =>
  e.jsx(Re, { ref: n, className: U("text-lg font-semibold text-foreground", a), ...l }),
);
Le.displayName = Re.displayName;
const He = o.forwardRef(({ className: a, ...l }, n) =>
  e.jsx(Pe, { ref: n, className: U("text-sm text-muted-foreground", a), ...l }),
);
He.displayName = Pe.displayName;
var be = "Radio",
  [Bs, qe] = ve(be),
  [Us, Gs] = Bs(be),
  Ve = o.forwardRef((a, l) => {
    const {
        __scopeRadio: n,
        name: x,
        checked: d = !1,
        required: c,
        disabled: s,
        value: u = "on",
        onCheck: p,
        form: y,
        ...S
      } = a,
      [j, v] = o.useState(null),
      g = Z(l, (R) => v(R)),
      i = o.useRef(!1),
      N = j ? y || !!j.closest("form") : !0;
    return e.jsxs(Us, {
      scope: n,
      checked: d,
      disabled: s,
      children: [
        e.jsx(H.button, {
          type: "button",
          role: "radio",
          "aria-checked": d,
          "data-state": Qe(d),
          "data-disabled": s ? "" : void 0,
          disabled: s,
          value: u,
          ...S,
          ref: g,
          onClick: Q(a.onClick, (R) => {
            (d || p == null || p(), N && ((i.current = R.isPropagationStopped()), i.current || R.stopPropagation()));
          }),
        }),
        N &&
          e.jsx(Xe, {
            control: j,
            bubbles: !i.current,
            name: x,
            value: u,
            checked: d,
            required: c,
            disabled: s,
            form: y,
            style: { transform: "translateX(-100%)" },
          }),
      ],
    });
  });
Ve.displayName = be;
var Ye = "RadioIndicator",
  Ke = o.forwardRef((a, l) => {
    const { __scopeRadio: n, forceMount: x, ...d } = a,
      c = Gs(Ye, n);
    return e.jsx(Ee, {
      present: x || c.checked,
      children: e.jsx(H.span, { "data-state": Qe(c.checked), "data-disabled": c.disabled ? "" : void 0, ...d, ref: l }),
    });
  });
Ke.displayName = Ye;
var Ls = "RadioBubbleInput",
  Xe = o.forwardRef(({ __scopeRadio: a, control: l, checked: n, bubbles: x = !0, ...d }, c) => {
    const s = o.useRef(null),
      u = Z(s, c),
      p = Fe(n),
      y = _e(l);
    return (
      o.useEffect(() => {
        const S = s.current;
        if (!S) return;
        const j = window.HTMLInputElement.prototype,
          g = Object.getOwnPropertyDescriptor(j, "checked").set;
        if (p !== n && g) {
          const i = new Event("click", { bubbles: x });
          (g.call(S, n), S.dispatchEvent(i));
        }
      }, [p, n, x]),
      e.jsx(H.input, {
        type: "radio",
        "aria-hidden": !0,
        defaultChecked: n,
        ...d,
        tabIndex: -1,
        ref: u,
        style: { ...d.style, ...y, position: "absolute", pointerEvents: "none", opacity: 0, margin: 0 },
      })
    );
  });
Xe.displayName = Ls;
function Qe(a) {
  return a ? "checked" : "unchecked";
}
var Hs = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"],
  he = "RadioGroup",
  [qs] = ve(he, [Ae, qe]),
  Ze = Ae(),
  Je = qe(),
  [Vs, Ys] = qs(he),
  es = o.forwardRef((a, l) => {
    const {
        __scopeRadioGroup: n,
        name: x,
        defaultValue: d,
        value: c,
        required: s = !1,
        disabled: u = !1,
        orientation: p,
        dir: y,
        loop: S = !0,
        onValueChange: j,
        ...v
      } = a,
      g = Ze(n),
      i = bs(y),
      [N, R] = Ie({ prop: c, defaultProp: d ?? null, onChange: j, caller: he });
    return e.jsx(Vs, {
      scope: n,
      name: x,
      required: s,
      disabled: u,
      value: N,
      onValueChange: R,
      children: e.jsx(ys, {
        asChild: !0,
        ...g,
        orientation: p,
        dir: i,
        loop: S,
        children: e.jsx(H.div, {
          role: "radiogroup",
          "aria-required": s,
          "aria-orientation": p,
          "data-disabled": u ? "" : void 0,
          dir: i,
          ...v,
          ref: l,
        }),
      }),
    });
  });
es.displayName = he;
var ss = "RadioGroupItem",
  ts = o.forwardRef((a, l) => {
    const { __scopeRadioGroup: n, disabled: x, ...d } = a,
      c = Ys(ss, n),
      s = c.disabled || x,
      u = Ze(n),
      p = Je(n),
      y = o.useRef(null),
      S = Z(l, y),
      j = c.value === d.value,
      v = o.useRef(!1);
    return (
      o.useEffect(() => {
        const g = (N) => {
            Hs.includes(N.key) && (v.current = !0);
          },
          i = () => (v.current = !1);
        return (
          document.addEventListener("keydown", g),
          document.addEventListener("keyup", i),
          () => {
            (document.removeEventListener("keydown", g), document.removeEventListener("keyup", i));
          }
        );
      }, []),
      e.jsx(Ns, {
        asChild: !0,
        ...u,
        focusable: !s,
        active: j,
        children: e.jsx(Ve, {
          disabled: s,
          required: c.required,
          checked: j,
          ...p,
          ...d,
          name: c.name,
          ref: S,
          onCheck: () => c.onValueChange(d.value),
          onKeyDown: Q((g) => {
            g.key === "Enter" && g.preventDefault();
          }),
          onFocus: Q(d.onFocus, () => {
            var g;
            v.current && ((g = y.current) == null || g.click());
          }),
        }),
      })
    );
  });
ts.displayName = ss;
var Ks = "RadioGroupIndicator",
  as = o.forwardRef((a, l) => {
    const { __scopeRadioGroup: n, ...x } = a,
      d = Je(n);
    return e.jsx(Ke, { ...d, ...x, ref: l });
  });
as.displayName = Ks;
var rs = es,
  ns = ts,
  Xs = as;
const is = o.forwardRef(({ className: a, ...l }, n) => e.jsx(rs, { className: U("grid gap-2", a), ...l, ref: n }));
is.displayName = rs.displayName;
const le = o.forwardRef(({ className: a, ...l }, n) =>
  e.jsx(ns, {
    ref: n,
    className: U(
      "aspect-square h-4 w-4 rounded-full border border-primary text-primary ring-offset-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
      a,
    ),
    ...l,
    children: e.jsx(Xs, {
      className: "flex items-center justify-center",
      children: e.jsx(ks, { className: "h-2.5 w-2.5 fill-current text-current" }),
    }),
  }),
);
le.displayName = ns.displayName;
function Qs({ onClose: a }) {
  const [l, n] = o.useState(!1),
    [x, d] = o.useState(),
    [c, s] = o.useState(""),
    { toast: u } = Oe(),
    p = E((r) => r.getSafetyPlan()),
    y = E((r) => r.activateSafetyPlan),
    S = E((r) => r.completeSafetyPlanAction),
    j = E((r) => r.contactSafetyPlanPerson),
    v = E((r) => r.recordSafetyPlanOutcome),
    [g, i] = o.useState(null),
    [N, R] = o.useState(new Set());
  if (
    (o.useEffect(() => {
      if (p && !g)
        try {
          const r = y("manual");
          i(r);
        } catch (r) {
          console.error("Failed to activate safety plan:", r);
        }
    }, [p, g, y]),
    !p)
  )
    return e.jsx("div", {
      className: "min-h-screen flex items-center justify-center p-4 bg-background",
      children: e.jsx(M, {
        className: "w-full max-w-md",
        children: e.jsx(W, {
          className: "p-6 text-center",
          children: e.jsx("p", { className: "text-muted-foreground", children: "No safety plan found." }),
        }),
      }),
    });
  const b = (r) => {
      if (((window.location.href = `tel:${r}`), g)) {
        const F = p.contacts.find((m) => m.phone === r);
        F && j(F.id);
      }
    },
    A = (r) => {
      if (((window.location.href = `sms:${r}`), g)) {
        const F = p.contacts.find((m) => m.phone === r);
        F && j(F.id);
      }
    },
    D = (r) => {
      g && (S(r), R(new Set([...N, r])));
    },
    z = () => {
      (g &&
        !N.size &&
        u({
          title: "Safety Plan Available",
          description: "Your safety plan is always available. Consider completing an action before closing.",
          variant: "default",
        }),
        n(!0));
    },
    B = () => {
      (g && x && (v(g, x, c), u({ title: "Thank you", description: "Your feedback helps improve your safety plan." })),
        n(!1),
        a == null || a());
    };
  return e.jsxs(e.Fragment, {
    children: [
      e.jsx("div", {
        className: "min-h-screen bg-background p-4",
        children: e.jsxs("div", {
          className: "max-w-2xl mx-auto space-y-6",
          children: [
            e.jsx(M, {
              className: "border-primary/50 bg-primary/5",
              role: "region",
              "aria-labelledby": "sober-message-heading",
              children: e.jsx(W, {
                className: "p-6",
                children: e.jsxs("div", {
                  className: "flex items-start gap-3",
                  children: [
                    e.jsx(Rs, { className: "h-6 w-6 text-primary shrink-0 mt-1", "aria-hidden": "true" }),
                    e.jsxs("div", {
                      className: "flex-1",
                      children: [
                        e.jsx("h2", {
                          id: "sober-message-heading",
                          className: "text-lg font-semibold mb-2",
                          children: "Message from Sober You",
                        }),
                        e.jsx("p", {
                          className: "text-base leading-relaxed whitespace-pre-wrap",
                          role: "article",
                          children: p.messageFromSoberMe,
                        }),
                      ],
                    }),
                  ],
                }),
              }),
            }),
            p.reasonsNotToUse.length > 0 &&
              e.jsxs(M, {
                children: [
                  e.jsx(O, { children: e.jsx($, { className: "text-lg", children: "Reasons Not to Use" }) }),
                  e.jsx(W, {
                    children: e.jsx("ul", {
                      className: "space-y-2",
                      children: p.reasonsNotToUse.map((r, F) =>
                        e.jsxs(
                          "li",
                          {
                            className: "flex items-start gap-2",
                            children: [
                              e.jsx(Ce, { className: "h-5 w-5 text-primary shrink-0 mt-0.5" }),
                              e.jsx("span", { className: "text-base", children: r }),
                            ],
                          },
                          F,
                        ),
                      ),
                    }),
                  }),
                ],
              }),
            e.jsxs(M, {
              role: "region",
              "aria-labelledby": "contacts-heading",
              children: [
                e.jsx(O, {
                  children: e.jsx($, { id: "contacts-heading", className: "text-lg", children: "People to Contact" }),
                }),
                e.jsx(W, {
                  className: "space-y-3",
                  children: p.contacts.map((r) =>
                    e.jsxs(
                      "div",
                      {
                        className: "flex items-center justify-between p-4 border rounded-lg bg-card",
                        children: [
                          e.jsxs("div", {
                            className: "flex-1",
                            children: [
                              e.jsx("h3", { className: "font-medium text-base", children: r.name }),
                              e.jsx("p", {
                                className: "text-sm text-muted-foreground capitalize",
                                children: r.relationship.replace("-", " "),
                              }),
                              r.phone &&
                                e.jsx("p", { className: "text-sm text-muted-foreground mt-1", children: r.phone }),
                            ],
                          }),
                          e.jsx("div", {
                            className: "flex gap-2",
                            children:
                              r.phone &&
                              e.jsxs(e.Fragment, {
                                children: [
                                  e.jsx(P, {
                                    size: "lg",
                                    onClick: () => b(r.phone),
                                    className: "min-h-[44px] min-w-[44px] p-0",
                                    "aria-label": `Call ${r.name} at ${r.phone}`,
                                    title: `Call ${r.name}`,
                                    children: e.jsx(fe, { className: "h-5 w-5", "aria-hidden": "true" }),
                                  }),
                                  e.jsx(P, {
                                    size: "lg",
                                    variant: "outline",
                                    onClick: () => A(r.phone),
                                    className: "min-h-[44px] min-w-[44px] p-0",
                                    "aria-label": `Text ${r.name} at ${r.phone}`,
                                    title: `Text ${r.name}`,
                                    children: e.jsx(je, { className: "h-5 w-5", "aria-hidden": "true" }),
                                  }),
                                ],
                              }),
                          }),
                        ],
                      },
                      r.id,
                    ),
                  ),
                }),
              ],
            }),
            p.actionsBeforeUsing.length > 0 &&
              e.jsxs(M, {
                role: "region",
                "aria-labelledby": "actions-heading",
                children: [
                  e.jsx(O, {
                    children: e.jsx($, {
                      id: "actions-heading",
                      className: "text-lg",
                      children: "Actions Before Using",
                    }),
                  }),
                  e.jsx(W, {
                    className: "space-y-3",
                    children: p.actionsBeforeUsing.map((r) => {
                      const F = N.has(r.id);
                      return e.jsx(
                        "div",
                        {
                          className: `p-4 border rounded-lg transition-colors ${F ? "bg-primary/10 border-primary/50" : "bg-card"}`,
                          children: e.jsxs("div", {
                            className: "flex items-center justify-between",
                            children: [
                              e.jsxs("div", {
                                className: "flex-1",
                                children: [
                                  e.jsx("h3", { className: "font-medium text-base", children: r.label }),
                                  e.jsx("p", {
                                    className: "text-sm text-muted-foreground capitalize mt-1",
                                    children: r.type.replace("-", " "),
                                  }),
                                ],
                              }),
                              !F &&
                                e.jsx(P, {
                                  size: "lg",
                                  onClick: () => D(r.id),
                                  className: "min-h-[44px]",
                                  "aria-label": `Mark ${r.label} as complete`,
                                  children: "Mark Complete",
                                }),
                              F &&
                                e.jsxs("div", {
                                  className: "flex items-center gap-2 text-primary",
                                  role: "status",
                                  "aria-label": `${r.label} completed`,
                                  children: [
                                    e.jsx(Ce, { className: "h-5 w-5", "aria-hidden": "true" }),
                                    e.jsx("span", { className: "text-sm font-medium", children: "Completed" }),
                                  ],
                                }),
                            ],
                          }),
                        },
                        r.id,
                      );
                    }),
                  }),
                ],
              }),
            p.crisisResources.length > 0 &&
              e.jsxs(M, {
                children: [
                  e.jsx(O, {
                    children: e.jsxs("div", {
                      className: "flex items-center gap-2",
                      children: [
                        e.jsx($e, { className: "h-5 w-5 text-primary" }),
                        e.jsx($, { className: "text-lg", children: "Crisis Resources" }),
                      ],
                    }),
                  }),
                  e.jsx(W, {
                    className: "space-y-3",
                    children: p.crisisResources.map((r) =>
                      e.jsxs(
                        "div",
                        {
                          className: "p-4 border rounded-lg bg-card",
                          children: [
                            e.jsx("h3", { className: "font-medium text-base", children: r.name }),
                            r.description &&
                              e.jsx("p", { className: "text-sm text-muted-foreground mt-1", children: r.description }),
                            e.jsxs("div", {
                              className: "flex gap-4 mt-3",
                              children: [
                                r.phone &&
                                  e.jsxs(P, {
                                    size: "lg",
                                    onClick: () => b(r.phone),
                                    className: "min-h-[44px]",
                                    children: [e.jsx(fe, { className: "h-4 w-4 mr-2" }), "Call ", r.phone],
                                  }),
                                r.text &&
                                  e.jsxs(P, {
                                    size: "lg",
                                    variant: "outline",
                                    onClick: () => A(r.text),
                                    className: "min-h-[44px]",
                                    children: [e.jsx(je, { className: "h-4 w-4 mr-2" }), "Text ", r.text],
                                  }),
                              ],
                            }),
                          ],
                        },
                        r.id,
                      ),
                    ),
                  }),
                ],
              }),
            e.jsx("div", {
              className: "flex justify-center pt-4",
              children: e.jsx(P, {
                variant: "outline",
                size: "lg",
                onClick: z,
                className: "min-h-[44px] px-8",
                children: "Close Safety Plan",
              }),
            }),
          ],
        }),
      }),
      e.jsx(V, {
        open: l,
        onOpenChange: n,
        children: e.jsxs(Y, {
          children: [
            e.jsxs(oe, {
              children: [
                e.jsx(ce, { children: "Did this help?" }),
                e.jsx(de, { children: "Your feedback helps improve your safety plan for next time." }),
              ],
            }),
            e.jsxs("div", {
              className: "space-y-4 py-4",
              children: [
                e.jsxs("div", {
                  className: "space-y-2",
                  children: [
                    e.jsx(T, { children: "Outcome" }),
                    e.jsxs(ae, {
                      value: x,
                      onValueChange: (r) => d(r),
                      children: [
                        e.jsx(re, { children: e.jsx(ne, { placeholder: "Select outcome" }) }),
                        e.jsxs(ie, {
                          children: [
                            e.jsx(K, { value: "helped", children: "It helped" }),
                            e.jsx(K, { value: "partial", children: "It helped somewhat" }),
                            e.jsx(K, { value: "didnt-help", children: "It didn't help" }),
                          ],
                        }),
                      ],
                    }),
                  ],
                }),
                e.jsxs("div", {
                  className: "space-y-2",
                  children: [
                    e.jsx(T, { htmlFor: "outcome-notes", children: "Notes (optional)" }),
                    e.jsx(me, {
                      id: "outcome-notes",
                      value: c,
                      onChange: (r) => s(r.target.value),
                      placeholder: "What worked? What didn't?",
                      className: "min-h-[100px]",
                    }),
                  ],
                }),
              ],
            }),
            e.jsxs(Cs, {
              children: [
                e.jsx(P, { variant: "outline", onClick: () => n(!1), children: "Skip" }),
                e.jsx(P, { onClick: B, disabled: !x, children: "Submit" }),
              ],
            }),
          ],
        }),
      }),
    ],
  });
}
function Zs({ sceneId: a, open: l, onOpenChange: n }) {
  const [x, d] = o.useState(null),
    [c, s] = o.useState(new Set()),
    [u, p] = o.useState(void 0),
    [y, S] = o.useState(""),
    [j, v] = o.useState(!1),
    [g, i] = o.useState(!1),
    [N, R] = o.useState(!1),
    { toast: b } = Oe(),
    [, A] = De(),
    D = E((t) => t.getRecoveryScene),
    z = E((t) => t.activateScene),
    B = E((t) => t.completeSceneAction),
    r = E((t) => t.recordSceneOutcome),
    F = E((t) => t.getContacts),
    m = E((t) => t.getSafetyPlan),
    w = E((t) => t.activateSafetyPlan),
    C = D(a),
    k = F();
  if (
    (o.useEffect(() => {
      if (l && C && !x)
        try {
          const t = z(a, "manual");
          (d(t), s(new Set()), p(void 0), S(""), v(!1));
        } catch (t) {
          (console.error("Failed to activate scene:", t),
            b({
              title: "Failed to activate scene",
              description: t instanceof Error ? t.message : "An unexpected error occurred.",
              variant: "destructive",
            }),
            n(!1));
        }
      l || (d(null), s(new Set()), p(void 0), S(""), v(!1));
    }, [l, a]),
    !C)
  )
    return e.jsx(V, {
      open: l,
      onOpenChange: n,
      children: e.jsxs(Y, {
        children: [
          e.jsxs(oe, {
            children: [
              e.jsx(ce, { children: "Scene Not Found" }),
              e.jsx(de, { children: "The recovery scene you're looking for doesn't exist or has been deleted." }),
            ],
          }),
          e.jsx(P, { onClick: () => n(!1), className: "w-full", children: "Close" }),
        ],
      }),
    });
  const _ = Me.useCallback(
      (t, h) => {
        if (!c.has(t))
          try {
            switch (h.type) {
              case "call":
                if (h.contactId) {
                  const I = k.find((q) => q.id === h.contactId);
                  if (I != null && I.phone) window.location.href = `tel:${I.phone}`;
                  else {
                    b({
                      title: "Contact missing phone number",
                      description: `${(I == null ? void 0 : I.name) || "This contact"} does not have a phone number configured.`,
                      variant: "destructive",
                    });
                    return;
                  }
                } else if (h.data.startsWith("tel:")) window.location.href = h.data;
                else {
                  b({
                    title: "Call action not configured",
                    description: "Please configure a contact or phone number for this action.",
                    variant: "destructive",
                  });
                  return;
                }
                break;
              case "text":
                if (h.contactId) {
                  const I = k.find((q) => q.id === h.contactId);
                  if (I != null && I.phone) window.location.href = `sms:${I.phone}`;
                  else {
                    b({
                      title: "Contact missing phone number",
                      description: `${(I == null ? void 0 : I.name) || "This contact"} does not have a phone number configured.`,
                      variant: "destructive",
                    });
                    return;
                  }
                } else {
                  b({
                    title: "Text action not configured",
                    description: "Please configure a contact for this action.",
                    variant: "destructive",
                  });
                  return;
                }
                break;
              case "tool":
                const se =
                  {
                    breathing: "/emergency?tool=breathing",
                    grounding: "/emergency?tool=grounding",
                    meditation: "/resources?tool=meditation",
                    journal: "/journal?quick=true",
                    affirmations: "/resources?tool=affirmations",
                  }[h.data] || "/emergency";
                (A(se), n(!1));
                break;
              case "meeting":
                (A("/meetings"), n(!1));
                break;
              case "reminder":
              case "custom":
                b({ title: h.label, description: h.data || "Reminder" });
                break;
              case "safety-plan":
                m() ? (w("scene"), i(!0)) : R(!0);
                break;
            }
            x &&
              (B(x, t),
              s((f) => new Set([...f, t])),
              b({ title: "Action completed", description: `Completed: ${h.label}` }));
          } catch (f) {
            b({
              title: "Failed to execute action",
              description: f instanceof Error ? f.message : "An unexpected error occurred.",
              variant: "destructive",
            });
          }
      },
      [c, k, m, w, x, B, b, A, n],
    ),
    J = o.useCallback(() => {
      if (x && u)
        try {
          (r(x, u, y || void 0),
            v(!1),
            b({ title: "Feedback saved", description: "Thank you for sharing how this scene helped you." }),
            setTimeout(() => {
              n(!1);
            }, 1e3));
        } catch (t) {
          b({
            title: "Failed to save feedback",
            description: t instanceof Error ? t.message : "An unexpected error occurred.",
            variant: "destructive",
          });
        }
    }, [x, u, y, r, b, n]),
    ee = o.useCallback((t) => {
      switch (t) {
        case "call":
          return e.jsx(fe, { className: "h-5 w-5" });
        case "text":
          return e.jsx(je, { className: "h-5 w-5" });
        case "tool":
          return e.jsx(Ms, { className: "h-5 w-5" });
        case "meeting":
          return e.jsx(Ts, { className: "h-5 w-5" });
        case "safety-plan":
          return e.jsx($e, { className: "h-5 w-5" });
        case "reminder":
        case "custom":
        default:
          return e.jsx(ws, { className: "h-5 w-5" });
      }
    }, []);
  return e.jsxs(V, {
    open: l,
    onOpenChange: n,
    children: [
      e.jsxs(Y, {
        className: "max-w-2xl max-h-[90vh] overflow-y-auto",
        children: [
          e.jsxs(oe, {
            children: [
              e.jsx(ce, { className: "text-2xl", children: C.label }),
              e.jsx(de, { children: "Your recovery playbook for this moment" }),
            ],
          }),
          e.jsxs("div", {
            className: "space-y-6",
            children: [
              (C.triggers.length > 0 || C.earlyWarningSigns.length > 0) &&
                e.jsxs(M, {
                  children: [
                    e.jsx(O, { children: e.jsx($, { className: "text-lg", children: "Recognize This?" }) }),
                    e.jsxs(W, {
                      className: "space-y-3",
                      children: [
                        C.triggers.length > 0 &&
                          e.jsxs("div", {
                            children: [
                              e.jsx("p", { className: "text-sm font-medium mb-2", children: "Triggers:" }),
                              e.jsx("div", {
                                className: "flex flex-wrap gap-2",
                                children: C.triggers.map((t, h) => e.jsx(L, { variant: "default", children: t }, h)),
                              }),
                            ],
                          }),
                        C.earlyWarningSigns.length > 0 &&
                          e.jsxs("div", {
                            children: [
                              e.jsx("p", { className: "text-sm font-medium mb-2", children: "Early Warning Signs:" }),
                              e.jsx("div", {
                                className: "flex flex-wrap gap-2",
                                children: C.earlyWarningSigns.map((t, h) =>
                                  e.jsx(L, { variant: "secondary", children: t }, h),
                                ),
                              }),
                            ],
                          }),
                      ],
                    }),
                  ],
                }),
              e.jsxs(M, {
                className: "bg-primary/5 border-primary/20",
                children: [
                  e.jsx(O, { children: e.jsx($, { className: "text-lg", children: "Message from Sober You" }) }),
                  e.jsx(W, {
                    children: e.jsx("p", { className: "text-base leading-relaxed", children: C.messageFromSoberMe }),
                  }),
                ],
              }),
              e.jsxs(M, {
                children: [
                  e.jsxs(O, {
                    children: [
                      e.jsx($, { className: "text-lg", children: "Your Actions" }),
                      e.jsx(ge, { children: "Complete these actions to navigate this moment safely" }),
                    ],
                  }),
                  e.jsx(W, {
                    className: "space-y-3",
                    children: o.useMemo(
                      () =>
                        [...C.actions]
                          .sort((t, h) => t.order - h.order)
                          .map((t) => {
                            const h = c.has(t.id);
                            return e.jsx(
                              P,
                              {
                                variant: h ? "secondary" : "default",
                                size: "lg",
                                className: "w-full justify-start h-auto py-4 px-4",
                                onClick: () => _(t.id, t),
                                disabled: h,
                                "aria-label": `${t.label}${h ? " (completed)" : ""}`,
                                children: e.jsxs("div", {
                                  className: "flex items-center gap-3 flex-1",
                                  children: [
                                    h
                                      ? e.jsx(Ds, { className: "h-5 w-5 text-green-600", "aria-hidden": "true" })
                                      : ee(t.type),
                                    e.jsx("span", { className: "flex-1 text-left", children: t.label }),
                                  ],
                                }),
                              },
                              t.id,
                            );
                          }),
                      [C.actions, c, _],
                    ),
                  }),
                ],
              }),
              c.size > 0 &&
                !j &&
                e.jsx("div", {
                  className: "flex justify-center",
                  children: e.jsx(P, { onClick: () => v(!0), variant: "outline", children: "How did this help?" }),
                }),
              j &&
                e.jsxs(M, {
                  children: [
                    e.jsx(O, { children: e.jsx($, { className: "text-lg", children: "How did this scene help?" }) }),
                    e.jsxs(W, {
                      className: "space-y-4",
                      children: [
                        e.jsxs(is, {
                          value: u,
                          onValueChange: (t) => p(t),
                          children: [
                            e.jsxs("div", {
                              className: "flex items-center space-x-2",
                              children: [
                                e.jsx(le, { value: "helped", id: "helped" }),
                                e.jsx(T, { htmlFor: "helped", className: "cursor-pointer", children: "It helped" }),
                              ],
                            }),
                            e.jsxs("div", {
                              className: "flex items-center space-x-2",
                              children: [
                                e.jsx(le, { value: "partial", id: "partial" }),
                                e.jsx(T, {
                                  htmlFor: "partial",
                                  className: "cursor-pointer",
                                  children: "Partially helpful",
                                }),
                              ],
                            }),
                            e.jsxs("div", {
                              className: "flex items-center space-x-2",
                              children: [
                                e.jsx(le, { value: "didnt-help", id: "didnt-help" }),
                                e.jsx(T, {
                                  htmlFor: "didnt-help",
                                  className: "cursor-pointer",
                                  children: "Didn't help",
                                }),
                              ],
                            }),
                          ],
                        }),
                        e.jsxs("div", {
                          children: [
                            e.jsx(T, { htmlFor: "notes", children: "Notes (Optional)" }),
                            e.jsx(me, {
                              id: "notes",
                              placeholder: "What worked? What didn't? How can this scene be improved?",
                              value: y,
                              onChange: (t) => S(t.target.value),
                              rows: 3,
                              className: "mt-1",
                            }),
                          ],
                        }),
                        e.jsx(P, { onClick: J, className: "w-full", disabled: !u, children: "Save Feedback" }),
                      ],
                    }),
                  ],
                }),
            ],
          }),
        ],
      }),
      e.jsx(V, {
        open: g,
        onOpenChange: i,
        children: e.jsx(Y, {
          className: "max-w-4xl max-h-[90vh] overflow-y-auto p-0",
          children: e.jsx(Qs, { onClose: () => i(!1) }),
        }),
      }),
      e.jsx(V, {
        open: N,
        onOpenChange: R,
        children: e.jsx(Y, {
          className: "max-w-4xl max-h-[90vh] overflow-y-auto p-0",
          children: e.jsx(Ps, {
            onComplete: () => {
              (R(!1), i(!0));
            },
            onCancel: () => R(!1),
          }),
        }),
      }),
    ],
  });
}
var ue = "Checkbox",
  [Js] = ve(ue),
  [et, ye] = Js(ue);
function st(a) {
  const {
      __scopeCheckbox: l,
      checked: n,
      children: x,
      defaultChecked: d,
      disabled: c,
      form: s,
      name: u,
      onCheckedChange: p,
      required: y,
      value: S = "on",
      internal_do_not_use_render: j,
    } = a,
    [v, g] = Ie({ prop: n, defaultProp: d ?? !1, onChange: p, caller: ue }),
    [i, N] = o.useState(null),
    [R, b] = o.useState(null),
    A = o.useRef(!1),
    D = i ? !!s || !!i.closest("form") : !0,
    z = {
      checked: v,
      disabled: c,
      setChecked: g,
      control: i,
      setControl: N,
      name: u,
      form: s,
      value: S,
      hasConsumerStoppedPropagationRef: A,
      required: y,
      defaultChecked: G(d) ? !1 : d,
      isFormControl: D,
      bubbleInput: R,
      setBubbleInput: b,
    };
  return e.jsx(et, { scope: l, ...z, children: tt(j) ? j(z) : x });
}
var ls = "CheckboxTrigger",
  os = o.forwardRef(({ __scopeCheckbox: a, onKeyDown: l, onClick: n, ...x }, d) => {
    const {
        control: c,
        value: s,
        disabled: u,
        checked: p,
        required: y,
        setControl: S,
        setChecked: j,
        hasConsumerStoppedPropagationRef: v,
        isFormControl: g,
        bubbleInput: i,
      } = ye(ls, a),
      N = Z(d, S),
      R = o.useRef(p);
    return (
      o.useEffect(() => {
        const b = c == null ? void 0 : c.form;
        if (b) {
          const A = () => j(R.current);
          return (b.addEventListener("reset", A), () => b.removeEventListener("reset", A));
        }
      }, [c, j]),
      e.jsx(H.button, {
        type: "button",
        role: "checkbox",
        "aria-checked": G(p) ? "mixed" : p,
        "aria-required": y,
        "data-state": us(p),
        "data-disabled": u ? "" : void 0,
        disabled: u,
        value: s,
        ...x,
        ref: N,
        onKeyDown: Q(l, (b) => {
          b.key === "Enter" && b.preventDefault();
        }),
        onClick: Q(n, (b) => {
          (j((A) => (G(A) ? !0 : !A)),
            i && g && ((v.current = b.isPropagationStopped()), v.current || b.stopPropagation()));
        }),
      })
    );
  });
os.displayName = ls;
var Ne = o.forwardRef((a, l) => {
  const {
    __scopeCheckbox: n,
    name: x,
    checked: d,
    defaultChecked: c,
    required: s,
    disabled: u,
    value: p,
    onCheckedChange: y,
    form: S,
    ...j
  } = a;
  return e.jsx(st, {
    __scopeCheckbox: n,
    checked: d,
    defaultChecked: c,
    disabled: u,
    required: s,
    onCheckedChange: y,
    name: x,
    form: S,
    value: p,
    internal_do_not_use_render: ({ isFormControl: v }) =>
      e.jsxs(e.Fragment, {
        children: [e.jsx(os, { ...j, ref: l, __scopeCheckbox: n }), v && e.jsx(hs, { __scopeCheckbox: n })],
      }),
  });
});
Ne.displayName = ue;
var cs = "CheckboxIndicator",
  ds = o.forwardRef((a, l) => {
    const { __scopeCheckbox: n, forceMount: x, ...d } = a,
      c = ye(cs, n);
    return e.jsx(Ee, {
      present: x || G(c.checked) || c.checked === !0,
      children: e.jsx(H.span, {
        "data-state": us(c.checked),
        "data-disabled": c.disabled ? "" : void 0,
        ...d,
        ref: l,
        style: { pointerEvents: "none", ...a.style },
      }),
    });
  });
ds.displayName = cs;
var ms = "CheckboxBubbleInput",
  hs = o.forwardRef(({ __scopeCheckbox: a, ...l }, n) => {
    const {
        control: x,
        hasConsumerStoppedPropagationRef: d,
        checked: c,
        defaultChecked: s,
        required: u,
        disabled: p,
        name: y,
        value: S,
        form: j,
        bubbleInput: v,
        setBubbleInput: g,
      } = ye(ms, a),
      i = Z(n, g),
      N = Fe(c),
      R = _e(x);
    o.useEffect(() => {
      const A = v;
      if (!A) return;
      const D = window.HTMLInputElement.prototype,
        B = Object.getOwnPropertyDescriptor(D, "checked").set,
        r = !d.current;
      if (N !== c && B) {
        const F = new Event("click", { bubbles: r });
        ((A.indeterminate = G(c)), B.call(A, G(c) ? !1 : c), A.dispatchEvent(F));
      }
    }, [v, N, c, d]);
    const b = o.useRef(G(c) ? !1 : c);
    return e.jsx(H.input, {
      type: "checkbox",
      "aria-hidden": !0,
      defaultChecked: s ?? b.current,
      required: u,
      disabled: p,
      name: y,
      value: S,
      form: j,
      ...l,
      tabIndex: -1,
      ref: i,
      style: {
        ...l.style,
        ...R,
        position: "absolute",
        pointerEvents: "none",
        opacity: 0,
        margin: 0,
        transform: "translateX(-100%)",
      },
    });
  });
hs.displayName = ms;
function tt(a) {
  return typeof a == "function";
}
function G(a) {
  return a === "indeterminate";
}
function us(a) {
  return G(a) ? "indeterminate" : a ? "checked" : "unchecked";
}
const ps = o.forwardRef(({ className: a, ...l }, n) =>
  e.jsx(Ne, {
    ref: n,
    className: U(
      "peer h-4 w-4 shrink-0 rounded-sm border border-primary ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground",
      a,
    ),
    ...l,
    children: e.jsx(ds, {
      className: U("flex items-center justify-center text-current"),
      children: e.jsx(As, { className: "h-4 w-4" }),
    }),
  }),
);
ps.displayName = Ne.displayName;
const at = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  rt = [
    { value: "call", label: "Call Contact" },
    { value: "text", label: "Text Contact" },
    { value: "tool", label: "Use Tool" },
    { value: "reminder", label: "Reminder" },
    { value: "custom", label: "Custom Action" },
    { value: "meeting", label: "Find Meeting" },
    { value: "safety-plan", label: "Open Safety Plan" },
  ],
  nt = ["breathing", "grounding", "meditation", "journal", "affirmations"];
function it({ scene: a, open: l, onOpenChange: n }) {
  const [, x] = De(),
    [d, c] = o.useState(1),
    [s, u] = o.useState({
      label: "",
      description: "",
      triggers: [],
      earlyWarningSigns: [],
      actions: [],
      messageFromSoberMe: "",
      active: !0,
      timeTriggers: void 0,
    }),
    p = E((m) => m.createRecoveryScene),
    y = E((m) => m.updateRecoveryScene),
    j = E((m) => m.getContacts)(),
    v = !!a,
    g = 6;
  o.useEffect(() => {
    l &&
      (u(
        a
          ? {
              label: a.label,
              description: a.description || "",
              triggers: [...a.triggers],
              earlyWarningSigns: [...a.earlyWarningSigns],
              actions: [...a.actions],
              messageFromSoberMe: a.messageFromSoberMe,
              active: a.active,
              timeTriggers: a.timeTriggers,
            }
          : {
              label: "",
              description: "",
              triggers: [],
              earlyWarningSigns: [],
              actions: [],
              messageFromSoberMe: "",
              active: !0,
              timeTriggers: void 0,
            },
      ),
      c(1));
  }, [a, l]);
  const i = () => {
      const m = prompt("Enter a trigger (e.g., loneliness, stress, boredom):");
      m && m.trim() && u({ ...s, triggers: [...(s.triggers || []), m.trim()] });
    },
    N = (m) => {
      var w;
      u({ ...s, triggers: ((w = s.triggers) == null ? void 0 : w.filter((C, k) => k !== m)) || [] });
    },
    R = () => {
      const m = prompt("Enter an early warning sign (e.g., tight chest, racing thoughts):");
      m && m.trim() && u({ ...s, earlyWarningSigns: [...(s.earlyWarningSigns || []), m.trim()] });
    },
    b = (m) => {
      var w;
      u({ ...s, earlyWarningSigns: ((w = s.earlyWarningSigns) == null ? void 0 : w.filter((C, k) => k !== m)) || [] });
    },
    A = () => {
      var w;
      const m = {
        id: `action_${Date.now()}`,
        type: "custom",
        label: "",
        data: "",
        order: (((w = s.actions) == null ? void 0 : w.length) || 0) + 1,
      };
      u({ ...s, actions: [...(s.actions || []), m] });
    },
    D = (m, w) => {
      const C = [...(s.actions || [])],
        _ = { ...C[m], ...w };
      (w.type === "safety-plan" && (!_.label || _.label.trim() === "") && (_.label = "Open Safety Plan"),
        (C[m] = _),
        u({ ...s, actions: C }));
    },
    z = (m) => {
      var w;
      u({ ...s, actions: ((w = s.actions) == null ? void 0 : w.filter((C, k) => k !== m)) || [] });
    },
    B = () => {
      var w, C;
      const m = [];
      if (
        ((!s.label || s.label.trim().length < 3) && m.push("Scene name must be at least 3 characters"),
        (!s.triggers || s.triggers.length === 0) && m.push("Add at least one trigger"),
        (!s.earlyWarningSigns || s.earlyWarningSigns.length === 0) && m.push("Add at least one early warning sign"),
        (!s.actions || s.actions.length === 0) && m.push("Add at least one action"),
        (!s.messageFromSoberMe || s.messageFromSoberMe.trim().length < 10) &&
          m.push("Message from sober you must be at least 10 characters"),
        (w = s.actions) == null ||
          w.forEach((k, _) => {
            ((!k.label || k.label.trim().length === 0) && m.push(`Action ${_ + 1} must have a label`),
              (k.type === "call" || k.type === "text") &&
                !k.contactId &&
                !k.data &&
                m.push(`Action ${_ + 1}: Select a contact or provide phone number`),
              k.type === "tool" && !k.data && m.push(`Action ${_ + 1}: Select a tool`));
          }),
        m.length > 0)
      ) {
        alert(`Please fix the following:

${m.join(`
`)}`);
        return;
      }
      try {
        (v && a
          ? y(a.id, s)
          : p({
              label: s.label.trim(),
              description: (C = s.description) == null ? void 0 : C.trim(),
              triggers: s.triggers || [],
              earlyWarningSigns: s.earlyWarningSigns || [],
              actions: s.actions || [],
              messageFromSoberMe: s.messageFromSoberMe.trim(),
              active: s.active ?? !0,
              timeTriggers: s.timeTriggers,
            }),
          n(!1));
      } catch (k) {
        (console.error("Failed to save scene:", k),
          alert(`Failed to save scene: ${k instanceof Error ? k.message : "Unknown error"}`));
      }
    },
    r = () => {
      var m, w, C;
      switch (d) {
        case 1:
          return !!s.label;
        case 2:
          return (((m = s.triggers) == null ? void 0 : m.length) || 0) > 0;
        case 3:
          return (((w = s.earlyWarningSigns) == null ? void 0 : w.length) || 0) > 0;
        case 4:
          return (((C = s.actions) == null ? void 0 : C.length) || 0) > 0;
        case 5:
          return !!s.messageFromSoberMe;
        default:
          return !0;
      }
    },
    F = () => {
      var m, w, C, k, _, J, ee;
      switch (d) {
        case 1:
          return e.jsxs("div", {
            className: "space-y-4",
            children: [
              e.jsxs("div", {
                children: [
                  e.jsx(T, { htmlFor: "label", children: "Scene Name *" }),
                  e.jsx(X, {
                    id: "label",
                    placeholder: "e.g., Home alone after 10pm",
                    value: s.label || "",
                    onChange: (t) => u({ ...s, label: t.target.value }),
                    className: "mt-1",
                  }),
                ],
              }),
              e.jsxs("div", {
                children: [
                  e.jsx(T, { htmlFor: "description", children: "Description (Optional)" }),
                  e.jsx(me, {
                    id: "description",
                    placeholder: "Describe when this scene typically occurs...",
                    value: s.description || "",
                    onChange: (t) => u({ ...s, description: t.target.value }),
                    className: "mt-1",
                    rows: 3,
                  }),
                ],
              }),
              e.jsx("div", {
                children: e.jsxs(P, {
                  type: "button",
                  variant: "outline",
                  size: "sm",
                  onClick: () => {
                    const t = s.label
                      ? `I'm creating a recovery scene called "${s.label}". ${s.description ? `Description: ${s.description}. ` : ""}Can you help me identify triggers, early warning signs, and actions for this scene?`
                      : "I need help creating a recovery scene. Can you suggest triggers, early warning signs, and actions?";
                    (sessionStorage.setItem("copilot_initial_message", t), x("/ai-sponsor"));
                  },
                  className: "gap-2",
                  children: [e.jsx(ze, { className: "h-3 w-3" }), "Help me create this scene"],
                }),
              }),
              e.jsxs("div", {
                className: "flex items-center space-x-2",
                children: [
                  e.jsx(ps, { id: "active", checked: s.active, onCheckedChange: (t) => u({ ...s, active: t === !0 }) }),
                  e.jsx(T, {
                    htmlFor: "active",
                    className: "cursor-pointer",
                    children: "Active (scene will be available for use)",
                  }),
                ],
              }),
            ],
          });
        case 2:
          return e.jsx("div", {
            className: "space-y-4",
            children: e.jsxs("div", {
              children: [
                e.jsx(T, { children: "Triggers *" }),
                e.jsx("p", {
                  className: "text-sm text-muted-foreground mb-2",
                  children: "What situations, feelings, or thoughts tend to lead to this scene?",
                }),
                e.jsx("div", {
                  className: "flex flex-wrap gap-2 mb-2",
                  children:
                    (m = s.triggers) == null
                      ? void 0
                      : m.map((t, h) =>
                          e.jsxs(
                            L,
                            {
                              variant: "default",
                              className: "text-sm py-1 px-2",
                              children: [
                                t,
                                e.jsx("button", {
                                  onClick: () => N(h),
                                  className: "ml-2 hover:opacity-70",
                                  "aria-label": `Remove ${t}`,
                                  children: e.jsx(te, { className: "h-3 w-3" }),
                                }),
                              ],
                            },
                            h,
                          ),
                        ),
                }),
                e.jsxs(P, {
                  type: "button",
                  variant: "outline",
                  onClick: i,
                  size: "sm",
                  children: [e.jsx(xe, { className: "h-4 w-4 mr-2" }), "Add Trigger"],
                }),
              ],
            }),
          });
        case 3:
          return e.jsx("div", {
            className: "space-y-4",
            children: e.jsxs("div", {
              children: [
                e.jsx(T, { children: "Early Warning Signs *" }),
                e.jsx("p", {
                  className: "text-sm text-muted-foreground mb-2",
                  children: "What body cues or thoughts signal that this scene is starting?",
                }),
                e.jsx("div", {
                  className: "flex flex-wrap gap-2 mb-2",
                  children:
                    (w = s.earlyWarningSigns) == null
                      ? void 0
                      : w.map((t, h) =>
                          e.jsxs(
                            L,
                            {
                              variant: "secondary",
                              className: "text-sm py-1 px-2",
                              children: [
                                t,
                                e.jsx("button", {
                                  onClick: () => b(h),
                                  className: "ml-2 hover:opacity-70",
                                  "aria-label": `Remove ${t}`,
                                  children: e.jsx(te, { className: "h-3 w-3" }),
                                }),
                              ],
                            },
                            h,
                          ),
                        ),
                }),
                e.jsxs(P, {
                  type: "button",
                  variant: "outline",
                  onClick: R,
                  size: "sm",
                  children: [e.jsx(xe, { className: "h-4 w-4 mr-2" }), "Add Warning Sign"],
                }),
              ],
            }),
          });
        case 4:
          return e.jsx("div", {
            className: "space-y-4",
            children: e.jsxs("div", {
              children: [
                e.jsx(T, { children: "Actions *" }),
                e.jsx("p", {
                  className: "text-sm text-muted-foreground mb-2",
                  children: "What actions should be taken when this scene is activated? (Add up to 3)",
                }),
                (C = s.actions) == null
                  ? void 0
                  : C.map((t, h) =>
                      e.jsxs(
                        "div",
                        {
                          className: "border rounded-lg p-4 space-y-3 mb-3",
                          children: [
                            e.jsxs("div", {
                              className: "flex items-center justify-between",
                              children: [
                                e.jsxs("span", { className: "text-sm font-medium", children: ["Action ", h + 1] }),
                                e.jsx(P, {
                                  type: "button",
                                  variant: "ghost",
                                  size: "sm",
                                  onClick: () => z(h),
                                  children: e.jsx(te, { className: "h-4 w-4" }),
                                }),
                              ],
                            }),
                            e.jsxs("div", {
                              children: [
                                e.jsx(T, { children: "Type" }),
                                e.jsxs(ae, {
                                  value: t.type,
                                  onValueChange: (f) => D(h, { type: f }),
                                  children: [
                                    e.jsx(re, { children: e.jsx(ne, {}) }),
                                    e.jsx(ie, {
                                      children: rt.map((f) => e.jsx(K, { value: f.value, children: f.label }, f.value)),
                                    }),
                                  ],
                                }),
                              ],
                            }),
                            e.jsxs("div", {
                              children: [
                                e.jsx(T, { children: "Label" }),
                                e.jsx(X, {
                                  value: t.label,
                                  onChange: (f) => D(h, { label: f.target.value }),
                                  placeholder:
                                    t.type === "safety-plan"
                                      ? "e.g., Open Safety Plan"
                                      : t.type === "call"
                                        ? "e.g., Call Sarah"
                                        : t.type === "tool"
                                          ? "e.g., Do breathing exercise"
                                          : "e.g., Action label",
                                }),
                              ],
                            }),
                            t.type === "call" || t.type === "text"
                              ? e.jsxs("div", {
                                  children: [
                                    e.jsx(T, { children: "Contact" }),
                                    e.jsxs(ae, {
                                      value: t.contactId || "",
                                      onValueChange: (f) => D(h, { contactId: f }),
                                      children: [
                                        e.jsx(re, { children: e.jsx(ne, { placeholder: "Select contact" }) }),
                                        e.jsx(ie, {
                                          children: j.map((f) =>
                                            e.jsxs(
                                              K,
                                              { value: f.id, children: [f.name, " ", f.phone && `(${f.phone})`] },
                                              f.id,
                                            ),
                                          ),
                                        }),
                                      ],
                                    }),
                                  ],
                                })
                              : t.type === "tool"
                                ? e.jsxs("div", {
                                    children: [
                                      e.jsx(T, { children: "Tool" }),
                                      e.jsxs(ae, {
                                        value: t.data,
                                        onValueChange: (f) => D(h, { data: f }),
                                        children: [
                                          e.jsx(re, { children: e.jsx(ne, { placeholder: "Select tool" }) }),
                                          e.jsx(ie, {
                                            children: nt.map((f) =>
                                              e.jsx(
                                                K,
                                                { value: f, children: f.charAt(0).toUpperCase() + f.slice(1) },
                                                f,
                                              ),
                                            ),
                                          }),
                                        ],
                                      }),
                                    ],
                                  })
                                : t.type === "safety-plan"
                                  ? e.jsx("div", {
                                      className: "text-sm text-muted-foreground p-2 bg-muted/30 rounded-md",
                                      children:
                                        "This action will open your Safety Plan when the scene is activated. No additional configuration needed.",
                                    })
                                  : e.jsxs("div", {
                                      children: [
                                        e.jsx(T, { children: "Data / Details" }),
                                        e.jsx(X, {
                                          value: t.data,
                                          onChange: (f) => D(h, { data: f.target.value }),
                                          placeholder:
                                            t.type === "reminder"
                                              ? "Reminder text..."
                                              : t.type === "custom"
                                                ? "Action details..."
                                                : "Additional data...",
                                        }),
                                      ],
                                    }),
                          ],
                        },
                        h,
                      ),
                    ),
                (!s.actions || s.actions.length < 3) &&
                  e.jsxs(P, {
                    type: "button",
                    variant: "outline",
                    onClick: A,
                    size: "sm",
                    children: [e.jsx(xe, { className: "h-4 w-4 mr-2" }), "Add Action"],
                  }),
              ],
            }),
          });
        case 5:
          return e.jsx("div", {
            className: "space-y-4",
            children: e.jsxs("div", {
              children: [
                e.jsx(T, { htmlFor: "message", children: "Message from Sober You *" }),
                e.jsx("p", {
                  className: "text-sm text-muted-foreground mb-2",
                  children: "Write a message that your sober self would want your struggling self to hear right now.",
                }),
                e.jsx(me, {
                  id: "message",
                  placeholder: "Remember: This feeling is temporary. You are strong. Call someone if needed...",
                  value: s.messageFromSoberMe || "",
                  onChange: (t) => u({ ...s, messageFromSoberMe: t.target.value }),
                  className: "mt-1",
                  rows: 6,
                }),
              ],
            }),
          });
        case 6:
          return e.jsx("div", {
            className: "space-y-4",
            children: e.jsxs("div", {
              children: [
                e.jsx(T, { children: "Time Triggers (Optional)" }),
                e.jsx("p", {
                  className: "text-sm text-muted-foreground mb-2",
                  children: "When does this scene typically occur?",
                }),
                e.jsxs("div", {
                  className: "space-y-3",
                  children: [
                    e.jsxs("div", {
                      children: [
                        e.jsx(T, { children: "Days of Week" }),
                        e.jsx("div", {
                          className: "flex flex-wrap gap-2 mt-2",
                          children: at.map((t, h) => {
                            var se, pe;
                            const f =
                              ((pe = (se = s.timeTriggers) == null ? void 0 : se.dayOfWeek) == null
                                ? void 0
                                : pe.includes(h)) || !1;
                            return e.jsx(
                              P,
                              {
                                type: "button",
                                variant: f ? "default" : "outline",
                                size: "sm",
                                onClick: () => {
                                  var Se;
                                  const I = ((Se = s.timeTriggers) == null ? void 0 : Se.dayOfWeek) || [],
                                    q = f ? I.filter((xs) => xs !== h) : [...I, h];
                                  u({
                                    ...s,
                                    timeTriggers: { ...s.timeTriggers, dayOfWeek: q.length > 0 ? q : void 0 },
                                  });
                                },
                                children: t.slice(0, 3),
                              },
                              h,
                            );
                          }),
                        }),
                      ],
                    }),
                    e.jsxs("div", {
                      className: "grid grid-cols-2 gap-2",
                      children: [
                        e.jsxs("div", {
                          children: [
                            e.jsx(T, { children: "Start Time" }),
                            e.jsx(X, {
                              type: "time",
                              value:
                                ((_ = (k = s.timeTriggers) == null ? void 0 : k.timeRange) == null
                                  ? void 0
                                  : _.start) || "",
                              onChange: (t) => {
                                var h, f;
                                return u({
                                  ...s,
                                  timeTriggers: {
                                    ...s.timeTriggers,
                                    timeRange: {
                                      start: t.target.value,
                                      end:
                                        ((f = (h = s.timeTriggers) == null ? void 0 : h.timeRange) == null
                                          ? void 0
                                          : f.end) || "23:59",
                                    },
                                  },
                                });
                              },
                            }),
                          ],
                        }),
                        e.jsxs("div", {
                          children: [
                            e.jsx(T, { children: "End Time" }),
                            e.jsx(X, {
                              type: "time",
                              value:
                                ((ee = (J = s.timeTriggers) == null ? void 0 : J.timeRange) == null
                                  ? void 0
                                  : ee.end) || "",
                              onChange: (t) => {
                                var h, f;
                                return u({
                                  ...s,
                                  timeTriggers: {
                                    ...s.timeTriggers,
                                    timeRange: {
                                      start:
                                        ((f = (h = s.timeTriggers) == null ? void 0 : h.timeRange) == null
                                          ? void 0
                                          : f.start) || "00:00",
                                      end: t.target.value,
                                    },
                                  },
                                });
                              },
                            }),
                          ],
                        }),
                      ],
                    }),
                  ],
                }),
              ],
            }),
          });
        default:
          return null;
      }
    };
  return e.jsx(V, {
    open: l,
    onOpenChange: n,
    children: e.jsxs(Y, {
      className: "max-w-2xl max-h-[90vh] overflow-y-auto",
      children: [
        e.jsxs(oe, {
          children: [
            e.jsx(ce, { children: v ? "Edit Recovery Scene" : "Create Recovery Scene" }),
            e.jsxs(de, {
              children: ["Step ", d, " of ", g, ": Create a situation-specific playbook for high-risk moments"],
            }),
          ],
        }),
        e.jsxs("div", {
          className: "space-y-4",
          children: [
            e.jsx(Is, { value: (d / g) * 100, className: "h-2" }),
            F(),
            e.jsxs("div", {
              className: "flex justify-between pt-4",
              children: [
                e.jsxs(P, {
                  type: "button",
                  variant: "outline",
                  onClick: () => c(Math.max(1, d - 1)),
                  disabled: d === 1,
                  children: [e.jsx(Es, { className: "h-4 w-4 mr-2" }), "Previous"],
                }),
                d < g
                  ? e.jsxs(P, {
                      type: "button",
                      onClick: () => c(Math.min(g, d + 1)),
                      disabled: !r(),
                      children: ["Next", e.jsx(Fs, { className: "h-4 w-4 ml-2" })],
                    })
                  : e.jsx(P, { type: "button", onClick: B, children: v ? "Save Changes" : "Create Scene" }),
              ],
            }),
          ],
        }),
      ],
    }),
  });
}
function It({ variant: a = "fab" }) {
  const [l, n] = o.useState(null),
    [x, d] = o.useState(!1),
    [c, s] = o.useState(!1),
    u = E((i) => i.getActiveRecoveryScenes),
    p = E((i) => i.getScenesForTime),
    y = E((i) => i.activateScene),
    S = u(),
    j = p(new Date()),
    v = Me.useCallback(
      (i) => {
        try {
          (y(i, "manual"), n(i), d(!1));
        } catch (N) {
          console.error("Failed to activate scene:", N);
        }
      },
      [y],
    ),
    g = e.jsxs(P, {
      size: a === "fab" ? "lg" : "default",
      className: a === "fab" ? "fixed bottom-24 right-4 z-50 rounded-full shadow-lg" : "",
      children: [e.jsx(ze, { className: "h-5 w-5 mr-2" }), "I'm in a scene"],
    });
  return e.jsxs(e.Fragment, {
    children: [
      e.jsxs(Ws, {
        open: x,
        onOpenChange: d,
        children: [
          e.jsx(Os, { asChild: !0, children: g }),
          e.jsxs(Ue, {
            side: "bottom",
            className: "h-[80vh]",
            children: [
              e.jsxs(Ge, {
                children: [
                  e.jsx(Le, { children: "Recovery Scenes" }),
                  e.jsx(He, { children: "Select a scene that matches your current situation" }),
                ],
              }),
              e.jsxs("div", {
                className: "mt-6 space-y-6 overflow-y-auto",
                children: [
                  j.length > 0 &&
                    e.jsxs("div", {
                      children: [
                        e.jsxs("div", {
                          className: "flex items-center gap-2 mb-3",
                          children: [
                            e.jsx(_s, { className: "h-4 w-4 text-primary" }),
                            e.jsx("h3", { className: "font-semibold", children: "Suggested for Right Now" }),
                          ],
                        }),
                        e.jsx("div", {
                          className: "space-y-2",
                          children: j.map((i) =>
                            e.jsxs(
                              M,
                              {
                                className: "cursor-pointer hover:shadow-md transition-shadow",
                                onClick: () => v(i.id),
                                children: [
                                  e.jsxs(O, {
                                    className: "pb-3",
                                    children: [
                                      e.jsxs("div", {
                                        className: "flex items-start justify-between",
                                        children: [
                                          e.jsx($, { className: "text-base", children: i.label }),
                                          e.jsx(L, { variant: "default", children: "Suggested" }),
                                        ],
                                      }),
                                      i.description && e.jsx(ge, { className: "text-sm", children: i.description }),
                                    ],
                                  }),
                                  e.jsxs(W, {
                                    children: [
                                      e.jsx("div", {
                                        className: "flex flex-wrap gap-1 mb-2",
                                        children: i.triggers
                                          .slice(0, 3)
                                          .map((N, R) =>
                                            e.jsx(L, { variant: "outline", className: "text-xs", children: N }, R),
                                          ),
                                      }),
                                      e.jsxs(P, {
                                        variant: "default",
                                        size: "sm",
                                        className: "w-full",
                                        children: [e.jsx(we, { className: "h-4 w-4 mr-2" }), "Use This Scene"],
                                      }),
                                    ],
                                  }),
                                ],
                              },
                              i.id,
                            ),
                          ),
                        }),
                      ],
                    }),
                  S.length > 0 &&
                    e.jsxs("div", {
                      children: [
                        e.jsx("h3", { className: "font-semibold mb-3", children: "All Active Scenes" }),
                        e.jsx("div", {
                          className: "space-y-2",
                          children: S.filter((i) => !j.find((N) => N.id === i.id)).map((i) =>
                            e.jsxs(
                              M,
                              {
                                className: "cursor-pointer hover:shadow-md transition-shadow",
                                onClick: () => v(i.id),
                                children: [
                                  e.jsxs(O, {
                                    className: "pb-3",
                                    children: [
                                      e.jsx($, { className: "text-base", children: i.label }),
                                      i.description && e.jsx(ge, { className: "text-sm", children: i.description }),
                                    ],
                                  }),
                                  e.jsxs(W, {
                                    children: [
                                      e.jsx("div", {
                                        className: "flex flex-wrap gap-1 mb-2",
                                        children: i.triggers
                                          .slice(0, 3)
                                          .map((N, R) =>
                                            e.jsx(L, { variant: "outline", className: "text-xs", children: N }, R),
                                          ),
                                      }),
                                      e.jsxs("div", {
                                        className: "text-xs text-muted-foreground mb-2",
                                        children: [
                                          i.actions.length,
                                          " action",
                                          i.actions.length !== 1 ? "s" : "",
                                          " • Used",
                                          " ",
                                          i.usageCount,
                                          " time",
                                          i.usageCount !== 1 ? "s" : "",
                                        ],
                                      }),
                                      e.jsxs(P, {
                                        variant: "outline",
                                        size: "sm",
                                        className: "w-full",
                                        children: [e.jsx(we, { className: "h-4 w-4 mr-2" }), "Use This Scene"],
                                      }),
                                    ],
                                  }),
                                ],
                              },
                              i.id,
                            ),
                          ),
                        }),
                      ],
                    }),
                  S.length === 0 &&
                    e.jsx(M, {
                      children: e.jsxs(W, {
                        className: "py-12 text-center",
                        children: [
                          e.jsx("p", {
                            className: "text-muted-foreground mb-4",
                            children: "No active scenes yet. Create your first recovery scene to get started!",
                          }),
                          e.jsx(P, {
                            variant: "outline",
                            onClick: () => {
                              (d(!1), s(!0));
                            },
                            children: "Create Scene",
                          }),
                        ],
                      }),
                    }),
                ],
              }),
            ],
          }),
        ],
      }),
      l && e.jsx(Zs, { sceneId: l, open: !!l, onOpenChange: (i) => !i && n(null) }),
      e.jsx(it, { open: c, onOpenChange: s }),
    ],
  });
}
export { Ds as C, is as R, Ws as S, le as a, Ue as b, Ge as c, Le as d, He as e, Qs as f, It as g };
