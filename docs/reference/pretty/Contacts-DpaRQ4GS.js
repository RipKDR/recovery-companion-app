import { j as e } from "./vendor-ui-BH4o8ZjN.js";
import { r as o } from "./vendor-react-DDFP909V.js";
import {
  c as U,
  u as h,
  t as J,
  U as T,
  f as n,
  C as j,
  l as A,
  m as E,
  b as f,
  D as Q,
  g as W,
  h as X,
  i as Z,
  j as _,
  k as ee,
} from "./index-BvL1uxkl.js";
import { I as C } from "./input-BzWLhMD6.js";
import { L as l } from "./label-Cvz-UdO1.js";
import { T as se } from "./textarea-B2mGJUgk.js";
import { B as $ } from "./badge-Bqerwj3l.js";
import { S as te, a as ae, b as ne, c as ie, d } from "./select-BlWMxMqR.js";
import { A as le, a as re, b as oe, c as de, d as ce, e as me, f as he, g as xe } from "./alert-dialog-rExhcf2T.js";
import { S as pe } from "./switch-C-NudicW.js";
import { P as F } from "./plus-BmQU7de2.js";
import { S as ue } from "./star-CIMPuT0H.js";
import { T as P } from "./trash-2-Dd9LmORD.js";
import { P as L } from "./phone-BtgSq2MZ.js";
import { M } from "./message-circle-C1o48Ra_.js";
import "./vendor-utils-BCmzG2VI.js";
import "./vendor-animations-Bl0yB18n.js";
import "./chevron-down-D7YHioDF.js";
import "./check-wcA01S1z.js";
/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */ const z = U("Mail", [
  ["rect", { width: "20", height: "16", x: "2", y: "4", rx: "2", key: "18n3k1" }],
  ["path", { d: "m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7", key: "1ocrg3" }],
]);
/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */ const O = U("Pen", [
    [
      "path",
      {
        d: "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z",
        key: "1a8usu",
      },
    ],
  ]),
  N = () => ({ name: "", phone: "", email: "", relationshipType: "friend", isEmergencyContact: !1, notes: "" });
function Me() {
  const H = h((s) => s.getContacts),
    I = h((s) => s.addContact),
    R = h((s) => s.updateContact),
    B = h((s) => s.deleteContact),
    [V, x] = o.useState(!1),
    [q, p] = o.useState(!1),
    [r, u] = o.useState(null),
    [g, v] = o.useState(null),
    [t, a] = o.useState(() => N()),
    { toast: c } = J(),
    i = H(),
    y = i.filter((s) => s.isEmergencyContact),
    b = i.filter((s) => !s.isEmergencyContact),
    m = (s) => {
      (s
        ? (u(s),
          a({
            name: s.name,
            phone: s.phone ?? "",
            email: s.email ?? "",
            relationshipType: s.relationshipType,
            isEmergencyContact: s.isEmergencyContact,
            notes: s.notes ?? "",
          }))
        : (u(null), a(N())),
        x(!0));
    },
    w = () => {
      (x(!1), u(null), a(N()));
    },
    G = () => {
      if (!t.name.trim()) {
        c({ title: "Name required", description: "Please enter a contact name", variant: "destructive" });
        return;
      }
      (r
        ? (R(r.id, { ...t, phone: t.phone || void 0, email: t.email || void 0, notes: t.notes || void 0 }),
          c({ title: "Contact updated", description: `${t.name} has been updated` }))
        : (I({ ...t, phone: t.phone || void 0, email: t.email || void 0, notes: t.notes || void 0 }),
          c({ title: "Contact added", description: `${t.name} has been added to your contacts` })),
        w());
    },
    D = (s) => {
      (v(s), p(!0));
    },
    K = () => {
      if (g) {
        const s = i.find((Y) => Y.id === g);
        (B(g),
          c({ title: "Contact deleted", description: s ? `${s.name} has been removed` : "Contact removed" }),
          v(null),
          p(!1));
      }
    },
    k = (s) => {
      switch (s) {
        case "sponsor":
          return "bg-primary text-primary-foreground";
        case "sponsee":
          return "bg-accent text-accent-foreground";
        case "friend":
          return "bg-secondary text-secondary-foreground";
        case "home-group":
          return "bg-muted text-muted-foreground";
        default:
          return "bg-secondary text-secondary-foreground";
      }
    },
    S = (s) => s.charAt(0).toUpperCase() + s.slice(1).replace("-", " ");
  return e.jsxs("div", {
    className: "max-w-4xl mx-auto px-6 pb-8 sm:pb-12 pt-8",
    children: [
      e.jsxs("header", {
        className: "mb-8",
        children: [
          e.jsx("h1", { className: "text-3xl font-semibold text-foreground mb-2", children: "Fellowship Contacts" }),
          e.jsx("p", { className: "text-base text-muted-foreground", children: "Keep track of your support network" }),
        ],
      }),
      e.jsxs("div", {
        className: "flex items-center justify-between mb-6",
        children: [
          e.jsxs("div", {
            className: "flex items-center gap-2 text-sm text-muted-foreground",
            children: [
              e.jsx(T, { className: "h-4 w-4" }),
              e.jsxs("span", { children: [i.length, " contact", i.length !== 1 ? "s" : ""] }),
            ],
          }),
          e.jsxs(n, {
            onClick: () => m(),
            "data-testid": "button-add-contact",
            children: [e.jsx(F, { className: "h-4 w-4 mr-2" }), "Add Contact"],
          }),
        ],
      }),
      e.jsxs("div", {
        className: "space-y-6",
        children: [
          y.length > 0 &&
            e.jsxs("div", {
              children: [
                e.jsxs("h2", {
                  className: "text-lg font-semibold text-foreground mb-3 flex items-center gap-2",
                  children: [e.jsx(ue, { className: "h-5 w-5 text-primary" }), "Emergency Contacts"],
                }),
                e.jsx("div", {
                  className: "grid gap-4",
                  children: y.map((s) =>
                    e.jsxs(
                      j,
                      {
                        className: "relative",
                        children: [
                          e.jsx(A, {
                            className: "pb-3",
                            children: e.jsxs("div", {
                              className: "flex items-start justify-between gap-3",
                              children: [
                                e.jsxs("div", {
                                  className: "flex-1",
                                  children: [
                                    e.jsx(E, { className: "text-lg mb-1", children: s.name }),
                                    e.jsx($, { className: k(s.relationshipType), children: S(s.relationshipType) }),
                                  ],
                                }),
                                e.jsxs("div", {
                                  className: "flex gap-1",
                                  children: [
                                    e.jsx(n, {
                                      variant: "ghost",
                                      size: "icon",
                                      onClick: () => m(s),
                                      "data-testid": `button-edit-contact-${s.id}`,
                                      children: e.jsx(O, { className: "h-4 w-4" }),
                                    }),
                                    e.jsx(n, {
                                      variant: "ghost",
                                      size: "icon",
                                      onClick: () => D(s.id),
                                      "data-testid": `button-delete-contact-${s.id}`,
                                      children: e.jsx(P, { className: "h-4 w-4" }),
                                    }),
                                  ],
                                }),
                              ],
                            }),
                          }),
                          e.jsxs(f, {
                            className: "space-y-2",
                            children: [
                              s.phone &&
                                e.jsxs("div", {
                                  className: "flex items-center gap-2 text-sm",
                                  children: [
                                    e.jsx(L, { className: "h-4 w-4 text-muted-foreground" }),
                                    e.jsx("a", {
                                      href: `tel:${s.phone}`,
                                      className: "text-primary hover:underline",
                                      "data-testid": `link-phone-${s.id}`,
                                      children: s.phone,
                                    }),
                                  ],
                                }),
                              s.email &&
                                e.jsxs("div", {
                                  className: "flex items-center gap-2 text-sm",
                                  children: [
                                    e.jsx(z, { className: "h-4 w-4 text-muted-foreground" }),
                                    e.jsx("a", {
                                      href: `mailto:${s.email}`,
                                      className: "text-primary hover:underline",
                                      "data-testid": `link-email-${s.id}`,
                                      children: s.email,
                                    }),
                                  ],
                                }),
                              s.notes &&
                                e.jsxs("div", {
                                  className: "flex items-start gap-2 text-sm pt-2 border-t",
                                  children: [
                                    e.jsx(M, { className: "h-4 w-4 text-muted-foreground mt-0.5" }),
                                    e.jsx("p", { className: "text-muted-foreground", children: s.notes }),
                                  ],
                                }),
                            ],
                          }),
                        ],
                      },
                      s.id,
                    ),
                  ),
                }),
              ],
            }),
          b.length > 0 &&
            e.jsxs("div", {
              children: [
                e.jsx("h2", { className: "text-lg font-semibold text-foreground mb-3", children: "All Contacts" }),
                e.jsx("div", {
                  className: "grid gap-4",
                  children: b.map((s) =>
                    e.jsxs(
                      j,
                      {
                        children: [
                          e.jsx(A, {
                            className: "pb-3",
                            children: e.jsxs("div", {
                              className: "flex items-start justify-between gap-3",
                              children: [
                                e.jsxs("div", {
                                  className: "flex-1",
                                  children: [
                                    e.jsx(E, { className: "text-lg mb-1", children: s.name }),
                                    e.jsx($, { className: k(s.relationshipType), children: S(s.relationshipType) }),
                                  ],
                                }),
                                e.jsxs("div", {
                                  className: "flex gap-1",
                                  children: [
                                    e.jsx(n, {
                                      variant: "ghost",
                                      size: "icon",
                                      onClick: () => m(s),
                                      "data-testid": `button-edit-contact-${s.id}`,
                                      children: e.jsx(O, { className: "h-4 w-4" }),
                                    }),
                                    e.jsx(n, {
                                      variant: "ghost",
                                      size: "icon",
                                      onClick: () => D(s.id),
                                      "data-testid": `button-delete-contact-${s.id}`,
                                      children: e.jsx(P, { className: "h-4 w-4" }),
                                    }),
                                  ],
                                }),
                              ],
                            }),
                          }),
                          e.jsxs(f, {
                            className: "space-y-2",
                            children: [
                              s.phone &&
                                e.jsxs("div", {
                                  className: "flex items-center gap-2 text-sm",
                                  children: [
                                    e.jsx(L, { className: "h-4 w-4 text-muted-foreground" }),
                                    e.jsx("a", {
                                      href: `tel:${s.phone}`,
                                      className: "text-primary hover:underline",
                                      "data-testid": `link-phone-${s.id}`,
                                      children: s.phone,
                                    }),
                                  ],
                                }),
                              s.email &&
                                e.jsxs("div", {
                                  className: "flex items-center gap-2 text-sm",
                                  children: [
                                    e.jsx(z, { className: "h-4 w-4 text-muted-foreground" }),
                                    e.jsx("a", {
                                      href: `mailto:${s.email}`,
                                      className: "text-primary hover:underline",
                                      "data-testid": `link-email-${s.id}`,
                                      children: s.email,
                                    }),
                                  ],
                                }),
                              s.notes &&
                                e.jsxs("div", {
                                  className: "flex items-start gap-2 text-sm pt-2 border-t",
                                  children: [
                                    e.jsx(M, { className: "h-4 w-4 text-muted-foreground mt-0.5" }),
                                    e.jsx("p", { className: "text-muted-foreground", children: s.notes }),
                                  ],
                                }),
                            ],
                          }),
                        ],
                      },
                      s.id,
                    ),
                  ),
                }),
              ],
            }),
          i.length === 0 &&
            e.jsx(j, {
              children: e.jsxs(f, {
                className: "py-12 text-center",
                children: [
                  e.jsx(T, { className: "h-12 w-12 text-muted-foreground mx-auto mb-4" }),
                  e.jsx("h3", { className: "text-lg font-semibold text-foreground mb-2", children: "No contacts yet" }),
                  e.jsx("p", {
                    className: "text-sm text-muted-foreground mb-4",
                    children: "Add your sponsor, fellowship friends, and support network",
                  }),
                  e.jsxs(n, {
                    onClick: () => m(),
                    "data-testid": "button-add-first-contact",
                    children: [e.jsx(F, { className: "h-4 w-4 mr-2" }), "Add Your First Contact"],
                  }),
                ],
              }),
            }),
        ],
      }),
      e.jsx(Q, {
        open: V,
        onOpenChange: x,
        children: e.jsxs(W, {
          children: [
            e.jsxs(X, {
              children: [
                e.jsx(Z, { children: r ? "Edit Contact" : "Add Contact" }),
                e.jsx(_, { children: r ? "Update contact information" : "Add someone from your support network" }),
              ],
            }),
            e.jsxs("div", {
              className: "space-y-4",
              children: [
                e.jsxs("div", {
                  className: "space-y-2",
                  children: [
                    e.jsx(l, { htmlFor: "name", children: "Name *" }),
                    e.jsx(C, {
                      id: "name",
                      value: t.name,
                      onChange: (s) => a({ ...t, name: s.target.value }),
                      placeholder: "Enter name",
                      "data-testid": "input-contact-name",
                    }),
                  ],
                }),
                e.jsxs("div", {
                  className: "space-y-2",
                  children: [
                    e.jsx(l, { htmlFor: "relationship", children: "Relationship" }),
                    e.jsxs(te, {
                      value: t.relationshipType,
                      onValueChange: (s) => a({ ...t, relationshipType: s }),
                      children: [
                        e.jsx(ae, {
                          id: "relationship",
                          "data-testid": "select-relationship-type",
                          children: e.jsx(ne, {}),
                        }),
                        e.jsxs(ie, {
                          children: [
                            e.jsx(d, { value: "sponsor", children: "Sponsor" }),
                            e.jsx(d, { value: "sponsee", children: "Sponsee" }),
                            e.jsx(d, { value: "friend", children: "Friend" }),
                            e.jsx(d, { value: "home-group", children: "Home Group" }),
                            e.jsx(d, { value: "other", children: "Other" }),
                          ],
                        }),
                      ],
                    }),
                  ],
                }),
                e.jsxs("div", {
                  className: "space-y-2",
                  children: [
                    e.jsx(l, { htmlFor: "phone", children: "Phone Number" }),
                    e.jsx(C, {
                      id: "phone",
                      type: "tel",
                      value: t.phone,
                      onChange: (s) => a({ ...t, phone: s.target.value }),
                      placeholder: "+1 (555) 123-4567",
                      "data-testid": "input-contact-phone",
                    }),
                  ],
                }),
                e.jsxs("div", {
                  className: "space-y-2",
                  children: [
                    e.jsx(l, { htmlFor: "email", children: "Email" }),
                    e.jsx(C, {
                      id: "email",
                      type: "email",
                      value: t.email,
                      onChange: (s) => a({ ...t, email: s.target.value }),
                      placeholder: "email@example.com",
                      "data-testid": "input-contact-email",
                    }),
                  ],
                }),
                e.jsxs("div", {
                  className: "space-y-2",
                  children: [
                    e.jsx(l, { htmlFor: "notes", children: "Notes" }),
                    e.jsx(se, {
                      id: "notes",
                      value: t.notes,
                      onChange: (s) => a({ ...t, notes: s.target.value }),
                      placeholder: "Additional information...",
                      rows: 3,
                      "data-testid": "textarea-contact-notes",
                    }),
                  ],
                }),
                e.jsxs("div", {
                  className: "flex items-center justify-between p-3 bg-muted rounded-md",
                  children: [
                    e.jsx(l, {
                      htmlFor: "emergency",
                      className: "cursor-pointer",
                      children: "Mark as Emergency Contact",
                    }),
                    e.jsx(pe, {
                      id: "emergency",
                      checked: t.isEmergencyContact,
                      onCheckedChange: (s) => a({ ...t, isEmergencyContact: s }),
                      "data-testid": "switch-emergency-contact",
                    }),
                  ],
                }),
              ],
            }),
            e.jsxs(ee, {
              children: [
                e.jsx(n, {
                  variant: "outline",
                  onClick: w,
                  "data-testid": "button-cancel-contact",
                  children: "Cancel",
                }),
                e.jsxs(n, {
                  onClick: G,
                  "data-testid": "button-save-contact",
                  children: [r ? "Update" : "Add", " Contact"],
                }),
              ],
            }),
          ],
        }),
      }),
      e.jsx(le, {
        open: q,
        onOpenChange: p,
        children: e.jsxs(re, {
          children: [
            e.jsxs(oe, {
              children: [
                e.jsx(de, { children: "Delete Contact?" }),
                e.jsx(ce, {
                  children: "This will permanently remove this contact from your list. This action cannot be undone.",
                }),
              ],
            }),
            e.jsxs(me, {
              children: [
                e.jsx(he, { "data-testid": "button-cancel-delete", children: "Cancel" }),
                e.jsx(xe, { onClick: K, "data-testid": "button-confirm-delete", children: "Delete" }),
              ],
            }),
          ],
        }),
      }),
    ],
  });
}
export { Me as default };
