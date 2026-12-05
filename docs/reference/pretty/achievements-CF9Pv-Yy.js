import { j as o } from "./vendor-ui-BH4o8ZjN.js";
import { c as h, D as p, g as y, h as k, i as x, j as b, k as w, f as u, q as j, T as v } from "./index-BvL1uxkl.js";
import { S as f } from "./sparkles-CuCd_Sy0.js";
import { S as C } from "./share-2-DQSWtP_s.js";
import { C as S } from "./circle-check-big-BqFfBN84.js";
/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */ const _ = h("Flame", [
    [
      "path",
      {
        d: "M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z",
        key: "96xj49",
      },
    ],
  ]),
  D = (e) => {
    switch (e) {
      case "sobriety":
        return S;
      case "streak":
        return _;
      case "achievement":
        return v;
      case "step":
        return j;
      default:
        return f;
    }
  };
function K({ open: e, onOpenChange: t, milestone: n, onShare: s }) {
  if (!n) return null;
  const r = D(n.type);
  return o.jsx(p, {
    open: e,
    onOpenChange: t,
    children: o.jsxs(y, {
      className: "sm:max-w-[500px]",
      "data-testid": "dialog-milestone",
      children: [
        o.jsxs(k, {
          className: "text-center space-y-4",
          children: [
            o.jsx("div", {
              className: "mx-auto w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center",
              "data-testid": "icon-milestone",
              children: o.jsx(r, { className: "h-10 w-10 text-primary" }),
            }),
            o.jsx(x, {
              className: "text-2xl font-semibold text-center",
              "data-testid": "text-milestone-title",
              children: n.title,
            }),
            o.jsx(b, {
              className: "text-base text-center px-4",
              "data-testid": "text-milestone-message",
              children: n.message,
            }),
          ],
        }),
        o.jsx("div", {
          className: "py-4 flex justify-center",
          children: o.jsxs("div", {
            className: "flex items-center gap-2 text-muted-foreground",
            children: [
              o.jsx(f, { className: "h-4 w-4" }),
              o.jsx("span", { className: "text-sm", children: "Keep going. One day at a time." }),
            ],
          }),
        }),
        o.jsxs(w, {
          className: "flex flex-col sm:flex-row gap-2",
          children: [
            s &&
              o.jsxs(u, {
                type: "button",
                variant: "outline",
                onClick: () => {
                  (s(), t(!1));
                },
                className: "w-full sm:w-auto",
                "data-testid": "button-share",
                children: [o.jsx(C, { className: "mr-2 h-4 w-4" }), "Share"],
              }),
            o.jsx(u, {
              type: "button",
              onClick: () => t(!1),
              className: "w-full sm:w-auto",
              "data-testid": "button-continue",
              children: "Continue",
            }),
          ],
        }),
      ],
    }),
  });
}
const g = [1, 7, 30, 60, 90, 180, 365],
  d = [3, 7, 14, 30, 90];
function m(e) {
  const t = new Date(e),
    s = Math.abs(new Date().getTime() - t.getTime());
  return Math.floor(s / (1e3 * 60 * 60 * 24));
}
function B(e, t) {
  const n = m(e);
  for (let s = g.length - 1; s >= 0; s--) {
    const r = g[s],
      a = `sobriety-${r}d`;
    if (n >= r && !t[a]) return { id: a, type: "sobriety", milestone: `${r}d`, title: M(r), message: N(r) };
  }
  return null;
}
function F(e, t, n) {
  for (let s = d.length - 1; s >= 0; s--) {
    const r = d[s],
      a = `streak-${t}-${r}d`;
    if (e >= r && !n[a]) return { id: a, type: "streak", milestone: `${r}d`, title: Y(t, r), message: T(t, r) };
  }
  return null;
}
function M(e) {
  return e === 1
    ? "One Day Clean!"
    : e === 7
      ? "One Week Clean!"
      : e === 30
        ? "One Month Clean!"
        : e === 60
          ? "Two Months Clean!"
          : e === 90
            ? "90 Days Clean!"
            : e === 180
              ? "Six Months Clean!"
              : e === 365
                ? "One Year Clean!"
                : `${e} Days Clean!`;
}
function N(e) {
  return e === 1
    ? "You did it! The first 24 hours are the hardest, and you made it through. That takes real courage."
    : e === 7
      ? "A full week of recovery! You're building momentum. Each day gets a little easier."
      : e === 30
        ? "Thirty days is a huge accomplishment! You're proving to yourself that recovery is possible. Keep going!"
        : e === 60
          ? "Two months clean! You're developing new habits and patterns. Your future self will thank you."
          : e === 90
            ? "Ninety days is a major milestone! You've built a foundation. Now it's time to keep building on it."
            : e === 180
              ? "Half a year clean! Look how far you've come. You're not just surviving—you're thriving."
              : e === 365
                ? "ONE YEAR CLEAN! 🎉 You've shown incredible strength and perseverance. This is just the beginning of your new life."
                : `${e} days of choosing recovery, one day at a time. You're doing amazing!`;
}
function Y(e, t) {
  const n = {
    journaling: "Journaling",
    dailyCards: "Daily Practice",
    meetings: "Meeting Attendance",
    stepWork: "Step Work",
  }[e];
  return t === 3
    ? `${t}-Day ${n} Streak!`
    : t === 7
      ? `Week-Long ${n} Streak!`
      : t === 14
        ? `Two-Week ${n} Streak!`
        : t === 30
          ? `Month-Long ${n} Streak!`
          : t === 90
            ? `90-Day ${n} Streak!`
            : `${t}-Day ${n} Streak!`;
}
function T(e, t) {
  const s = {
      journaling: [
        "You're building a powerful habit of self-reflection. Keep it up!",
        "Consistent journaling helps you understand yourself better. Great work!",
        "Your commitment to writing is paying off. Each entry is progress.",
      ],
      dailyCards: [
        "Your daily practice is building a strong foundation for recovery.",
        "Showing up every day makes all the difference. You're doing it!",
        "Consistency is the key to lasting change. Keep going!",
      ],
      meetings: [
        "Regular meeting attendance keeps you connected and supported.",
        "You're showing up for yourself and the fellowship. That's powerful!",
        "Connection is the opposite of addiction. You're doing the work!",
      ],
      stepWork: [
        "Your dedication to step work is transforming your life.",
        "Working the steps consistently is how real change happens.",
        "You're putting in the work and it shows. Keep going!",
      ],
    }[e],
    r = Math.min(Math.floor(t / 30), s.length - 1);
  return s[r];
}
let c = null;
async function A() {
  if (c) return c;
  try {
    const t = await (await fetch("/content/achievements.json")).json(),
      n = (t == null ? void 0 : t.achievements) || [];
    return ((c = n), n);
  } catch (e) {
    return (console.error("Failed to load achievements:", e), []);
  }
}
function E(e, t) {
  var s, r;
  const { criteria: n } = e;
  switch (n.type) {
    case "sobriety_days":
      return (s = t.profile) != null && s.cleanDate ? m(t.profile.cleanDate) : 0;
    case "step_completed": {
      const a = n.target;
      return Object.values(t.stepAnswers).filter((l) => l.stepNumber === a && l.answer.trim()).length > 0 ? a : a - 1;
    }
    case "journal_count":
      return Object.keys(t.journalEntries).length;
    case "journal_streak":
      return t.streaks.journaling.current;
    case "daily_card_count":
      return Object.keys(t.dailyCards).length;
    case "daily_card_streak":
      return t.streaks.dailyCards.current;
    case "gratitude_count": {
      let a = 0;
      return (
        Object.values(t.dailyCards).forEach((i) => {
          i.gratitudeItems && (a += i.gratitudeItems.length);
        }),
        a
      );
    }
    case "meeting_count":
      return ((r = t.meetings) == null ? void 0 : r.length) || 0;
    case "has_sponsor":
      return Object.values(t.fellowshipContacts).some((i) => i.relationshipType === "sponsor") ? 1 : 0;
    case "contact_count":
      return Object.keys(t.fellowshipContacts).length;
    case "crisis_mode_used":
      return 0;
    case "emergency_contact_used":
      return 0;
    case "morning_card_count": {
      let a = 0;
      return (
        Object.values(t.dailyCards).forEach((i) => {
          i.morningCompleted && a++;
        }),
        a
      );
    }
    case "evening_card_count": {
      let a = 0;
      return (
        Object.values(t.dailyCards).forEach((i) => {
          i.eveningCompleted && a++;
        }),
        a
      );
    }
    case "meditation_count":
      return 0;
    case "any_streak":
      return Math.max(
        t.streaks.journaling.longest,
        t.streaks.dailyCards.longest,
        t.streaks.meetings.longest,
        t.streaks.stepWork.longest,
      );
    default:
      return 0;
  }
}
function O(e, t) {
  return E(e, t) >= e.criteria.target;
}
async function z(e) {
  const t = await A(),
    n = e.unlockedAchievements || {},
    s = [];
  for (const r of t) n[r.id] || (O(r, e) && s.push(r));
  return s;
}
function H(e) {
  switch (e) {
    case "common":
      return "text-gray-600 dark:text-gray-400";
    case "uncommon":
      return "text-green-600 dark:text-green-400";
    case "rare":
      return "text-blue-600 dark:text-blue-400";
    case "epic":
      return "text-purple-600 dark:text-purple-400";
    default:
      return "text-gray-600";
  }
}
function P(e) {
  switch (e) {
    case "common":
      return "bg-gray-100 dark:bg-gray-800";
    case "uncommon":
      return "bg-green-100 dark:bg-green-900";
    case "rare":
      return "bg-blue-100 dark:bg-blue-900";
    case "epic":
      return "bg-purple-100 dark:bg-purple-900";
    default:
      return "bg-gray-100";
  }
}
function U(e) {
  switch (e) {
    case "sobriety":
      return "🌟";
    case "step-work":
      return "📖";
    case "community":
      return "👥";
    case "self-care":
      return "💝";
    case "crisis":
      return "💪";
    default:
      return "✨";
  }
}
export { _ as F, K as M, F as a, z as b, B as c, P as d, U as e, E as f, H as g, A as l };
