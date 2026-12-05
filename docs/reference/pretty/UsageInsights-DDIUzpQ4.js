var O = Object.defineProperty;
var C = (s, t, a) => (t in s ? O(s, t, { enumerable: !0, configurable: !0, writable: !0, value: a }) : (s[t] = a));
var f = (s, t, a) => C(s, typeof t != "symbol" ? t + "" : t, a);
import { j as e } from "./vendor-ui-BH4o8ZjN.js";
import { r as _ } from "./vendor-react-DDFP909V.js";
import { c as k, u as b, C as p, b as v, e as I, l as y, p as g, m as j, f as A, r as M } from "./index-BvL1uxkl.js";
import { B as U } from "./badge-Bqerwj3l.js";
import { S as T } from "./separator-B1vVGEja.js";
import { T as R } from "./trending-up-Cae2oXl4.js";
import { C as L } from "./calendar-D_566OT3.js";
import "./vendor-utils-BCmzG2VI.js";
import "./vendor-animations-Bl0yB18n.js";
/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */ const B = k("Activity", [
    [
      "path",
      {
        d: "M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2",
        key: "169zse",
      },
    ],
  ]),
  d = [];
for (let s = 0; s < 256; ++s) d.push((s + 256).toString(16).slice(1));
function P(s, t = 0) {
  return (
    d[s[t + 0]] +
    d[s[t + 1]] +
    d[s[t + 2]] +
    d[s[t + 3]] +
    "-" +
    d[s[t + 4]] +
    d[s[t + 5]] +
    "-" +
    d[s[t + 6]] +
    d[s[t + 7]] +
    "-" +
    d[s[t + 8]] +
    d[s[t + 9]] +
    "-" +
    d[s[t + 10]] +
    d[s[t + 11]] +
    d[s[t + 12]] +
    d[s[t + 13]] +
    d[s[t + 14]] +
    d[s[t + 15]]
  ).toLowerCase();
}
let N;
const J = new Uint8Array(16);
function V() {
  if (!N) {
    if (typeof crypto > "u" || !crypto.getRandomValues)
      throw new Error(
        "crypto.getRandomValues() not supported. See https://github.com/uuidjs/uuid#getrandomvalues-not-supported",
      );
    N = crypto.getRandomValues.bind(crypto);
  }
  return N(J);
}
const z = typeof crypto < "u" && crypto.randomUUID && crypto.randomUUID.bind(crypto),
  D = { randomUUID: z };
function $(s, t, a) {
  var r;
  s = s || {};
  const n = s.random ?? ((r = s.rng) == null ? void 0 : r.call(s)) ?? V();
  if (n.length < 16) throw new Error("Random bytes length must be >= 16");
  return ((n[6] = (n[6] & 15) | 64), (n[8] = (n[8] & 63) | 128), P(n));
}
function S(s, t, a) {
  return D.randomUUID && !s ? D.randomUUID() : $(s);
}
class G {
  constructor() {
    f(this, "sessionId");
    f(this, "sessionStartTime");
    ((this.sessionId = S()), (this.sessionStartTime = Date.now()));
  }
  trackEvent(t, a) {
    return {
      id: S(),
      type: t,
      timestamp: new Date().toISOString(),
      metadata: this.sanitizeMetadata(a),
      sessionId: this.sessionId,
    };
  }
  sanitizeMetadata(t) {
    if (!t) return;
    const a = {},
      n = [
        "category",
        "type",
        "duration",
        "count",
        "rarity",
        "theme",
        "stepNumber",
        "hasSponsor",
        "hasAudio",
        "hasVoice",
        "streakLength",
        "milestoneDays",
        "achievementCategory",
      ];
    for (const r of n) r in t && (a[r] = t[r]);
    return Object.keys(a).length > 0 ? a : void 0;
  }
  cleanupOldEvents(t, a) {
    const n = new Date();
    n.setDate(n.getDate() - a);
    const r = n.toISOString(),
      l = {};
    for (const [c, x] of Object.entries(t)) x.timestamp >= r && (l[c] = x);
    return l;
  }
  calculateMetrics(t) {
    var i, o, u;
    const a = t.analyticsEvents || {},
      n = {
        app_opened: 0,
        profile_created: 0,
        journal_entry_created: 0,
        journal_entry_voice_used: 0,
        journal_entry_audio_recorded: 0,
        daily_card_morning_completed: 0,
        daily_card_evening_completed: 0,
        step_answer_saved: 0,
        meeting_logged: 0,
        goal_created: 0,
        goal_completed: 0,
        crisis_mode_activated: 0,
        emergency_contact_called: 0,
        achievement_unlocked: 0,
        milestone_celebrated: 0,
        daily_challenge_completed: 0,
        streak_extended: 0,
        recovery_points_awarded: 0,
        recovery_reward_redeemed: 0,
        recovery_points_summary_exported: 0,
      };
    for (const m of Object.values(a)) m.type in n && n[m.type]++;
    const r = t.streaks,
      l = [r.journaling, r.dailyCards, r.meetings, r.stepWork].filter((m) => m.current > 0).length;
    let c = 0;
    if ((i = t.profile) != null && i.cleanDate) {
      const m = new Date(t.profile.cleanDate),
        E = Math.abs(new Date().getTime() - m.getTime());
      c = Math.floor(E / (1e3 * 60 * 60 * 24));
    }
    const x = [
        ...Object.values(t.journalEntries).map((m) => m.date),
        ...Object.values(t.dailyCards).map((m) => m.date),
        ...(((o = t.meetings) == null ? void 0 : o.map((m) => m.date)) || []),
      ],
      h = x.length > 0 ? x.sort().reverse()[0] : new Date().toISOString();
    return {
      totalEvents: Object.keys(a).length,
      eventsByType: n,
      activeStreaks: l,
      totalJournalEntries: Object.keys(t.journalEntries).length,
      totalMeetings: ((u = t.meetings) == null ? void 0 : u.length) || 0,
      totalGoals: Object.keys(t.goals || {}).length,
      sobrietyDays: c,
      lastActivityDate: h,
    };
  }
  getEventsByDateRange(t, a, n) {
    const r = a.toISOString(),
      l = n.toISOString();
    return Object.values(t).filter((c) => c.timestamp >= r && c.timestamp <= l);
  }
  getEventCountByType(t, a, n, r) {
    let l = Object.values(t).filter((c) => c.type === a);
    if (n && r) {
      const c = n.toISOString(),
        x = r.toISOString();
      l = l.filter((h) => h.timestamp >= c && h.timestamp <= x);
    }
    return l.length;
  }
  getDailyEventCounts(t, a) {
    const n = {},
      r = new Date();
    for (let l = 0; l < a; l++) {
      const c = new Date(r);
      c.setDate(c.getDate() - l);
      const x = c.toISOString().split("T")[0];
      n[x] = 0;
    }
    for (const l of Object.values(t)) {
      const c = l.timestamp.split("T")[0];
      c in n && n[c]++;
    }
    return n;
  }
  exportAnalyticsData(t) {
    return {
      metrics: this.calculateMetrics(t),
      events: Object.values(t.analyticsEvents || {}),
      settings: t.settings.analytics,
    };
  }
  getSessionDuration() {
    return Math.floor((Date.now() - this.sessionStartTime) / 1e3 / 60);
  }
}
let w = null;
function H() {
  return (w || (w = new G()), w);
}
function ne() {
  const s = b((i) => i.analyticsEvents || {}),
    t = b((i) => i.settings.analytics),
    a = b((i) => i),
    n = _.useMemo(() => H(), []),
    r = _.useMemo(() => n.calculateMetrics(a), [a, n]),
    l = _.useMemo(() => n.getDailyEventCounts(s, 30), [s, n]),
    c = () => {
      const i = n.exportAnalyticsData(a),
        o = new Blob([JSON.stringify(i, null, 2)], { type: "application/json" }),
        u = URL.createObjectURL(o),
        m = document.createElement("a");
      ((m.href = u),
        (m.download = `analytics-export-${new Date().toISOString().split("T")[0]}.json`),
        m.click(),
        URL.revokeObjectURL(u));
    };
  if (!t.enabled)
    return e.jsxs("div", {
      className: "max-w-4xl mx-auto px-6 pb-8 sm:pb-12 pt-8",
      children: [
        e.jsxs("div", {
          className: "mb-6",
          children: [
            e.jsx("h1", { className: "text-3xl font-bold", children: "Usage Insights" }),
            e.jsx("p", { className: "text-muted-foreground mt-2", children: "Privacy-first usage analytics" }),
          ],
        }),
        e.jsx(p, {
          children: e.jsx(v, {
            className: "pt-6",
            children: e.jsxs("div", {
              className: "text-center py-8",
              children: [
                e.jsx(I, { className: "h-12 w-12 mx-auto text-muted-foreground mb-4" }),
                e.jsx("h3", { className: "text-lg font-semibold mb-2", children: "Analytics Disabled" }),
                e.jsx("p", {
                  className: "text-muted-foreground mb-4",
                  children: "Enable analytics in Settings to see your usage insights.",
                }),
                e.jsx("p", {
                  className: "text-sm text-muted-foreground max-w-md mx-auto",
                  children:
                    "All analytics data is stored locally on your device and never sent to external servers. You have complete control over what is tracked.",
                }),
              ],
            }),
          }),
        }),
      ],
    });
  const x = {
      app_opened: "App Sessions",
      profile_created: "Profile Created",
      journal_entry_created: "Journal Entries",
      journal_entry_voice_used: "Voice Transcription",
      journal_entry_audio_recorded: "Audio Recordings",
      daily_card_morning_completed: "Morning Cards",
      daily_card_evening_completed: "Evening Cards",
      step_answer_saved: "Step Answers",
      meeting_logged: "Meetings",
      goal_created: "Goals Created",
      goal_completed: "Goals Completed",
      crisis_mode_activated: "Crisis Mode",
      emergency_contact_called: "Emergency Calls",
      achievement_unlocked: "Achievements",
      milestone_celebrated: "Milestones",
      daily_challenge_completed: "Challenges",
      streak_extended: "Streaks Extended",
      recovery_points_awarded: "Points Awarded",
      recovery_reward_redeemed: "Rewards Redeemed",
      recovery_points_summary_exported: "Reward Summary Exports",
    },
    h = Object.entries(r.eventsByType)
      .filter(([i, o]) => o > 0)
      .sort((i, o) => o[1] - i[1])
      .slice(0, 10);
  return e.jsxs("div", {
    className: "max-w-4xl mx-auto px-6 pb-8 sm:pb-12 pt-8",
    children: [
      e.jsxs("div", {
        className: "mb-6",
        children: [
          e.jsx("h1", { className: "text-3xl font-bold", children: "Usage Insights" }),
          e.jsx("p", {
            className: "text-muted-foreground mt-2",
            children: "Your recovery journey insights (stored locally)",
          }),
        ],
      }),
      e.jsx(p, {
        className: "mb-6 border-green-500/50 bg-green-500/5",
        children: e.jsx(v, {
          className: "pt-6",
          children: e.jsxs("div", {
            className: "flex items-start gap-3",
            children: [
              e.jsx(B, { className: "h-5 w-5 text-green-600 mt-0.5" }),
              e.jsxs("div", {
                className: "space-y-1",
                children: [
                  e.jsx("h3", {
                    className: "font-semibold text-green-900 dark:text-green-100",
                    children: "Privacy-First Analytics",
                  }),
                  e.jsx("p", {
                    className: "text-sm text-green-800 dark:text-green-200",
                    children:
                      "All data is stored locally on your device. Nothing is sent to external servers. You can export or delete this data at any time.",
                  }),
                ],
              }),
            ],
          }),
        }),
      }),
      e.jsxs("div", {
        className: "grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6",
        children: [
          e.jsx(p, {
            children: e.jsxs(y, {
              className: "pb-3",
              children: [
                e.jsx(g, { children: "Total Events" }),
                e.jsx(j, { className: "text-3xl", children: r.totalEvents }),
              ],
            }),
          }),
          e.jsx(p, {
            children: e.jsxs(y, {
              className: "pb-3",
              children: [
                e.jsx(g, { children: "Active Streaks" }),
                e.jsx(j, { className: "text-3xl", children: r.activeStreaks }),
              ],
            }),
          }),
          e.jsx(p, {
            children: e.jsxs(y, {
              className: "pb-3",
              children: [
                e.jsx(g, { children: "Sobriety Days" }),
                e.jsx(j, { className: "text-3xl", children: r.sobrietyDays }),
              ],
            }),
          }),
          e.jsx(p, {
            children: e.jsxs(y, {
              className: "pb-3",
              children: [
                e.jsx(g, { children: "Journal Entries" }),
                e.jsx(j, { className: "text-3xl", children: r.totalJournalEntries }),
              ],
            }),
          }),
        ],
      }),
      e.jsxs(p, {
        className: "mb-6",
        children: [
          e.jsx(y, {
            children: e.jsxs("div", {
              className: "flex items-center justify-between",
              children: [
                e.jsxs("div", {
                  children: [
                    e.jsx(j, { children: "Activity Breakdown" }),
                    e.jsx(g, { children: "Top activities in your recovery journey" }),
                  ],
                }),
                e.jsx(R, { className: "h-5 w-5 text-muted-foreground" }),
              ],
            }),
          }),
          e.jsx(v, {
            children:
              h.length === 0
                ? e.jsx("p", {
                    className: "text-muted-foreground text-center py-8",
                    children: "No activity recorded yet. Start using the app to see your insights!",
                  })
                : e.jsx("div", {
                    className: "space-y-4",
                    children: h.map(([i, o]) => {
                      const u = (o / r.totalEvents) * 100;
                      return e.jsxs(
                        "div",
                        {
                          className: "space-y-2",
                          children: [
                            e.jsxs("div", {
                              className: "flex items-center justify-between text-sm",
                              children: [
                                e.jsx("span", { className: "font-medium", children: x[i] }),
                                e.jsx(U, { variant: "secondary", children: o }),
                              ],
                            }),
                            e.jsx("div", {
                              className: "h-2 bg-secondary rounded-full overflow-hidden",
                              children: e.jsx("div", {
                                className: "h-full bg-primary transition-all",
                                style: { width: `${u}%` },
                              }),
                            }),
                          ],
                        },
                        i,
                      );
                    }),
                  }),
          }),
        ],
      }),
      e.jsxs(p, {
        className: "mb-6",
        children: [
          e.jsx(y, {
            children: e.jsxs("div", {
              className: "flex items-center justify-between",
              children: [
                e.jsxs("div", {
                  children: [
                    e.jsx(j, { children: "30-Day Activity" }),
                    e.jsx(g, { children: "Daily event counts for the past month" }),
                  ],
                }),
                e.jsx(L, { className: "h-5 w-5 text-muted-foreground" }),
              ],
            }),
          }),
          e.jsx(v, {
            children: e.jsx("div", {
              className: "grid grid-cols-7 gap-2",
              children: Object.entries(l)
                .sort((i, o) => i[0].localeCompare(o[0]))
                .slice(-28)
                .map(([i, o]) => {
                  const u = o === 0 ? 0.1 : Math.min(0.3 + (o / 20) * 0.7, 1);
                  return (
                    new Date(i).toLocaleDateString("en-US", { weekday: "short" }),
                    e.jsxs(
                      "div",
                      {
                        className: "text-center",
                        children: [
                          e.jsx("div", {
                            className: "h-10 rounded bg-primary mb-1",
                            style: { opacity: u },
                            title: `${i}: ${o} events`,
                          }),
                          e.jsx("p", { className: "text-xs text-muted-foreground", children: o }),
                        ],
                      },
                      i,
                    )
                  );
                }),
            }),
          }),
        ],
      }),
      e.jsxs(p, {
        children: [
          e.jsxs(y, {
            children: [
              e.jsx(j, { children: "Data Management" }),
              e.jsx(g, { children: "Export your analytics data for transparency" }),
            ],
          }),
          e.jsxs(v, {
            className: "space-y-4",
            children: [
              e.jsxs("div", {
                className: "flex items-center justify-between",
                children: [
                  e.jsxs("div", {
                    className: "space-y-1",
                    children: [
                      e.jsx("p", { className: "font-medium", children: "Export Analytics Data" }),
                      e.jsx("p", {
                        className: "text-sm text-muted-foreground",
                        children: "Download all tracked events as JSON",
                      }),
                    ],
                  }),
                  e.jsxs(A, {
                    onClick: c,
                    variant: "outline",
                    children: [e.jsx(M, { className: "h-4 w-4 mr-2" }), "Export"],
                  }),
                ],
              }),
              e.jsx(T, {}),
              e.jsxs("div", {
                className: "space-y-2 text-sm text-muted-foreground",
                children: [
                  e.jsxs("p", {
                    children: [e.jsx("strong", { children: "Retention Period:" }), " ", t.retentionDays, " days"],
                  }),
                  e.jsxs("p", {
                    children: [
                      e.jsx("strong", { children: "Usage Data:" }),
                      " ",
                      t.collectUsageData ? "Enabled" : "Disabled",
                    ],
                  }),
                  e.jsxs("p", {
                    children: [
                      e.jsx("strong", { children: "Performance Data:" }),
                      " ",
                      t.collectPerformanceData ? "Enabled" : "Disabled",
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}
export { ne as default };
