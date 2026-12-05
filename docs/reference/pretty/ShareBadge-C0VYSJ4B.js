import { j as s } from "./vendor-ui-BH4o8ZjN.js";
import { c as g, t as M, u as n, f as b, a as h, n as S } from "./index-BvL1uxkl.js";
import { D, a as C, b as E, c as A, d as f, e as R } from "./dropdown-menu-CZtIg_Kx.js";
import { C as B } from "./check-wcA01S1z.js";
/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */ const F = g("EyeOff", [
  [
    "path",
    {
      d: "M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49",
      key: "ct8e1f",
    },
  ],
  ["path", { d: "M14.084 14.158a3 3 0 0 1-4.242-4.242", key: "151rxh" }],
  [
    "path",
    {
      d: "M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143",
      key: "13bj9a",
    },
  ],
  ["path", { d: "m2 2 20 20", key: "1ooewy" }],
]);
/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */ const O = g("Eye", [
  [
    "path",
    {
      d: "M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0",
      key: "1nclc0",
    },
  ],
  ["circle", { cx: "12", cy: "12", r: "3", key: "1v7zrd" }],
]);
function $({ itemType: o, itemId: i, className: j, size: m = "md", showLabel: w = !1 }) {
  const { toast: l } = M(),
    y = n((e) => e.getActiveRelationships),
    v = n((e) => e.shareItem),
    I = n((e) => e.revokeSharing),
    N = n((e) => e.getSharedItemsForItem),
    p = n((e) => e.isItemShared),
    c = y(),
    d = N(o, i).filter((e) => !e.revokedAtISO),
    r = d.length > 0,
    x = d
      .map((e) => {
        const t = c.find((a) => a.id === e.relationshipId);
        return (t == null ? void 0 : t.role) === "sponsor"
          ? t.sponseeName || "Sponsee"
          : (t == null ? void 0 : t.sponsorName) || "Sponsor";
      })
      .filter(Boolean),
    k = (e) => {
      if (p(o, i, e)) {
        const t = d.find((a) => a.relationshipId === e);
        t &&
          (I(t.id), S.impact("light"), l({ title: "Sharing stopped", description: "This item is no longer shared" }));
      } else
        (v(o, i, e),
          S.impact("light"),
          l({ title: "Item shared", description: "Your sponsor can now view this item" }));
    };
  if (c.length === 0) return null;
  const u = { sm: "h-3 w-3", md: "h-4 w-4", lg: "h-5 w-5" };
  return s.jsxs(D, {
    children: [
      s.jsx(C, {
        asChild: !0,
        children: s.jsxs(b, {
          variant: "ghost",
          size: "sm",
          className: h("h-auto p-1.5 rounded-full hover:bg-muted", r && "bg-primary/10", j),
          "aria-label": r ? `Shared with ${x.join(", ")}` : "Share with sponsor",
          children: [
            r
              ? s.jsx(O, { className: h(u[m], "text-primary") })
              : s.jsx(F, { className: h(u[m], "text-muted-foreground") }),
            w && s.jsx("span", { className: "ml-1.5 text-xs", children: r ? "Shared" : "Share" }),
          ],
        }),
      }),
      s.jsxs(E, {
        align: "end",
        className: "w-56",
        children: [
          s.jsx(A, { children: "Share with" }),
          s.jsx(f, {}),
          c.map((e) => {
            const t = p(o, i, e.id),
              a = e.role === "sponsor" ? e.sponseeName || "Sponsee" : e.sponsorName || "Sponsor";
            return s.jsx(
              R,
              {
                onClick: () => k(e.id),
                className: "cursor-pointer min-h-[44px]",
                children: s.jsxs("div", {
                  className: "flex items-center justify-between w-full",
                  children: [s.jsx("span", { children: a }), t && s.jsx(B, { className: "h-4 w-4 text-primary" })],
                }),
              },
              e.id,
            );
          }),
          r &&
            s.jsxs(s.Fragment, {
              children: [
                s.jsx(f, {}),
                s.jsxs("div", {
                  className: "px-2 py-1.5 text-xs text-muted-foreground",
                  children: ["Shared with: ", x.join(", ")],
                }),
              ],
            }),
        ],
      }),
    ],
  });
}
export { $ as S };
