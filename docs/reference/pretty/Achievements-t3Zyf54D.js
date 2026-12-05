import { j as e } from "./vendor-ui-BH4o8ZjN.js";
import { r as l } from "./vendor-react-DDFP909V.js";
import { c as G, C as n, a as N, l as o, m, b as c, p as x, u as j, T as O, f as b, r as H } from "./index-BvL1uxkl.js";
import { S as D } from "./separator-B1vVGEja.js";
import { B as $ } from "./badge-Bqerwj3l.js";
import { P as J } from "./progress-DctNXYlJ.js";
import { g as E, d as W, l as Y, e as q, f as K, M as Q } from "./achievements-CF9Pv-Yy.js";
import { L as V } from "./lock-t-Q_W7CS.js";
import { F as X } from "./filter-BFG1uPnU.js";
import "./vendor-utils-BCmzG2VI.js";
import "./vendor-animations-Bl0yB18n.js";
import "./sparkles-CuCd_Sy0.js";
import "./share-2-DQSWtP_s.js";
import "./circle-check-big-BqFfBN84.js";
/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */ const Z = G("Gift", [
  ["rect", { x: "3", y: "8", width: "18", height: "4", rx: "1", key: "bkv52" }],
  ["path", { d: "M12 8v13", key: "1c76mn" }],
  ["path", { d: "M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7", key: "6wjy6b" }],
  ["path", { d: "M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5", key: "1ihvrl" }],
]);
function _({ achievement: r, unlocked: u, progress: i = 0, onClick: p }) {
  const d = !!u,
    g = Math.min((i / r.criteria.target) * 100, 100);
  return e.jsxs(n, {
    className: N(
      "relative overflow-hidden transition-all duration-200",
      p && "cursor-pointer hover:scale-105",
      d ? "border-2" : "opacity-60",
      d && W(r.rarity),
    ),
    onClick: p,
    children: [
      e.jsx(o, {
        className: "pb-3",
        children: e.jsx("div", {
          className: "flex items-start justify-between gap-3",
          children: e.jsxs("div", {
            className: "flex-1",
            children: [
              d
                ? e.jsx("div", { className: "text-5xl mb-2", children: r.icon })
                : e.jsxs("div", {
                    className: "relative text-5xl mb-2 filter grayscale opacity-30",
                    children: [
                      e.jsx("div", {
                        className: "absolute inset-0 flex items-center justify-center",
                        children: e.jsx(V, { className: "h-8 w-8 text-muted-foreground" }),
                      }),
                      r.icon,
                    ],
                  }),
              e.jsx(m, { className: N("text-lg", E(r.rarity)), children: r.title }),
              e.jsx("span", {
                className: N("text-xs font-medium uppercase tracking-wide", E(r.rarity)),
                children: r.rarity,
              }),
            ],
          }),
        }),
      }),
      e.jsxs(c, {
        children: [
          e.jsx(x, { className: "text-sm mb-3", children: r.description }),
          !d &&
            i > 0 &&
            e.jsxs("div", {
              className: "space-y-1",
              children: [
                e.jsxs("div", {
                  className: "flex justify-between text-xs text-muted-foreground",
                  children: [
                    e.jsx("span", { children: "Progress" }),
                    e.jsxs("span", { children: [i, " / ", r.criteria.target] }),
                  ],
                }),
                e.jsx(J, { value: g, className: "h-2" }),
              ],
            }),
          d &&
            u &&
            e.jsxs("div", {
              className: "text-xs text-muted-foreground",
              children: ["Unlocked ", new Date(u.unlockedAtISO).toLocaleDateString()],
            }),
        ],
      }),
      e.jsx("div", {
        className: N(
          "absolute bottom-0 left-0 right-0 h-1",
          r.rarity === "common" && "bg-muted",
          r.rarity === "uncommon" && "bg-secondary",
          r.rarity === "rare" && "bg-primary",
          r.rarity === "epic" && "bg-accent",
        ),
      }),
    ],
  });
}
const ee = [
  { id: "sobriety", label: "Sobriety" },
  { id: "step-work", label: "Step Work" },
  { id: "community", label: "Community" },
  { id: "self-care", label: "Self Care" },
  { id: "crisis", label: "Crisis" },
];
function he() {
  const [r, u] = l.useState([]),
    [i, p] = l.useState("all"),
    [d, g] = l.useState(null),
    [f, C] = l.useState(null),
    M = j((s) => s),
    v = j((s) => s.unlockedAchievements || {}),
    a = j((s) => s.recoveryPoints),
    I = j((s) => s.redeemReward),
    L = j((s) => s.exportRecoveryPointsSummary);
  (l.useEffect(() => {
    Y().then(u);
  }, []),
    l.useEffect(() => {
      if (!f) return;
      const s = setTimeout(() => C(null), 4e3);
      return () => clearTimeout(s);
    }, [f]));
  const k = i === "all" ? r : r.filter((s) => s.category === i),
    R = Object.keys(v).length,
    w = r.length,
    U = w > 0 ? (R / w) * 100 : 0,
    S = l.useMemo(() => Object.values(a.rewards || {}).sort((s, t) => s.cost - t.cost), [a.rewards]),
    A = l.useMemo(
      () =>
        Object.values(a.transactions || {})
          .sort((s, t) => new Date(t.timestamp).getTime() - new Date(s.timestamp).getTime())
          .slice(0, 8),
      [a.transactions],
    ),
    T = l.useMemo(
      () =>
        Object.values(a.redemptions || {}).sort(
          (s, t) => new Date(t.redeemedAtISO).getTime() - new Date(s.redeemedAtISO).getTime(),
        ),
      [a.redemptions],
    ),
    P = (s) => {
      if (!s) return "—";
      try {
        const t = new Date(s);
        return Number.isNaN(t.getTime())
          ? s
          : new Intl.DateTimeFormat(void 0, {
              year: "numeric",
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            }).format(t);
      } catch {
        return s;
      }
    },
    z = (s) => {
      I(s.id);
    },
    B = () => {
      const s = L(),
        t = new Blob([JSON.stringify(s, null, 2)], { type: "application/json" }),
        y = URL.createObjectURL(t),
        h = document.createElement("a");
      ((h.href = y),
        (h.download = `recovery-points-summary-${new Date().toISOString()}.json`),
        document.body.appendChild(h),
        h.click(),
        document.body.removeChild(h),
        URL.revokeObjectURL(y),
        C("An anonymized recovery points summary was exported."));
    },
    F = (s) => {
      v[s.id] && g({ id: s.id, type: "achievement", milestone: s.id, title: s.title, message: s.description });
    };
  return e.jsxs("div", {
    className: "max-w-6xl mx-auto px-6 pb-8 sm:pb-12 pt-8",
    children: [
      e.jsxs("div", {
        className: "mb-8",
        children: [
          e.jsxs("div", {
            className: "flex items-center gap-3 mb-4",
            children: [
              e.jsx(O, { className: "h-8 w-8 text-primary" }),
              e.jsx("h1", { className: "text-4xl font-bold", children: "Achievements" }),
            ],
          }),
          e.jsx("p", {
            className: "text-muted-foreground text-lg",
            children: "Track your progress and unlock achievements as you continue your recovery journey",
          }),
        ],
      }),
      e.jsxs(n, {
        className: "mb-8 border-primary/30",
        children: [
          e.jsxs(o, {
            children: [e.jsx(m, { children: "Your Progress" }), e.jsx(x, { children: "Achievements unlocked" })],
          }),
          e.jsxs(c, {
            children: [
              e.jsxs("div", {
                className: "flex items-baseline gap-2",
                children: [
                  e.jsx("span", { className: "text-5xl font-bold text-primary", children: R }),
                  e.jsxs("span", { className: "text-2xl text-muted-foreground", children: ["/ ", w] }),
                ],
              }),
              e.jsx("div", {
                className: "mt-4 h-2 bg-muted rounded-full overflow-hidden",
                children: e.jsx("div", {
                  className: "h-full bg-primary transition-all duration-500",
                  style: { width: `${U}%` },
                }),
              }),
            ],
          }),
        ],
      }),
      e.jsxs(n, {
        className: "mb-8",
        children: [
          e.jsxs(o, {
            className: "flex flex-col gap-2 md:flex-row md:items-center md:justify-between",
            children: [
              e.jsxs("div", {
                children: [
                  e.jsx(m, { children: "Recovery Points" }),
                  e.jsx(x, { children: "Track and redeem supportive rewards" }),
                ],
              }),
              e.jsxs(b, {
                variant: "outline",
                size: "sm",
                onClick: B,
                children: [e.jsx(H, { className: "mr-2 h-4 w-4" }), "Export summary"],
              }),
            ],
          }),
          e.jsxs(c, {
            children: [
              e.jsxs("div", {
                className: "grid grid-cols-1 gap-4 md:grid-cols-3",
                children: [
                  e.jsxs("div", {
                    className: "rounded-lg border p-4 shadow-sm",
                    children: [
                      e.jsx("p", { className: "text-sm text-muted-foreground", children: "Current balance" }),
                      e.jsxs("p", { className: "text-3xl font-semibold", children: [a.balance.current, " pts"] }),
                    ],
                  }),
                  e.jsxs("div", {
                    className: "rounded-lg border p-4 shadow-sm",
                    children: [
                      e.jsx("p", { className: "text-sm text-muted-foreground", children: "Lifetime earned" }),
                      e.jsxs("p", {
                        className: "text-2xl font-semibold",
                        children: [a.balance.lifetimeEarned, " pts"],
                      }),
                    ],
                  }),
                  e.jsxs("div", {
                    className: "rounded-lg border p-4 shadow-sm",
                    children: [
                      e.jsx("p", { className: "text-sm text-muted-foreground", children: "Lifetime redeemed" }),
                      e.jsxs("p", {
                        className: "text-2xl font-semibold",
                        children: [a.balance.lifetimeRedeemed, " pts"],
                      }),
                    ],
                  }),
                ],
              }),
              f &&
                e.jsx("div", {
                  className: "mt-4 rounded-md border border-primary/30 bg-primary/5 p-3 text-sm text-primary",
                  children: f,
                }),
            ],
          }),
        ],
      }),
      e.jsx(D, { className: "my-8" }),
      e.jsxs("div", {
        className: "mb-10",
        children: [
          e.jsxs("div", {
            className: "flex items-center gap-3 mb-4",
            children: [
              e.jsx(Z, { className: "h-5 w-5 text-muted-foreground" }),
              e.jsx("h2", { className: "text-xl font-semibold", children: "Redeem Support Rewards" }),
            ],
          }),
          e.jsxs("div", {
            className: "grid grid-cols-1 gap-4 md:grid-cols-2",
            children: [
              S.map((s) => {
                const t = a.balance.current >= s.cost;
                return e.jsxs(
                  n,
                  {
                    className: "border-muted",
                    children: [
                      e.jsxs(o, {
                        className: "space-y-2",
                        children: [
                          e.jsxs("div", {
                            className: "flex items-center justify-between gap-2",
                            children: [
                              e.jsx(m, { className: "text-lg", children: s.name }),
                              e.jsx($, {
                                variant: "secondary",
                                className: "capitalize",
                                children: s.category.replace("-", " "),
                              }),
                            ],
                          }),
                          e.jsx(x, { children: s.description }),
                        ],
                      }),
                      e.jsxs(c, {
                        className: "flex items-center justify-between gap-4",
                        children: [
                          e.jsxs("div", {
                            className: "text-sm text-muted-foreground",
                            children: [
                              "Cost: ",
                              e.jsxs("span", { className: "font-semibold text-primary", children: [s.cost, " pts"] }),
                            ],
                          }),
                          e.jsx(b, { variant: "default", disabled: !t, onClick: () => z(s), children: "Redeem" }),
                        ],
                      }),
                    ],
                  },
                  s.id,
                );
              }),
              S.length === 0 &&
                e.jsx(n, {
                  children: e.jsx(c, {
                    className: "py-6 text-center text-muted-foreground",
                    children: "No rewards configured yet. Check back soon!",
                  }),
                }),
            ],
          }),
        ],
      }),
      e.jsx(D, { className: "my-8" }),
      e.jsxs("div", {
        className: "grid grid-cols-1 gap-6 lg:grid-cols-2 mb-12",
        children: [
          e.jsxs(n, {
            children: [
              e.jsxs(o, {
                children: [
                  e.jsx(m, { children: "Recent Point Activity" }),
                  e.jsx(x, { children: "Latest awards and redemptions" }),
                ],
              }),
              e.jsx(c, {
                children: e.jsxs("div", {
                  className: "space-y-4",
                  children: [
                    A.length === 0 &&
                      e.jsx("p", {
                        className: "text-sm text-muted-foreground",
                        children: "No point activity yet. Earn points by completing achievements and daily practices.",
                      }),
                    A.map((s) =>
                      e.jsxs(
                        "div",
                        {
                          className: "flex items-start justify-between gap-4 rounded-lg border p-3",
                          children: [
                            e.jsxs("div", {
                              children: [
                                e.jsx("p", {
                                  className: "text-sm font-semibold",
                                  children: s.type === "award" ? "Points awarded" : "Points redeemed",
                                }),
                                e.jsx("p", { className: "text-xs text-muted-foreground", children: s.reason }),
                                e.jsx("p", {
                                  className: "text-xs text-muted-foreground mt-1",
                                  children: P(s.timestamp),
                                }),
                              ],
                            }),
                            e.jsxs("span", {
                              className: `text-sm font-semibold ${s.type === "award" ? "text-emerald-600" : "text-destructive"}`,
                              children: [s.type === "award" ? "+" : "-", s.amount],
                            }),
                          ],
                        },
                        s.id,
                      ),
                    ),
                  ],
                }),
              }),
            ],
          }),
          e.jsxs(n, {
            children: [
              e.jsxs(o, {
                children: [
                  e.jsx(m, { children: "Reward Redemptions" }),
                  e.jsx(x, { children: "Catalogued support unlocks" }),
                ],
              }),
              e.jsx(c, {
                children: e.jsxs("div", {
                  className: "space-y-4",
                  children: [
                    T.length === 0 &&
                      e.jsx("p", {
                        className: "text-sm text-muted-foreground",
                        children: "No rewards redeemed yet. Redeem a support to see it logged here.",
                      }),
                    T.map((s) => {
                      const t = a.rewards[s.rewardId];
                      return e.jsxs(
                        "div",
                        {
                          className: "rounded-lg border p-3",
                          children: [
                            e.jsx("p", {
                              className: "text-sm font-semibold",
                              children: (t == null ? void 0 : t.name) ?? s.rewardId,
                            }),
                            e.jsxs("p", {
                              className: "text-xs text-muted-foreground",
                              children: ["Redeemed on ", P(s.redeemedAtISO)],
                            }),
                            s.notes &&
                              e.jsxs("p", {
                                className: "mt-1 text-xs text-muted-foreground",
                                children: ["Notes: ", s.notes],
                              }),
                          ],
                        },
                        s.id,
                      );
                    }),
                  ],
                }),
              }),
            ],
          }),
        ],
      }),
      e.jsxs("div", {
        className: "mb-6",
        children: [
          e.jsxs("div", {
            className: "flex items-center gap-3 mb-4",
            children: [
              e.jsx(X, { className: "h-5 w-5 text-muted-foreground" }),
              e.jsx("h2", { className: "text-xl font-semibold", children: "Filter by Category" }),
            ],
          }),
          e.jsxs("div", {
            className: "flex flex-wrap gap-2",
            children: [
              e.jsx(b, {
                variant: i === "all" ? "default" : "outline",
                size: "sm",
                onClick: () => p("all"),
                children: "All Categories",
              }),
              ee.map((s) =>
                e.jsxs(
                  b,
                  {
                    variant: i === s.id ? "default" : "outline",
                    size: "sm",
                    onClick: () => p(s.id),
                    children: [e.jsx("span", { className: "mr-2", children: q(s.id) }), s.label],
                  },
                  s.id,
                ),
              ),
            ],
          }),
        ],
      }),
      e.jsx("div", {
        className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6",
        children: k.map((s) => {
          const t = v[s.id],
            y = K(s, M);
          return e.jsx(_, { achievement: s, unlocked: t, progress: y, onClick: () => F(s) }, s.id);
        }),
      }),
      k.length === 0 &&
        e.jsxs("div", {
          className: "text-center py-12 text-muted-foreground",
          children: [
            e.jsx(O, { className: "h-16 w-16 mx-auto mb-4 opacity-50" }),
            e.jsx("p", { className: "text-lg", children: "No achievements in this category yet" }),
          ],
        }),
      e.jsx(Q, {
        open: !!d,
        onOpenChange: (s) => {
          s || g(null);
        },
        milestone: d,
      }),
    ],
  });
}
export { he as default };
