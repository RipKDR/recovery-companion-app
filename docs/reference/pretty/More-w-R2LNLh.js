import { j as e } from "./vendor-ui-BH4o8ZjN.js";
import { L as r } from "./vendor-react-DDFP909V.js";
import { c as s, F as n, U as i, T as a, e as c, v as d, C as p, b as l } from "./index-BvL1uxkl.js";
import { P as m } from "./phone-BtgSq2MZ.js";
import { B as h } from "./bot-Bgq4UoIX.js";
import "./vendor-utils-BCmzG2VI.js";
import "./vendor-animations-Bl0yB18n.js";
/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */ const x = s("Library", [
  ["path", { d: "m16 6 4 14", key: "ji33uf" }],
  ["path", { d: "M12 6v14", key: "1n7gus" }],
  ["path", { d: "M8 8v12", key: "1gg7y9" }],
  ["path", { d: "M4 4v16", key: "6qkkli" }],
]);
/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */ const u = s("UserCheck", [
    ["path", { d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2", key: "1yyitq" }],
    ["circle", { cx: "9", cy: "7", r: "4", key: "nufk8" }],
    ["polyline", { points: "16 11 18 13 22 9", key: "1pwet4" }],
  ]),
  y = [
    {
      title: "Worksheets",
      description: "Recovery worksheets and exercises",
      icon: n,
      path: "/worksheets",
      testId: "more-worksheets",
    },
    {
      title: "Meetings",
      description: "Track your meeting attendance",
      icon: i,
      path: "/meetings",
      testId: "more-meetings",
    },
    {
      title: "Resources",
      description: "Helpful recovery resources",
      icon: x,
      path: "/resources",
      testId: "more-resources",
    },
    {
      title: "Contacts",
      description: "Sponsor and fellowship contacts",
      icon: m,
      path: "/contacts",
      testId: "more-contacts",
    },
    {
      title: "Sponsor Connection",
      description: "Connect and share with your sponsor",
      icon: u,
      path: "/sponsor-connection",
      testId: "more-sponsor-connection",
    },
    {
      title: "AI Sponsor",
      description: "24/7 supportive chat for guidance and validation",
      icon: h,
      path: "/ai-sponsor",
      testId: "more-ai-sponsor",
    },
    {
      title: "Achievements",
      description: "View your progress and milestones",
      icon: a,
      path: "/achievements",
      testId: "more-achievements",
    },
    {
      title: "Analytics",
      description: "Track your recovery journey",
      icon: c,
      path: "/analytics",
      testId: "more-analytics",
    },
    { title: "Settings", description: "App preferences and data", icon: d, path: "/settings", testId: "more-settings" },
  ];
function N() {
  return e.jsxs("div", {
    className: "max-w-4xl mx-auto px-6 pb-8 sm:pb-12 pt-8",
    children: [
      e.jsxs("header", {
        className: "mb-8",
        children: [
          e.jsx("h1", { className: "text-3xl font-semibold text-foreground mb-2", children: "More" }),
          e.jsx("p", { className: "text-base text-muted-foreground", children: "Additional tools and resources" }),
        ],
      }),
      e.jsx("div", {
        className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
        children: y.map((t) => {
          const o = t.icon;
          return e.jsx(
            r,
            {
              href: t.path,
              children: e.jsx(p, {
                className: "cursor-pointer hover-elevate transition-smooth card-hover button-press h-full",
                "data-testid": t.testId,
                children: e.jsx(l, {
                  className: "p-6",
                  children: e.jsxs("div", {
                    className: "flex items-start gap-4",
                    children: [
                      e.jsx("div", {
                        className: "p-3 rounded-lg bg-primary/10 text-primary shrink-0",
                        children: e.jsx(o, { className: "h-6 w-6" }),
                      }),
                      e.jsxs("div", {
                        className: "flex-1 min-w-0",
                        children: [
                          e.jsx("h3", { className: "font-semibold text-base text-foreground mb-1", children: t.title }),
                          e.jsx("p", {
                            className: "text-sm text-muted-foreground leading-relaxed",
                            children: t.description,
                          }),
                        ],
                      }),
                    ],
                  }),
                }),
              }),
            },
            t.path,
          );
        }),
      }),
    ],
  });
}
export { N as default };
