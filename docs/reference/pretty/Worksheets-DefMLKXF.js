import { j as s } from "./vendor-ui-BH4o8ZjN.js";
import { r as i } from "./vendor-react-DDFP909V.js";
import {
  u as g,
  t as W,
  C as v,
  l as N,
  m as b,
  p as f,
  F as C,
  b as $,
  f as p,
  D as O,
  g as A,
  h as E,
  i as L,
  j as P,
  k as z,
} from "./index-BvL1uxkl.js";
import { I as y } from "./input-BzWLhMD6.js";
import { T as H } from "./textarea-B2mGJUgk.js";
import { L as M } from "./label-Cvz-UdO1.js";
import { S as V, a as B, b as Y, c as G, d as J } from "./select-BlWMxMqR.js";
import { g as K, b as Q } from "./contentLoader-hmWmjc4z.js";
import { S as U } from "./save-CA-abW_1.js";
import "./vendor-utils-BCmzG2VI.js";
import "./vendor-animations-Bl0yB18n.js";
import "./chevron-down-D7YHioDF.js";
import "./check-wcA01S1z.js";
function de() {
  const [o, S] = i.useState([]),
    [n, x] = i.useState(null),
    [c, d] = i.useState({}),
    [D, m] = i.useState(!1),
    T = g((e) => e.worksheetResponses),
    w = g((e) => e.saveWorksheetResponse),
    { toast: h } = W();
  i.useEffect(() => {
    F();
  }, []);
  const F = async () => {
      const e = K(),
        t = await Promise.all(
          e.map(async (r) => {
            const a = await Q(r);
            return { id: r, template: a };
          }),
        );
      S(t);
    },
    k = (e, t) => {
      const r = Object.values(T).filter((a) => a.templateId === e);
      return {
        id: e,
        template: t,
        completed: r.length,
        total: (t == null ? void 0 : t.fields.filter((a) => a.required).length) || 0,
      };
    },
    u = (e) => {
      const t = o.find((r) => r.id === e);
      t != null && t.template && (x(t.template), d({}), m(!0));
    },
    j = () => {
      (m(!1), x(null), d({}));
    },
    l = (e, t) => {
      d((r) => ({ ...r, [e]: t }));
    },
    R = () => {
      if (!n) return !1;
      const t = n.fields
        .filter((r) => r.required)
        .filter((r) => {
          const a = c[r.id];
          return a == null || a === "";
        });
      return t.length > 0
        ? (h({
            title: "Missing required fields",
            description: `Please fill in: ${t.map((r) => r.label).join(", ")}`,
            variant: "destructive",
          }),
          !1)
        : !0;
    },
    q = () => {
      !R() ||
        !n ||
        (w({ templateId: n.id, responses: c }),
        h({ title: "Response saved", description: "Your worksheet response has been recorded." }),
        j());
    },
    I = (e) => {
      var r;
      const t = c[e.id] || "";
      switch (e.type) {
        case "text":
          return s.jsx(y, {
            id: e.id,
            name: e.id,
            value: t,
            onChange: (a) => l(e.id, a.target.value),
            placeholder: e.help,
            "data-testid": `input-${e.id}`,
          });
        case "textarea":
          return s.jsx(H, {
            id: e.id,
            name: e.id,
            value: t,
            onChange: (a) => l(e.id, a.target.value),
            placeholder: e.help,
            className: "min-h-24 resize-y",
            "data-testid": `textarea-${e.id}`,
          });
        case "number":
          return s.jsx(y, {
            id: e.id,
            name: e.id,
            type: "number",
            value: t,
            onChange: (a) => l(e.id, a.target.value),
            placeholder: e.help,
            "data-testid": `number-${e.id}`,
          });
        case "select":
          return s.jsxs(V, {
            value: t,
            onValueChange: (a) => l(e.id, a),
            children: [
              s.jsx(B, {
                id: e.id,
                name: e.id,
                "data-testid": `select-${e.id}`,
                children: s.jsx(Y, { placeholder: e.help || "Select an option" }),
              }),
              s.jsx(G, {
                children: (r = e.options) == null ? void 0 : r.map((a) => s.jsx(J, { value: a, children: a }, a)),
              }),
            ],
          });
        default:
          return null;
      }
    };
  return s.jsxs(s.Fragment, {
    children: [
      s.jsxs("div", {
        className: "max-w-4xl mx-auto px-6 pb-8 sm:pb-12 pt-8",
        children: [
          s.jsxs("header", {
            className: "mb-8",
            children: [
              s.jsx("h1", {
                className: "text-3xl font-semibold text-foreground mb-2",
                "data-testid": "text-worksheets-title",
                children: "Worksheets",
              }),
              s.jsx("p", {
                className: "text-base text-muted-foreground",
                children: "Structured exercises to support your recovery",
              }),
            ],
          }),
          s.jsxs("div", {
            className: "space-y-6",
            children: [
              o.length === 0 &&
                s.jsx("div", {
                  className: "text-center py-12 text-muted-foreground",
                  children: s.jsx("p", { children: "Loading worksheets..." }),
                }),
              s.jsx("div", {
                className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
                children: o.map((e) => {
                  if (!e.template)
                    return s.jsx(
                      v,
                      {
                        className: "opacity-50",
                        children: s.jsxs(N, {
                          children: [
                            s.jsx(b, { children: "Worksheet not available" }),
                            s.jsxs(f, { children: ["Template file missing for ", e.id] }),
                          ],
                        }),
                      },
                      e.id,
                    );
                  const t = k(e.id, e.template);
                  return s.jsxs(
                    v,
                    {
                      className: "cursor-pointer hover-elevate active-elevate-2 transition-all",
                      onClick: () => u(e.id),
                      "data-testid": `worksheet-${e.id}`,
                      children: [
                        s.jsx(N, {
                          className: "flex flex-row items-start justify-between gap-4 space-y-0",
                          children: s.jsxs("div", {
                            className: "flex-1",
                            children: [
                              s.jsxs("div", {
                                className: "flex items-center gap-3 mb-2",
                                children: [
                                  s.jsx(C, { className: "h-5 w-5 text-primary" }),
                                  s.jsx(b, { children: e.template.title }),
                                ],
                              }),
                              s.jsx(f, { children: e.template.description }),
                            ],
                          }),
                        }),
                        s.jsxs($, {
                          children: [
                            s.jsx("div", {
                              className: "space-y-2",
                              children: s.jsxs("div", {
                                className: "flex justify-between text-sm text-muted-foreground",
                                children: [
                                  s.jsx("span", { children: "Saved Responses" }),
                                  s.jsx("span", { children: t.completed }),
                                ],
                              }),
                            }),
                            s.jsx(p, {
                              variant: "outline",
                              size: "sm",
                              className: "w-full mt-4",
                              onClick: (r) => {
                                (r.stopPropagation(), u(e.id));
                              },
                              "data-testid": `button-start-${e.id}`,
                              children: t.completed === 0 ? "Complete This Worksheet" : "Add New Response",
                            }),
                          ],
                        }),
                      ],
                    },
                    e.id,
                  );
                }),
              }),
            ],
          }),
        ],
      }),
      s.jsx(O, {
        open: D,
        onOpenChange: m,
        children: s.jsxs(A, {
          className: "max-w-2xl max-h-[90vh] overflow-y-auto",
          children: [
            s.jsxs(E, {
              children: [
                s.jsxs(L, {
                  className: "flex items-center gap-2",
                  children: [s.jsx(C, { className: "h-5 w-5" }), n == null ? void 0 : n.title],
                }),
                s.jsx(P, { children: n == null ? void 0 : n.description }),
              ],
            }),
            s.jsx("div", {
              className: "space-y-6 py-4",
              children:
                n == null
                  ? void 0
                  : n.fields.map((e) =>
                      s.jsxs(
                        "div",
                        {
                          className: "space-y-2",
                          children: [
                            s.jsxs(M, {
                              htmlFor: e.id,
                              className: "flex items-center gap-2",
                              children: [
                                e.label,
                                e.required && s.jsx("span", { className: "text-destructive", children: "*" }),
                              ],
                            }),
                            e.help &&
                              !e.required &&
                              s.jsx("p", { className: "text-sm text-muted-foreground", children: e.help }),
                            I(e),
                          ],
                        },
                        e.id,
                      ),
                    ),
            }),
            s.jsxs(z, {
              className: "gap-2",
              children: [
                s.jsx(p, {
                  variant: "outline",
                  onClick: j,
                  "data-testid": "button-cancel-worksheet",
                  children: "Cancel",
                }),
                s.jsxs(p, {
                  onClick: q,
                  className: "gap-2",
                  "data-testid": "button-save-worksheet",
                  children: [s.jsx(U, { className: "h-4 w-4" }), "Save Response"],
                }),
              ],
            }),
          ],
        }),
      }),
    ],
  });
}
export { de as default };
