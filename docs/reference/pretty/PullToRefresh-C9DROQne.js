import { c as k, a as P, R as D, n as R } from "./index-BvL1uxkl.js";
import { j as c } from "./vendor-ui-BH4o8ZjN.js";
import { r as t } from "./vendor-react-DDFP909V.js";
import { c as I, u as A, a as i, m as u } from "./vendor-animations-Bl0yB18n.js";
/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */ const q = k("Mic", [
    ["path", { d: "M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z", key: "131961" }],
    ["path", { d: "M19 10v2a7 7 0 0 1-14 0v-2", key: "1vc78b" }],
    ["line", { x1: "12", x2: "12", y1: "19", y2: "22", key: "x3vr5v" }],
  ]),
  C = () => (typeof window > "u" ? !1 : window.matchMedia("(prefers-reduced-motion: reduce)").matches),
  H = 80,
  U = 120;
function B({ onRefresh: f, children: T, threshold: a = H, disabled: d = !1, className: Y }) {
  const [V, _] = t.useState(""),
    [j, m] = t.useState(!1),
    [s, p] = t.useState(!1),
    [l, v] = t.useState(!0),
    h = t.useRef(0),
    y = t.useRef(null),
    r = I(0),
    o = A(r, { stiffness: 300, damping: 30, mass: 0.5 }),
    g = i(o, [0, a], [0, 1]),
    b = i(g, [0, 1], C() ? [0, 0] : [0, 180]),
    S = i(g, [0, 0.5, 1], [0, 0.5, 1]);
  return (
    t.useEffect(() => {
      const e = y.current;
      if (!e || d) return;
      const x = (n) => {
          if (s) return;
          (e.scrollTop || window.scrollY) === 0 ? (v(!0), (h.current = n.touches[0].clientY)) : v(!1);
        },
        L = (n) => {
          if (!l || s) return;
          const E = n.touches[0].clientY - h.current;
          if (E > 0 && e.scrollTop === 0) {
            (n.preventDefault(), m(!0));
            const M = Math.min(E * 0.5, U);
            (r.set(M), M >= a && !j && R.medium());
          }
        },
        w = async () => {
          if (!l || s) return;
          const n = o.get();
          if ((m(!1), n >= a)) {
            (p(!0), R.success(), r.set(a));
            try {
              await f();
            } finally {
              setTimeout(() => {
                (r.set(0), p(!1));
              }, 300);
            }
          } else r.set(0);
        };
      return (
        e.addEventListener("touchstart", x, { passive: !1 }),
        e.addEventListener("touchmove", L, { passive: !1 }),
        e.addEventListener("touchend", w),
        () => {
          (e.removeEventListener("touchstart", x),
            e.removeEventListener("touchmove", L),
            e.removeEventListener("touchend", w));
        }
      );
    }, [l, s, f, o, a, r, d]),
    c.jsxs("div", {
      ref: y,
      className: P("relative", Y),
      role: "region",
      "aria-label": "Pull to refresh",
      "aria-live": "polite",
      "aria-atomic": "true",
      children: [
        c.jsx(u.div, {
          className: "absolute top-0 left-0 right-0 flex items-center justify-center z-10",
          style: { y: i(o, (e) => e - 40), opacity: S },
          role: "status",
          "aria-live": "polite",
          "aria-label": s ? "Refreshing content" : "Pull down to refresh",
          children: c.jsx(u.div, {
            style: { rotate: b },
            className: "rounded-full bg-card border border-card-border p-2 shadow-lg",
            "aria-hidden": "true",
            children: c.jsx(D, { className: P("h-5 w-5 text-primary", s && "animate-spin"), "aria-hidden": "true" }),
          }),
        }),
        c.jsx(u.div, { style: { y: o }, children: T }),
      ],
    })
  );
}
export { q as M, B as P };
