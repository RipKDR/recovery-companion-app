import { j as e } from "./vendor-ui-BH4o8ZjN.js";
import { r as l } from "./vendor-react-DDFP909V.js";
import { u as A, C as d, b as n, l as i, m as c, p as f } from "./index-BvL1uxkl.js";
import { T as R, a as L, b as p } from "./tabs-F8CV-DYV.js";
import { S as k } from "./smile-BKaNDkyW.js";
import { C as O } from "./calendar-D_566OT3.js";
import { T as G } from "./trending-up-Cae2oXl4.js";
import { H as K } from "./heart-Y2rC4_gs.js";
import {
  R as y,
  L as H,
  C,
  X as T,
  Y as M,
  T as b,
  a as J,
  P as B,
  b as F,
  c as P,
  B as U,
  d as Y,
} from "./vendor-charts-PlZXy29_.js";
import "./vendor-utils-BCmzG2VI.js";
import "./vendor-animations-Bl0yB18n.js";
function te() {
  const N = A((s) => s.getJournalEntries),
    [x, E] = l.useState("30"),
    j = l.useMemo(() => N(), [N]),
    r = l.useMemo(() => {
      const s = new Date(),
        t = parseInt(x),
        a = new Date(s.getTime() - t * 24 * 60 * 60 * 1e3);
      return j.filter((m) => new Date(m.date) >= a);
    }, [j, x]),
    v = l.useMemo(
      () =>
        [...r]
          .filter((t) => t.mood !== void 0)
          .sort((t, a) => new Date(t.date).getTime() - new Date(a.date).getTime())
          .map((t) => ({
            date: new Date(t.date).toLocaleDateString("en-AU", { month: "short", day: "numeric" }),
            mood: t.mood,
          })),
      [r],
    ),
    g = l.useMemo(() => {
      const s = { "Great (8-10)": 0, "Good (6-7)": 0, "Okay (4-5)": 0, "Struggling (1-3)": 0 };
      return (
        r.forEach((t) => {
          t.mood !== void 0 &&
            (t.mood >= 8
              ? s["Great (8-10)"]++
              : t.mood >= 6
                ? s["Good (6-7)"]++
                : t.mood >= 4
                  ? s["Okay (4-5)"]++
                  : s["Struggling (1-3)"]++);
        }),
        Object.entries(s)
          .filter(([t, a]) => a > 0)
          .map(([t, a]) => ({ name: t, value: a }))
      );
    }, [r]),
    w = l.useMemo(() => {
      const s = new Map();
      return (
        r.forEach((t) => {
          const a = new Date(t.date),
            m = new Date(a);
          m.setDate(a.getDate() - a.getDay());
          const u = m.toLocaleDateString("en-AU", { month: "short", day: "numeric" });
          s.set(u, (s.get(u) || 0) + 1);
        }),
        Array.from(s.entries())
          .map(([t, a]) => ({ week: t, count: a }))
          .slice(-8)
      );
    }, [r]),
    h = l.useMemo(() => {
      const s = r.filter((o) => o.mood !== void 0),
        t = s.map((o) => o.mood),
        a = t.length > 0 ? (t.reduce((o, S) => o + S, 0) / t.length).toFixed(1) : "N/A",
        m = t.filter((o) => o >= 8).length,
        u = t.filter((o) => o <= 3).length;
      return { totalEntries: r.length, avgMood: a, highMoodDays: m, lowMoodDays: u, entriesWithMood: s.length };
    }, [r]),
    D = ["#22c55e", "#3b82f6", "#f59e0b", "#ef4444"];
  return j.length === 0
    ? e.jsxs("div", {
        className: "max-w-6xl mx-auto px-6 pb-8 sm:pb-12 pt-8",
        children: [
          e.jsxs("header", {
            className: "mb-8",
            children: [
              e.jsx("h1", { className: "text-3xl font-semibold text-foreground mb-2", children: "Mood Analytics" }),
              e.jsx("p", {
                className: "text-base text-muted-foreground",
                children: "Track your mood patterns and journal activity",
              }),
            ],
          }),
          e.jsx(d, {
            children: e.jsxs(n, {
              className: "flex flex-col items-center justify-center py-16 text-center",
              children: [
                e.jsx(k, { className: "h-12 w-12 text-muted-foreground mb-4" }),
                e.jsx("h2", { className: "text-xl font-semibold mb-2", children: "No Journal Entries Yet" }),
                e.jsx("p", {
                  className: "text-muted-foreground mb-6 max-w-md",
                  children: "Start journaling to track your mood and see insights about your recovery journey",
                }),
              ],
            }),
          }),
        ],
      })
    : e.jsxs("div", {
        className: "max-w-6xl mx-auto px-6 pb-8 sm:pb-12 pt-8",
        children: [
          e.jsxs("header", {
            className: "mb-8",
            children: [
              e.jsx("h1", { className: "text-3xl font-semibold text-foreground mb-2", children: "Mood Analytics" }),
              e.jsx("p", {
                className: "text-base text-muted-foreground",
                children: "Track your mood patterns and journal activity over time",
              }),
            ],
          }),
          e.jsx(R, {
            value: x,
            onValueChange: (s) => E(s),
            className: "mb-8",
            children: e.jsxs(L, {
              "data-testid": "tabs-time-range",
              children: [
                e.jsx(p, { value: "7", "data-testid": "tab-7-days", children: "7 Days" }),
                e.jsx(p, { value: "30", "data-testid": "tab-30-days", children: "30 Days" }),
                e.jsx(p, { value: "90", "data-testid": "tab-90-days", children: "90 Days" }),
              ],
            }),
          }),
          e.jsxs("div", {
            className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8",
            children: [
              e.jsxs(d, {
                "data-testid": "card-total-entries",
                children: [
                  e.jsxs(i, {
                    className: "flex flex-row items-center justify-between gap-1 space-y-0 pb-2",
                    children: [
                      e.jsx(c, { className: "text-sm font-medium", children: "Total Entries" }),
                      e.jsx(O, { className: "h-4 w-4 text-muted-foreground" }),
                    ],
                  }),
                  e.jsxs(n, {
                    children: [
                      e.jsx("div", {
                        className: "text-2xl font-bold",
                        "data-testid": "text-total-entries",
                        children: h.totalEntries,
                      }),
                      e.jsxs("p", { className: "text-xs text-muted-foreground", children: ["Last ", x, " days"] }),
                    ],
                  }),
                ],
              }),
              e.jsxs(d, {
                "data-testid": "card-avg-mood",
                children: [
                  e.jsxs(i, {
                    className: "flex flex-row items-center justify-between gap-1 space-y-0 pb-2",
                    children: [
                      e.jsx(c, { className: "text-sm font-medium", children: "Average Mood" }),
                      e.jsx(k, { className: "h-4 w-4 text-muted-foreground" }),
                    ],
                  }),
                  e.jsxs(n, {
                    children: [
                      e.jsx("div", {
                        className: "text-2xl font-bold",
                        "data-testid": "text-avg-mood",
                        children: h.avgMood,
                      }),
                      e.jsx("p", { className: "text-xs text-muted-foreground", children: "Out of 10" }),
                    ],
                  }),
                ],
              }),
              e.jsxs(d, {
                "data-testid": "card-high-mood-days",
                children: [
                  e.jsxs(i, {
                    className: "flex flex-row items-center justify-between gap-1 space-y-0 pb-2",
                    children: [
                      e.jsx(c, { className: "text-sm font-medium", children: "Great Days" }),
                      e.jsx(G, { className: "h-4 w-4 text-muted-foreground" }),
                    ],
                  }),
                  e.jsxs(n, {
                    children: [
                      e.jsx("div", {
                        className: "text-2xl font-bold text-green-600 dark:text-green-400",
                        "data-testid": "text-high-mood-days",
                        children: h.highMoodDays,
                      }),
                      e.jsx("p", { className: "text-xs text-muted-foreground", children: "Mood 8-10" }),
                    ],
                  }),
                ],
              }),
              e.jsxs(d, {
                "data-testid": "card-low-mood-days",
                children: [
                  e.jsxs(i, {
                    className: "flex flex-row items-center justify-between gap-1 space-y-0 pb-2",
                    children: [
                      e.jsx(c, { className: "text-sm font-medium", children: "Tough Days" }),
                      e.jsx(K, { className: "h-4 w-4 text-muted-foreground" }),
                    ],
                  }),
                  e.jsxs(n, {
                    children: [
                      e.jsx("div", {
                        className: "text-2xl font-bold text-orange-600 dark:text-orange-400",
                        "data-testid": "text-low-mood-days",
                        children: h.lowMoodDays,
                      }),
                      e.jsx("p", { className: "text-xs text-muted-foreground", children: "Mood 1-3" }),
                    ],
                  }),
                ],
              }),
            ],
          }),
          e.jsxs("div", {
            className: "grid grid-cols-1 lg:grid-cols-2 gap-6",
            children: [
              v.length > 0 &&
                e.jsxs(d, {
                  "data-testid": "card-mood-trend",
                  children: [
                    e.jsxs(i, {
                      children: [
                        e.jsx(c, { children: "Mood Over Time" }),
                        e.jsx(f, { children: "Track your mood changes" }),
                      ],
                    }),
                    e.jsx(n, {
                      children: e.jsx(y, {
                        width: "100%",
                        height: 300,
                        children: e.jsxs(H, {
                          data: v,
                          children: [
                            e.jsx(C, { strokeDasharray: "3 3", className: "stroke-muted" }),
                            e.jsx(T, {
                              dataKey: "date",
                              className: "text-xs",
                              tick: { fill: "hsl(var(--muted-foreground))" },
                            }),
                            e.jsx(M, {
                              domain: [0, 10],
                              className: "text-xs",
                              tick: { fill: "hsl(var(--muted-foreground))" },
                            }),
                            e.jsx(b, {
                              contentStyle: {
                                backgroundColor: "hsl(var(--card))",
                                border: "1px solid hsl(var(--border))",
                                borderRadius: "8px",
                              },
                            }),
                            e.jsx(J, {
                              type: "monotone",
                              dataKey: "mood",
                              stroke: "hsl(var(--primary))",
                              strokeWidth: 2,
                              dot: { fill: "hsl(var(--primary))" },
                            }),
                          ],
                        }),
                      }),
                    }),
                  ],
                }),
              g.length > 0 &&
                e.jsxs(d, {
                  "data-testid": "card-mood-distribution",
                  children: [
                    e.jsxs(i, {
                      children: [
                        e.jsx(c, { children: "Mood Distribution" }),
                        e.jsx(f, { children: "How often you feel each way" }),
                      ],
                    }),
                    e.jsx(n, {
                      children: e.jsx(y, {
                        width: "100%",
                        height: 300,
                        children: e.jsxs(B, {
                          children: [
                            e.jsx(F, {
                              data: g,
                              cx: "50%",
                              cy: "50%",
                              labelLine: !1,
                              label: ({ name: s, percent: t }) => `${s}: ${(t * 100).toFixed(0)}%`,
                              outerRadius: 80,
                              fill: "#8884d8",
                              dataKey: "value",
                              children: g.map((s, t) => e.jsx(P, { fill: D[t % D.length] }, `cell-${t}`)),
                            }),
                            e.jsx(b, {
                              contentStyle: {
                                backgroundColor: "hsl(var(--card))",
                                border: "1px solid hsl(var(--border))",
                                borderRadius: "8px",
                              },
                            }),
                          ],
                        }),
                      }),
                    }),
                  ],
                }),
              w.length > 0 &&
                e.jsxs(d, {
                  className: "lg:col-span-2",
                  "data-testid": "card-entry-frequency",
                  children: [
                    e.jsxs(i, {
                      children: [
                        e.jsx(c, { children: "Journal Activity" }),
                        e.jsx(f, { children: "Number of entries per week" }),
                      ],
                    }),
                    e.jsx(n, {
                      children: e.jsx(y, {
                        width: "100%",
                        height: 300,
                        children: e.jsxs(U, {
                          data: w,
                          children: [
                            e.jsx(C, { strokeDasharray: "3 3", className: "stroke-muted" }),
                            e.jsx(T, {
                              dataKey: "week",
                              className: "text-xs",
                              tick: { fill: "hsl(var(--muted-foreground))" },
                            }),
                            e.jsx(M, { className: "text-xs", tick: { fill: "hsl(var(--muted-foreground))" } }),
                            e.jsx(b, {
                              contentStyle: {
                                backgroundColor: "hsl(var(--card))",
                                border: "1px solid hsl(var(--border))",
                                borderRadius: "8px",
                              },
                            }),
                            e.jsx(Y, { dataKey: "count", fill: "hsl(var(--primary))", radius: [8, 8, 0, 0] }),
                          ],
                        }),
                      }),
                    }),
                  ],
                }),
            ],
          }),
          r.length === 0 &&
            e.jsx(d, {
              className: "mt-6",
              children: e.jsx(n, {
                className: "flex flex-col items-center justify-center py-12 text-center",
                children: e.jsxs("p", {
                  className: "text-muted-foreground",
                  children: ["No journal entries in the last ", x, " days. Try a longer time range."],
                }),
              }),
            }),
        ],
      });
}
export { te as default };
