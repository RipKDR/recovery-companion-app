import { j as e } from "./vendor-ui-BH4o8ZjN.js";
import { u as i } from "./vendor-react-DDFP909V.js";
import { u as d, C as s, l as r, m as t, p as a, q as x, F as h, f as m } from "./index-BvL1uxkl.js";
import { H as u } from "./heart-Y2rC4_gs.js";
import { P as p } from "./phone-BtgSq2MZ.js";
import "./vendor-utils-BCmzG2VI.js";
import "./vendor-animations-Bl0yB18n.js";
function k() {
  const [, n] = i(),
    l = d((c) => c.onboardingComplete),
    o = () => {
      n(l ? "/" : "/onboarding");
    };
  return e.jsx("div", {
    className: "min-h-screen flex flex-col items-center justify-center p-4 bg-background",
    children: e.jsxs("div", {
      className: "max-w-4xl w-full space-y-8",
      children: [
        e.jsxs("div", {
          className: "text-center space-y-4",
          children: [
            e.jsx("h1", {
              className: "text-4xl font-bold tracking-tight",
              children: "Welcome to Your Wellness Journey",
            }),
            e.jsx("p", {
              className: "text-lg text-muted-foreground",
              children: "Track your progress, journal your thoughts, and access support when you need it most.",
            }),
          ],
        }),
        e.jsxs("div", {
          className: "grid gap-6 md:grid-cols-2",
          children: [
            e.jsx(s, {
              children: e.jsxs(r, {
                children: [
                  e.jsxs(t, {
                    className: "flex items-center gap-2",
                    children: [e.jsx(u, { className: "h-5 w-5" }), "Step-by-Step Progress"],
                  }),
                  e.jsx(a, { children: "Follow guided steps to build healthy habits and track your journey" }),
                ],
              }),
            }),
            e.jsx(s, {
              children: e.jsxs(r, {
                children: [
                  e.jsxs(t, {
                    className: "flex items-center gap-2",
                    children: [e.jsx(x, { className: "h-5 w-5" }), "Personal Journal"],
                  }),
                  e.jsx(a, { children: "Record your thoughts, feelings, and daily reflections" }),
                ],
              }),
            }),
            e.jsx(s, {
              children: e.jsxs(r, {
                children: [
                  e.jsxs(t, {
                    className: "flex items-center gap-2",
                    children: [e.jsx(h, { className: "h-5 w-5" }), "Interactive Worksheets"],
                  }),
                  e.jsx(a, { children: "Work through exercises designed to support your wellbeing" }),
                ],
              }),
            }),
            e.jsx(s, {
              children: e.jsxs(r, {
                children: [
                  e.jsxs(t, {
                    className: "flex items-center gap-2",
                    children: [e.jsx(p, { className: "h-5 w-5" }), "Emergency Support"],
                  }),
                  e.jsx(a, { children: "Quick access to crisis resources and hotlines when you need them" }),
                ],
              }),
            }),
          ],
        }),
        e.jsxs("div", {
          className: "flex flex-col items-center space-y-4",
          children: [
            e.jsx(m, { size: "lg", onClick: o, "data-testid": "button-login", children: "Get Started" }),
            e.jsx("p", { className: "text-sm text-muted-foreground", children: "Start your wellness journey" }),
          ],
        }),
      ],
    }),
  });
}
export { k as default };
