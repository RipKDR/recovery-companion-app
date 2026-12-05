import { j as e } from "./vendor-ui-BH4o8ZjN.js";
import { c as N, C as a, l as i, m as r, b as n, p as w, U as o, F as l, q as c } from "./index-BvL1uxkl.js";
import { H as d } from "./heart-handshake-t8RQwn2T.js";
import { E as j } from "./external-link-Bkg8AG88.js";
import "./vendor-react-DDFP909V.js";
import "./vendor-utils-BCmzG2VI.js";
import "./vendor-animations-Bl0yB18n.js";
/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */ const g = N("Briefcase", [
  ["path", { d: "M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16", key: "jecpp" }],
  ["rect", { width: "20", height: "14", x: "2", y: "6", rx: "2", key: "i6l2r4" }],
]);
function C() {
  const m = [
      {
        title: "Find NA Meetings",
        description: "Searchable map of NA meetings across Australia",
        url: "https://www.na.org.au/multi/searchable-map/",
        icon: e.jsx(o, { className: "h-5 w-5" }),
        testId: "link-find-meetings",
      },
      {
        title: "Print Meeting Lists",
        description: "Download and print local meeting schedules",
        url: "https://www.na.org.au/multi/print-a-meetings-list/",
        icon: e.jsx(l, { className: "h-5 w-5" }),
        testId: "link-print-meetings",
      },
      {
        title: "NA Today Blog",
        description: "Recovery stories and insights from Australian members",
        url: "https://www.na.org.au/multi/category/na-today-blog/",
        icon: e.jsx(c, { className: "h-5 w-5" }),
        testId: "link-na-today",
      },
    ],
    p = [
      {
        title: "Information About NA",
        description: "Learn about Narcotics Anonymous and how it works",
        url: "http://www.na.org/admin/include/spaw2/uploads/pdf/PR/Information_about_NA.pdf",
        icon: e.jsx(c, { className: "h-5 w-5" }),
        testId: "link-info-brochure",
      },
      {
        title: "Australian NA Member Survey",
        description: "Insights from NA members across Australia",
        url: "https://www.na.org.au/multi/2013-na-members-survey/",
        icon: e.jsx(l, { className: "h-5 w-5" }),
        testId: "link-member-survey",
      },
    ],
    h = [
      {
        title: "Information for Professionals",
        description: "Resources for counselors, healthcare workers, and legal professionals",
        url: "https://www.na.org.au/multi/healthcare-professionals/",
        icon: e.jsx(g, { className: "h-5 w-5" }),
        testId: "link-professionals",
      },
      {
        title: "Request a Presentation",
        description: "Book an NA presentation for your staff or clients",
        url: "https://www.na.org.au/multi/contact-public-relations/",
        icon: e.jsx(d, { className: "h-5 w-5" }),
        testId: "link-presentation",
      },
      {
        title: "Online H&I Presentations",
        description: "Request virtual presentations for hospitals and institutions",
        url: "https://www.na.org.au/multi/online-hospitals-and-institutions-hi-presentations/",
        icon: e.jsx(o, { className: "h-5 w-5" }),
        testId: "link-online-hi",
      },
    ],
    t = (x, u, f) =>
      e.jsxs("section", {
        className: "space-y-4",
        children: [
          e.jsxs("div", {
            children: [
              e.jsx("h2", { className: "text-xl font-semibold mb-2", children: x }),
              e.jsx("p", { className: "text-sm text-muted-foreground", children: u }),
            ],
          }),
          e.jsx("div", {
            className: "grid gap-3",
            children: f.map((s) =>
              e.jsx(
                "a",
                {
                  href: s.url,
                  target: "_blank",
                  rel: "noopener noreferrer",
                  className: "block",
                  "data-testid": s.testId,
                  children: e.jsx(a, {
                    className: "hover-elevate active-elevate-2 cursor-pointer",
                    children: e.jsxs(i, {
                      className: "flex flex-row items-start justify-between gap-3 space-y-0 pb-3",
                      children: [
                        e.jsxs("div", {
                          className: "flex items-start gap-3 flex-1",
                          children: [
                            e.jsx("div", { className: "text-primary mt-1", children: s.icon }),
                            e.jsxs("div", {
                              className: "flex-1",
                              children: [
                                e.jsx(r, { className: "text-base mb-1", children: s.title }),
                                e.jsx(w, { className: "text-sm", children: s.description }),
                              ],
                            }),
                          ],
                        }),
                        e.jsx(j, { className: "h-4 w-4 text-muted-foreground flex-shrink-0 mt-1" }),
                      ],
                    }),
                  }),
                },
                s.testId,
              ),
            ),
          }),
        ],
      });
  return e.jsxs("div", {
    className: "max-w-4xl mx-auto px-6 pb-8 sm:pb-12 pt-8",
    children: [
      e.jsxs("header", {
        className: "mb-8",
        children: [
          e.jsx("h1", {
            className: "text-3xl font-semibold text-foreground mb-2",
            "data-testid": "text-resources-title",
            children: "NA Resources",
          }),
          e.jsx("p", {
            className: "text-base text-muted-foreground",
            children: "Helpful links and information from Narcotics Anonymous Australia",
          }),
        ],
      }),
      e.jsxs(a, {
        className: "bg-primary/5 border-primary/20",
        children: [
          e.jsx(i, {
            children: e.jsxs(r, {
              className: "flex items-center gap-2",
              children: [e.jsx(d, { className: "h-5 w-5 text-primary" }), "Quick Contact"],
            }),
          }),
          e.jsxs(n, {
            className: "space-y-3",
            children: [
              e.jsxs("div", {
                className: "flex justify-between items-start gap-4",
                children: [
                  e.jsxs("div", {
                    className: "flex-1",
                    children: [
                      e.jsx("div", { className: "font-semibold", children: "NA Helpline" }),
                      e.jsx("div", { className: "text-sm text-muted-foreground", children: "24/7 recovery support" }),
                    ],
                  }),
                  e.jsx("a", {
                    href: "tel:1300652820",
                    className: "text-primary font-bold hover:underline text-lg whitespace-nowrap",
                    "data-testid": "link-helpline",
                    children: "1300 652 820",
                  }),
                ],
              }),
              e.jsxs("div", {
                className: "flex justify-between items-start gap-4",
                children: [
                  e.jsxs("div", {
                    className: "flex-1",
                    children: [
                      e.jsx("div", { className: "font-semibold", children: "Meeting Info Line" }),
                      e.jsx("div", {
                        className: "text-sm text-muted-foreground",
                        children: "Call or SMS for meetings near you",
                      }),
                    ],
                  }),
                  e.jsx("a", {
                    href: "tel:0488811247",
                    className: "text-primary font-bold hover:underline text-lg whitespace-nowrap",
                    "data-testid": "link-meeting-info",
                    children: "0488 811 247",
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      t("Fellowship Resources", "Find meetings, connect with the fellowship, and read recovery stories", m),
      t("NA Literature & Information", "Learn more about Narcotics Anonymous and read member experiences", p),
      t("Professional Resources", "Information for counselors, healthcare providers, and institutions", h),
      e.jsx(a, {
        className: "bg-muted/30",
        children: e.jsx(n, {
          className: "pt-6",
          children: e.jsxs("p", {
            className: "text-sm text-muted-foreground",
            children: [
              e.jsx("strong", { children: "Note:" }),
              " All external links open the official NA Australia website. This app is an independent tool for personal recovery support and is not affiliated with or endorsed by Narcotics Anonymous.",
            ],
          }),
        }),
      }),
    ],
  });
}
export { C as default };
