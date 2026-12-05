import { j as e } from "./vendor-ui-BH4o8ZjN.js";
import { r as w } from "./vendor-react-DDFP909V.js";
import {
  c as we,
  t as G,
  u as y,
  D as Se,
  g as Ae,
  h as Me,
  i as De,
  f as D,
  j as Te,
  M as Y,
  C as $,
  l as O,
  m as L,
  s as ae,
  b as P,
  d as de,
  S as me,
  R as _e,
  p as W,
  U as Ue,
  k as Be,
} from "./index-BvL1uxkl.js";
import { I as K } from "./input-BzWLhMD6.js";
import { T as We } from "./textarea-B2mGJUgk.js";
import { L as _ } from "./label-Cvz-UdO1.js";
import { S as ne, a as re, b as ie, c as oe, d as C } from "./select-BlWMxMqR.js";
import { B as R } from "./badge-Bqerwj3l.js";
import { T as Ke, a as He, b as Z, c as X } from "./tabs-F8CV-DYV.js";
import { A as ue, b as he } from "./alert-Bm-IntSK.js";
import { c as Ye, f as be, N as Ce, r as fe, g as pe } from "./location-97XHbAPH.js";
import { S as ee } from "./separator-B1vVGEja.js";
import { S as V } from "./star-CIMPuT0H.js";
import { C as z } from "./clock-BDNevLqY.js";
import { E as xe } from "./external-link-Bkg8AG88.js";
import { P as Ve } from "./phone-BtgSq2MZ.js";
import { C as Ee } from "./calendar-D_566OT3.js";
import { L as ze } from "./loader-circle-D77LyyXZ.js";
import { F as Ge } from "./filter-BFG1uPnU.js";
import { S as qe } from "./switch-C-NudicW.js";
import { B as Qe } from "./bell-CxoK1Qg6.js";
import { P as Je } from "./plus-BmQU7de2.js";
import { M as Ze } from "./message-circle-C1o48Ra_.js";
import { f as ge } from "./vendor-utils-BCmzG2VI.js";
import { T as Xe } from "./trash-2-Dd9LmORD.js";
import "./vendor-animations-Bl0yB18n.js";
import "./chevron-down-D7YHioDF.js";
import "./check-wcA01S1z.js";
/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */ const et = we("Link", [
  ["path", { d: "M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71", key: "1cjeqo" }],
  ["path", { d: "M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71", key: "19qd67" }],
]);
/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */ const tt = we("WifiOff", [
  ["path", { d: "M12 20h.01", key: "zekei9" }],
  ["path", { d: "M8.5 16.429a5 5 0 0 1 7 0", key: "1bycff" }],
  ["path", { d: "M5 12.859a10 10 0 0 1 5.17-2.69", key: "1dl1wf" }],
  ["path", { d: "M19 12.859a10 10 0 0 0-2.007-1.523", key: "4k23kn" }],
  ["path", { d: "M2 8.82a15 15 0 0 1 4.177-2.643", key: "1grhjp" }],
  ["path", { d: "M22 8.82a15 15 0 0 0-11.288-3.764", key: "z3jwby" }],
  ["path", { d: "m2 2 20 20", key: "1ooewy" }],
]);
function st(t, n = 500) {
  const [d, i] = w.useState(t);
  return (
    w.useEffect(() => {
      const a = setTimeout(() => {
        i(t);
      }, n);
      return () => {
        clearTimeout(a);
      };
    }, [t, n]),
    d
  );
}
const at = 24 * 60 * 60 * 1e3,
  nt = 3,
  rt = 1e3;
async function it(t, n = nt, d = rt) {
  let i = null;
  for (let a = 0; a <= n; a++)
    try {
      return await t();
    } catch (l) {
      if (
        ((i = l instanceof Error ? l : new Error(String(l))),
        l instanceof Error &&
          (l.message.includes("authentication") ||
            l.message.includes("401") ||
            l.message.includes("403") ||
            l.message.includes("404")))
      )
        throw l;
      if (a === n) throw i;
      const m = d * Math.pow(2, a);
      await new Promise((p) => setTimeout(p, m));
    }
  throw i || new Error("Failed after retries");
}
function ot(t) {
  const n = t.split(",").map((d) => parseInt(d.trim(), 10));
  return n.includes(21)
    ? "step-study"
    : n.includes(19)
      ? "speaker"
      : n.includes(20)
        ? "discussion"
        : n.includes(18)
          ? "closed"
          : n.includes(17)
            ? "open"
            : "other";
}
function ct(t) {
  const n = parseInt(t, 10);
  return n === 7 ? 0 : n;
}
function lt(t, n) {
  const d = parseFloat(t.latitude),
    i = parseFloat(t.longitude),
    a = t.format_shared_id_list || "",
    l = a.split(",").map((h) => h.trim());
  let m = "in-person";
  l.includes("8") ? (m = "hybrid") : l.includes("7") && (m = "online");
  const p = {
    id: `bmlt_${t.id_bigint}`,
    name: t.meeting_name || "NA Meeting",
    dayOfWeek: ct(t.weekday_tinyint),
    time: t.start_time || "00:00",
    format: m,
    type: ot(a),
    program: "NA",
    source: "bmlt",
    sourceId: t.id_bigint,
    isFavorite: !1,
    reminderEnabled: !1,
    reminderMinutesBefore: 30,
    createdAtISO: new Date().toISOString(),
    updatedAtISO: new Date().toISOString(),
  };
  return (
    d &&
      i &&
      ((p.location = {
        name: t.location_text || "",
        address: t.location_street || "",
        city: t.location_municipality || "",
        state: t.location_province,
        zip: t.location_postal_code_1,
        country: t.location_nation || "US",
        lat: d,
        lng: i,
      }),
      n && (p.distanceKm = Ye(n, { lat: d, lng: i }))),
    (m === "online" || m === "hybrid") &&
      (p.onlineDetails = {
        platform: "other",
        link: t.virtual_meeting_link,
        phone: t.phone_meeting_number,
        accessCode: t.virtual_meeting_additional_info,
      }),
    t.comments && (p.notes = t.comments),
    p
  );
}
async function je(t, n, d = 25, i) {
  if (!t.apiRoot) throw new Error("BMLT API root not configured. Please set up your BMLT API root in Settings.");
  if (!n || typeof n.lat != "number" || typeof n.lng != "number" || isNaN(n.lat) || isNaN(n.lng))
    throw new Error("Invalid location coordinates");
  if (d <= 0 || d > 100) throw new Error("Search radius must be between 1 and 100 km");
  try {
    const a = new URL(`${t.apiRoot}/client_interface/json/`);
    (a.searchParams.set("switcher", "GetSearchResults"),
      a.searchParams.set("geo_width", d.toString()),
      a.searchParams.set("geo_lat", n.lat.toString()),
      a.searchParams.set("geo_lng", n.lng.toString()),
      i != null &&
        i.format &&
        i.format.length > 0 &&
        i.format.forEach((o) => {
          (o === "online" && a.searchParams.append("formats[]", "7"),
            o === "hybrid" && a.searchParams.append("formats[]", "8"),
            o === "in-person" && a.searchParams.append("formats[]", "4"));
        }));
    const l = {};
    t.apiKey && ((l.Authorization = `Bearer ${t.apiKey}`), a.searchParams.set("key", t.apiKey));
    const m = await it(async () => {
      const o = new AbortController(),
        f = setTimeout(() => o.abort(), 1e4);
      try {
        const u = await fetch(a.toString(), { method: "GET", headers: l, signal: o.signal });
        return (clearTimeout(f), u);
      } catch (u) {
        throw (
          clearTimeout(f),
          u instanceof Error
            ? u.name === "AbortError"
              ? new Error("BMLT API request timed out. Please try again.")
              : new Error(`Network error: ${u.message}`)
            : new Error("Failed to connect to BMLT API")
        );
      }
    });
    if (!m.ok)
      throw m.status === 401 || m.status === 403
        ? new Error("BMLT API authentication failed. Please check your API key in Settings.")
        : m.status === 404
          ? new Error("BMLT API endpoint not found. Please verify your API root URL.")
          : new Error(`BMLT API error: ${m.status} ${m.statusText}`);
    let p;
    try {
      p = await m.json();
    } catch {
      throw new Error("Invalid JSON response from BMLT API");
    }
    if (!Array.isArray(p)) throw new Error("Invalid BMLT API response format");
    let c = p.map((o) => lt(o, n));
    if (i) {
      if (i.program === "AA") return [];
      if (
        (i.dayOfWeek && i.dayOfWeek.length > 0 && (c = c.filter((o) => i.dayOfWeek.includes(o.dayOfWeek))),
        i.timeRange &&
          (c = c.filter((o) => {
            const f = o.time,
              { start: u, end: A } = i.timeRange;
            return f >= u && f <= A;
          })),
        i.type && i.type.length > 0 && (c = c.filter((o) => i.type.includes(o.type))),
        i.maxDistanceKm && (c = c.filter((o) => !o.distanceKm || o.distanceKm <= i.maxDistanceKm)),
        i.startsSoon)
      ) {
        const o = new Date(),
          f = o.getDay(),
          u = `${String(o.getHours()).padStart(2, "0")}:${String(o.getMinutes()).padStart(2, "0")}`,
          A = new Date(o.getTime() + 60 * 60 * 1e3),
          x = `${String(A.getHours()).padStart(2, "0")}:${String(A.getMinutes()).padStart(2, "0")}`;
        c = c.filter((b) => (b.dayOfWeek !== f ? !1 : b.time >= u && b.time <= x));
      }
    }
    return (
      c.sort((o, f) =>
        o.distanceKm && f.distanceKm ? o.distanceKm - f.distanceKm : o.distanceKm ? -1 : f.distanceKm ? 1 : 0,
      ),
      c
    );
  } catch (a) {
    throw a instanceof Error
      ? a
      : (console.error("Error searching BMLT meetings:", a),
        new Error("An unexpected error occurred while searching for meetings"));
  }
}
function ye(t, n, d) {
  const i = new Date(),
    a = new Date(i.getTime() + at);
  return { meetings: t, cachedAtISO: i.toISOString(), expiresAtISO: a.toISOString(), location: n, radiusKm: d };
}
function ke(t) {
  if (!t) return !1;
  const n = new Date(),
    d = new Date(t.expiresAtISO);
  return n < d;
}
function te(t, n, d, i = 5) {
  return !t ||
    !ke(t) ||
    (t.location &&
      (Math.abs(Math.sqrt(Math.pow(t.location.lat - n.lat, 2) + Math.pow(t.location.lng - n.lng, 2)) * 111) > i ||
        Math.abs(t.radiusKm - d) > 10))
    ? null
    : t.meetings;
}
function dt(t) {
  {
    try {
      const n = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (
        n.includes("America/New_York") ||
        n.includes("America/Chicago") ||
        n.includes("America/Denver") ||
        n.includes("America/Los_Angeles")
      )
        return "US";
      if (n.includes("America/Toronto") || n.includes("America/Vancouver")) return "CA";
      if (n.includes("Europe/London")) return "UK";
      if (n.includes("Australia")) return "AU";
    } catch {}
    return "US";
  }
}
function Ne(t = "US") {
  const n = {
    US: "https://www.aa.org/find-aa/meetings",
    CA: "https://www.aa.org/find-aa/meetings",
    UK: "https://www.alcoholics-anonymous.org.uk/find-a-meeting",
    AU: "https://www.aa.org.au/find-a-meeting",
  };
  return n[t] || n.US;
}
function $e(t, n) {
  const d = n || dt(),
    i = t ? `meetingguide://meeting/${t}` : "meetingguide://",
    a = document.createElement("a");
  ((a.href = i), (a.style.display = "none"), document.body.appendChild(a));
  let l = !1;
  const m = setTimeout(() => {
    if (!l) {
      const p = Ne(d);
      window.open(p, "_blank");
    }
    document.body.removeChild(a);
  }, 2e3);
  try {
    (a.click(), (l = !0), clearTimeout(m), document.body.removeChild(a));
  } catch {
    (clearTimeout(m), document.body.removeChild(a));
    const h = Ne(d);
    window.open(h, "_blank");
  }
}
function H(t) {
  return t.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}
function se(t) {
  const n = t.getUTCFullYear(),
    d = String(t.getUTCMonth() + 1).padStart(2, "0"),
    i = String(t.getUTCDate()).padStart(2, "0"),
    a = String(t.getUTCHours()).padStart(2, "0"),
    l = String(t.getUTCMinutes()).padStart(2, "0"),
    m = String(t.getUTCSeconds()).padStart(2, "0");
  return `${n}${d}${i}T${a}${l}${m}Z`;
}
function mt(t) {
  const n = new Date(),
    d = n.getDay(),
    [i, a] = t.time.split(":").map(Number),
    l = new Date(n);
  return (
    l.setDate(n.getDate() + ((t.dayOfWeek - d + 7) % 7)),
    l.setHours(i, a, 0, 0),
    t.dayOfWeek === d && l <= n && l.setDate(l.getDate() + 7),
    l
  );
}
function ut(t) {
  var f;
  const n = mt(t),
    d = new Date(n.getTime() + 60 * 60 * 1e3),
    i = `meeting-${t.id}-${Date.now()}@recovery-companion.app`,
    a = H(t.name);
  let l = "";
  if (t.location) {
    const u = [];
    (t.location.name && u.push(t.location.name),
      t.location.address && u.push(t.location.address),
      t.location.city && u.push(t.location.city),
      t.location.state && u.push(t.location.state),
      (l = H(u.join(", "))));
  } else (f = t.onlineDetails) != null && f.link && (l = H(t.onlineDetails.link));
  const m = [];
  (m.push(`${t.program} Meeting`),
    m.push(`Format: ${t.format}`),
    m.push(`Type: ${t.type}`),
    t.onlineDetails &&
      (t.onlineDetails.link && m.push(`Online Link: ${t.onlineDetails.link}`),
      t.onlineDetails.phone && m.push(`Phone: ${t.onlineDetails.phone}`),
      t.onlineDetails.accessCode && m.push(`Access Code: ${t.onlineDetails.accessCode}`)),
    t.notes && m.push(`Notes: ${t.notes}`));
  const p = H(m.join("\\n")),
    c = `RRULE:FREQ=WEEKLY;BYDAY=${["SU", "MO", "TU", "WE", "TH", "FR", "SA"][t.dayOfWeek]}`;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Recovery Companion//Meeting Export//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${i}`,
    `DTSTAMP:${se(new Date())}`,
    `DTSTART:${se(n)}`,
    `DTEND:${se(d)}`,
    `SUMMARY:${a}`,
    l ? `LOCATION:${l}` : "",
    `DESCRIPTION:${p}`,
    c,
    "END:VEVENT",
    "END:VCALENDAR",
  ].filter((u) => u !== "").join(`\r
`);
}
function ht(t, n = "meetings.ics") {
  const d = new Blob([t], { type: "text/calendar;charset=utf-8" }),
    i = URL.createObjectURL(d),
    a = document.createElement("a");
  ((a.href = i),
    (a.download = n),
    document.body.appendChild(a),
    a.click(),
    document.body.removeChild(a),
    URL.revokeObjectURL(i));
}
const ft = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
function pt({ meeting: t, open: n, onOpenChange: d, onLogAttendance: i }) {
  const { toast: a } = G(),
    l = y((g) => g.isFavoriteMeeting(t.id)),
    m = y((g) => g.addFavoriteMeeting),
    p = y((g) => g.removeFavoriteMeeting),
    h = y((g) => g.setMeetingReminder),
    c = y((g) => g.profile),
    o = (g) => {
      const [N, v] = g.time.split(":"),
        T = parseInt(N, 10),
        s = T >= 12 ? "PM" : "AM";
      return `${T % 12 || 12}:${v} ${s}`;
    },
    f = () => {
      l
        ? (p(t.id), a({ title: "Removed from favorites", description: `${t.name} removed from favorites` }))
        : (m(t.id), a({ title: "Added to favorites", description: `${t.name} added to favorites` }));
    },
    u = () => {
      const g = ut(t),
        N = `${t.name.replace(/[^a-z0-9]/gi, "_")}.ics`;
      (ht(g, N), a({ title: "Calendar export", description: "Meeting added to calendar file" }));
    },
    A = () => {
      var g, N;
      if ((g = t.location) != null && g.lat && (N = t.location) != null && N.lng) {
        const v = `https://www.google.com/maps/dir/?api=1&destination=${t.location.lat},${t.location.lng}`;
        window.open(v, "_blank");
      } else
        a({
          title: "Directions unavailable",
          description: "Location coordinates not available for this meeting",
          variant: "destructive",
        });
    },
    x = () => {
      t.program === "AA"
        ? $e(t.sourceId, c == null ? void 0 : c.timezone)
        : a({ title: "AA Meeting Guide", description: "This feature is for AA meetings only" });
    },
    b = () => {
      const g = t.reminderEnabled ? t.reminderMinutesBefore : 30,
        N = g === 15 ? 30 : g === 30 ? 60 : 15;
      (h(t.id, !0, N), a({ title: "Reminder set", description: `You'll be notified ${N} minutes before the meeting` }));
    },
    I = () => {
      if (i) i(t);
      else {
        const g = y.getState(),
          N = new Date().toISOString().split("T")[0],
          v = {
            ...t,
            id: `meeting_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            date: N,
            createdAtISO: new Date().toISOString(),
            updatedAtISO: new Date().toISOString(),
          };
        (y.setState({ meetings: [...(g.meetings || []), v] }),
          a({ title: "Meeting logged", description: "Your attendance has been recorded" }));
      }
      d(!1);
    };
  return e.jsx(Se, {
    open: n,
    onOpenChange: d,
    children: e.jsxs(Ae, {
      className: "max-w-2xl max-h-[90vh] overflow-y-auto",
      children: [
        e.jsx(Me, {
          children: e.jsxs("div", {
            className: "flex items-start justify-between gap-4",
            children: [
              e.jsxs("div", {
                className: "flex-1",
                children: [
                  e.jsxs("div", {
                    className: "flex items-center gap-2 mb-2",
                    children: [
                      e.jsx(R, { variant: "outline", children: t.program }),
                      e.jsx(R, { variant: t.format === "online" ? "secondary" : "default", children: t.format }),
                      e.jsx(R, { variant: "outline", children: t.type }),
                    ],
                  }),
                  e.jsx(De, { className: "text-xl", children: t.name }),
                ],
              }),
              e.jsx(D, {
                variant: "ghost",
                size: "icon",
                onClick: f,
                children: e.jsx(V, { className: `h-5 w-5 ${l ? "fill-yellow-400 text-yellow-400" : ""}` }),
              }),
            ],
          }),
        }),
        e.jsxs(Te, {
          className: "space-y-4",
          children: [
            e.jsxs("div", {
              className: "flex items-center gap-2",
              children: [
                e.jsx(z, { className: "h-4 w-4 text-muted-foreground" }),
                e.jsxs("span", { children: [ft[t.dayOfWeek], " at ", o(t)] }),
              ],
            }),
            t.location &&
              e.jsx("div", {
                className: "space-y-2",
                children: e.jsxs("div", {
                  className: "flex items-start gap-2",
                  children: [
                    e.jsx(Y, { className: "h-4 w-4 text-muted-foreground mt-0.5" }),
                    e.jsxs("div", {
                      className: "flex-1",
                      children: [
                        e.jsx("div", { className: "font-medium", children: t.location.name }),
                        e.jsxs("div", {
                          className: "text-sm text-muted-foreground",
                          children: [
                            t.location.address,
                            e.jsx("br", {}),
                            t.location.city,
                            t.location.state && `, ${t.location.state}`,
                            t.location.zip && ` ${t.location.zip}`,
                            e.jsx("br", {}),
                            t.location.country,
                          ],
                        }),
                        t.distanceKm &&
                          e.jsxs("div", {
                            className: "text-xs text-muted-foreground mt-1",
                            children: [be(t.distanceKm), " away"],
                          }),
                      ],
                    }),
                  ],
                }),
              }),
            t.onlineDetails &&
              e.jsxs("div", {
                className: "space-y-2",
                children: [
                  e.jsx(ee, {}),
                  e.jsx("div", { className: "font-medium", children: "Online Meeting Details" }),
                  t.onlineDetails.link &&
                    e.jsxs("div", {
                      className: "flex items-center gap-2",
                      children: [
                        e.jsx(et, { className: "h-4 w-4 text-muted-foreground" }),
                        e.jsxs("a", {
                          href: t.onlineDetails.link,
                          target: "_blank",
                          rel: "noopener noreferrer",
                          className: "text-primary hover:underline flex items-center gap-1",
                          children: ["Join online meeting", e.jsx(xe, { className: "h-3 w-3" })],
                        }),
                      ],
                    }),
                  t.onlineDetails.phone &&
                    e.jsxs("div", {
                      className: "flex items-center gap-2",
                      children: [
                        e.jsx(Ve, { className: "h-4 w-4 text-muted-foreground" }),
                        e.jsx("a", {
                          href: `tel:${t.onlineDetails.phone}`,
                          className: "text-primary hover:underline",
                          children: t.onlineDetails.phone,
                        }),
                        t.onlineDetails.accessCode &&
                          e.jsxs("span", {
                            className: "text-sm text-muted-foreground",
                            children: ["(Access Code: ", t.onlineDetails.accessCode, ")"],
                          }),
                      ],
                    }),
                ],
              }),
            t.notes &&
              e.jsxs(e.Fragment, {
                children: [
                  e.jsx(ee, {}),
                  e.jsxs("div", {
                    children: [
                      e.jsx("div", { className: "font-medium mb-1", children: "Notes" }),
                      e.jsx("div", {
                        className: "text-sm text-muted-foreground whitespace-pre-wrap",
                        children: t.notes,
                      }),
                    ],
                  }),
                ],
              }),
            e.jsx(ee, {}),
            e.jsxs("div", {
              className: "grid grid-cols-2 gap-2",
              children: [
                e.jsx(D, { onClick: I, className: "w-full", children: "Log Attendance" }),
                e.jsxs(D, {
                  variant: "outline",
                  onClick: f,
                  className: "w-full",
                  children: [
                    e.jsx(V, { className: `h-4 w-4 mr-2 ${l ? "fill-yellow-400 text-yellow-400" : ""}` }),
                    l ? "Remove Favorite" : "Add Favorite",
                  ],
                }),
                t.location &&
                  e.jsxs(D, {
                    variant: "outline",
                    onClick: A,
                    className: "w-full",
                    children: [e.jsx(Ce, { className: "h-4 w-4 mr-2" }), "Directions"],
                  }),
                e.jsxs(D, {
                  variant: "outline",
                  onClick: u,
                  className: "w-full",
                  children: [e.jsx(Ee, { className: "h-4 w-4 mr-2" }), "Export Calendar"],
                }),
                t.program === "AA" &&
                  e.jsxs(D, {
                    variant: "outline",
                    onClick: x,
                    className: "w-full",
                    children: [e.jsx(xe, { className: "h-4 w-4 mr-2" }), "Open in Meeting Guide"],
                  }),
                e.jsxs(D, {
                  variant: "outline",
                  onClick: b,
                  className: "w-full",
                  children: [
                    e.jsx(z, { className: "h-4 w-4 mr-2" }),
                    t.reminderEnabled ? `Reminder: ${t.reminderMinutesBefore} min` : "Set Reminder",
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    }),
  });
}
const xt = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
function gt({ onMeetingSelect: t, initialFilters: n }) {
  const [d, i] = w.useState([]),
    [a, l] = w.useState(!1),
    [m, p] = w.useState(null),
    [h, c] = w.useState(null),
    [o, f] = w.useState(!1),
    [u, A] = w.useState(null),
    [x, b] = w.useState(25),
    [I, g] = w.useState(!navigator.onLine),
    N = st(x, 500),
    { toast: v } = G(),
    T = y((r) => r.bmltApiRoot),
    s = y((r) => r.bmltApiKey),
    j = y((r) => r.meetingCache),
    M = y((r) => r.meetingSearchFilters),
    E = y((r) => r.updateMeetingSearchFilters),
    F = y((r) => r.setMeetingCache),
    U = y((r) => r.addFavoriteMeeting),
    B = y((r) => r.removeFavoriteMeeting),
    q = y((r) => r.isFavoriteMeeting),
    Q = y((r) => r.profile);
  (w.useEffect(() => {
    n && E(n);
  }, [n, E]),
    w.useEffect(() => {
      const r = () => g(!1),
        S = () => g(!0);
      return (
        window.addEventListener("online", r),
        window.addEventListener("offline", S),
        () => {
          (window.removeEventListener("online", r), window.removeEventListener("offline", S));
        }
      );
    }, []),
    w.useEffect(() => {
      (async () => {
        if ((await fe()).granted) {
          f(!0);
          const k = await pe();
          k && c(k);
        }
      })();
    }, []));
  const [ce, Ie] = w.useState(!1);
  (w.useEffect(() => {
    !ce ||
      !h ||
      !T ||
      I ||
      (N !== x &&
        N > 0 &&
        (l(!0),
        je({ apiRoot: T, apiKey: s }, h, N, M)
          .then((S) => {
            if ((i(S), S.length > 0)) {
              const k = ye(S, h, N);
              F(k);
            }
          })
          .catch(() => {})
          .finally(() => {
            l(!1);
          })));
  }, [N, h, T, s, M, F, ce, I]),
    w.useEffect(() => {
      if (h && ke(j)) {
        const r = te(j, h, x);
        r && i(r);
      }
    }, [h, j, x]));
  const J = w.useCallback(async () => {
      if (!T) {
        p("BMLT API not configured. Please set up your BMLT API root in Settings.");
        return;
      }
      if (!h) {
        p("Location is required to search for meetings. Please enable location access.");
        return;
      }
      if (I) {
        const r = te(j, h, x);
        if (r && r.length > 0) {
          (i(r),
            v({ title: "Showing cached meetings", description: "You're offline. Showing previously cached results." }));
          return;
        } else {
          p("You're offline and no cached meetings are available. Please connect to the internet to search.");
          return;
        }
      }
      (l(!0), p(null));
      try {
        const S = await je({ apiRoot: T, apiKey: s }, h, x, M);
        if ((i(S), S.length > 0)) {
          const k = ye(S, h, x);
          F(k);
        }
        (S.length === 0 &&
          v({ title: "No meetings found", description: "Try expanding your search radius or adjusting filters." }),
          Ie(!0));
      } catch (r) {
        const S = r instanceof Error ? r.message : "Failed to search meetings";
        p(S);
        const k = te(j, h, x);
        k && k.length > 0
          ? (i(k),
            v({
              title: "Showing cached meetings",
              description: "Search failed, but showing previously cached results.",
              variant: "default",
            }))
          : v({ title: "Search failed", description: S, variant: "destructive" });
      } finally {
        l(!1);
      }
    }, [T, s, h, x, M, F, v, I, j]),
    Oe = async () => {
      const r = await fe();
      if (!r.granted) {
        v({
          title: "Location permission denied",
          description: r.error || "Please enable location access to search for meetings.",
          variant: "destructive",
        });
        return;
      }
      f(!0);
      const S = await pe();
      S
        ? (c(S), await J())
        : v({
            title: "Location unavailable",
            description: "Could not determine your location. Please try again.",
            variant: "destructive",
          });
    },
    Le = (r) => {
      q(r.id)
        ? (B(r.id), v({ title: "Removed from favorites", description: `${r.name} removed from favorites` }))
        : (U(r.id), v({ title: "Added to favorites", description: `${r.name} added to favorites` }));
    },
    Re = () => {
      ($e(void 0, Q == null ? void 0 : Q.timezone),
        v({
          title: "Opening AA Meeting Guide",
          description: "If the app is not installed, you will be redirected to the website.",
        }));
    },
    Fe = (r) => {
      const [S, k] = r.time.split(":"),
        le = parseInt(S, 10),
        Pe = le >= 12 ? "PM" : "AM";
      return `${le % 12 || 12}:${k} ${Pe}`;
    };
  return e.jsxs("div", {
    className: "space-y-4",
    children: [
      e.jsxs($, {
        children: [
          e.jsx(O, {
            children: e.jsxs("div", {
              className: "flex items-center justify-between",
              children: [
                e.jsxs(L, {
                  className: "flex items-center gap-2",
                  children: [e.jsx(ae, { className: "h-5 w-5" }), "Find Meetings"],
                }),
                I &&
                  e.jsxs(R, {
                    variant: "secondary",
                    className: "flex items-center gap-1",
                    children: [e.jsx(tt, { className: "h-3 w-3" }), "Offline"],
                  }),
              ],
            }),
          }),
          e.jsxs(P, {
            className: "space-y-4",
            children: [
              e.jsxs("div", {
                className: "flex gap-2",
                children: [
                  e.jsxs(D, {
                    onClick: Oe,
                    variant: h ? "default" : "outline",
                    className: "flex-1",
                    disabled: a,
                    children: [
                      e.jsx(Ce, { className: "h-4 w-4 mr-2" }),
                      h ? "Use Current Location" : "Enable Location",
                    ],
                  }),
                  e.jsxs(D, {
                    onClick: J,
                    disabled: !h || !T || a,
                    children: [
                      a
                        ? e.jsx(ze, { className: "h-4 w-4 mr-2 animate-spin" })
                        : e.jsx(ae, { className: "h-4 w-4 mr-2" }),
                      "Search",
                    ],
                  }),
                ],
              }),
              e.jsxs("div", {
                className: "space-y-2",
                children: [
                  e.jsxs("label", {
                    htmlFor: "search-radius",
                    className: "text-sm font-medium",
                    children: ["Search Radius: ", x, " km"],
                  }),
                  e.jsx("input", {
                    id: "search-radius",
                    type: "range",
                    min: "5",
                    max: "100",
                    step: "5",
                    value: x,
                    onChange: (r) => b(Number(r.target.value)),
                    className: "w-full",
                    "aria-label": `Search radius: ${x} kilometers`,
                  }),
                ],
              }),
              e.jsxs("div", {
                className: "flex flex-wrap gap-2",
                children: [
                  e.jsxs(D, {
                    variant: "outline",
                    size: "sm",
                    onClick: () => E({ program: M.program === "NA" ? "both" : "NA" }),
                    children: [e.jsx(Ge, { className: "h-3 w-3 mr-1" }), M.program === "both" ? "NA & AA" : "NA Only"],
                  }),
                  e.jsx(D, {
                    variant: "outline",
                    size: "sm",
                    onClick: () => E({ startsSoon: !M.startsSoon }),
                    children: M.startsSoon ? "✓ Starts Soon" : "Starts Soon",
                  }),
                ],
              }),
              e.jsxs(D, {
                variant: "outline",
                onClick: Re,
                className: "w-full",
                children: [e.jsx(Y, { className: "h-4 w-4 mr-2" }), "Open AA Meeting Guide"],
              }),
            ],
          }),
        ],
      }),
      m &&
        e.jsxs(ue, {
          variant: "destructive",
          children: [e.jsx(de, { className: "h-4 w-4" }), e.jsx(he, { children: m })],
        }),
      a &&
        e.jsx("div", {
          className: "space-y-2",
          children: [1, 2, 3].map((r) =>
            e.jsx(
              $,
              {
                children: e.jsxs(P, {
                  className: "p-4",
                  children: [e.jsx(me, { className: "h-4 w-3/4 mb-2" }), e.jsx(me, { className: "h-3 w-1/2" })],
                }),
              },
              r,
            ),
          ),
        }),
      !a &&
        d.length > 0 &&
        e.jsxs("div", {
          className: "space-y-2",
          children: [
            e.jsxs("div", {
              className: "flex items-center justify-between",
              children: [
                e.jsxs("p", {
                  className: "text-sm text-muted-foreground",
                  children: ["Found ", d.length, " meeting", d.length !== 1 ? "s" : ""],
                }),
                e.jsxs(D, {
                  variant: "ghost",
                  size: "sm",
                  onClick: J,
                  disabled: a,
                  children: [e.jsx(_e, { className: "h-4 w-4 mr-1" }), "Refresh"],
                }),
              ],
            }),
            d.map((r) =>
              e.jsx(
                $,
                {
                  className: "cursor-pointer hover:bg-accent transition-colors",
                  onClick: () => {
                    (A(r), t == null || t(r));
                  },
                  children: e.jsx(O, {
                    className: "pb-3",
                    children: e.jsxs("div", {
                      className: "flex items-start justify-between gap-2",
                      children: [
                        e.jsxs("div", {
                          className: "flex-1",
                          children: [
                            e.jsxs("div", {
                              className: "flex items-center gap-2 mb-1",
                              children: [
                                e.jsx(R, { variant: "outline", children: r.program }),
                                e.jsx(R, {
                                  variant: r.format === "online" ? "secondary" : "default",
                                  children: r.format,
                                }),
                                e.jsx(L, { className: "text-base", children: r.name }),
                              ],
                            }),
                            e.jsxs("div", {
                              className: "space-y-1 text-sm text-muted-foreground",
                              children: [
                                e.jsxs("div", {
                                  className: "flex items-center gap-2",
                                  children: [e.jsx(z, { className: "h-3 w-3" }), xt[r.dayOfWeek], " at ", Fe(r)],
                                }),
                                r.location &&
                                  e.jsxs("div", {
                                    className: "flex items-center gap-2",
                                    children: [
                                      e.jsx(Y, { className: "h-3 w-3" }),
                                      r.location.city,
                                      ", ",
                                      r.location.state || r.location.country,
                                      r.distanceKm &&
                                        e.jsxs("span", { className: "ml-1", children: ["• ", be(r.distanceKm)] }),
                                    ],
                                  }),
                                r.onlineDetails &&
                                  e.jsx("div", {
                                    className: "text-xs text-muted-foreground",
                                    children: "Online meeting available",
                                  }),
                              ],
                            }),
                          ],
                        }),
                        e.jsx(D, {
                          variant: "ghost",
                          size: "icon",
                          className: "h-8 w-8",
                          onClick: (S) => {
                            (S.stopPropagation(), Le(r));
                          },
                          children: e.jsx(V, {
                            className: `h-4 w-4 ${q(r.id) ? "fill-yellow-400 text-yellow-400" : ""}`,
                          }),
                        }),
                      ],
                    }),
                  }),
                },
                r.id,
              ),
            ),
          ],
        }),
      !a &&
        !m &&
        d.length === 0 &&
        h &&
        T &&
        e.jsxs(ue, {
          children: [
            e.jsx(de, { className: "h-4 w-4" }),
            e.jsx(he, { children: "No meetings found. Try expanding your search radius or adjusting filters." }),
          ],
        }),
      u && e.jsx(pt, { meeting: u, open: !!u, onOpenChange: (r) => !r && A(null) }),
    ],
  });
}
const ve = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  jt = [15, 30, 60];
function yt() {
  const { toast: t } = G(),
    n = y((c) => c.getFavoriteMeetings()),
    d = y((c) => c.getMeetingsWithReminders()),
    i = y((c) => c.setMeetingReminder),
    a = w.useMemo(() => {
      const c = new Date(),
        o = c.getDay(),
        f = c.getHours() * 60 + c.getMinutes();
      let u = null,
        A = 1 / 0;
      return (
        d.forEach((x) => {
          if (!x.reminderEnabled) return;
          const [b, I] = x.time.split(":").map(Number),
            N = b * 60 + I - x.reminderMinutesBefore;
          let v = (x.dayOfWeek - o + 7) % 7;
          v === 0 && N <= f && (v = 7);
          const T = v * 24 * 60 + N - f;
          if (T >= 0 && T < A) {
            A = T;
            const s = new Date(c);
            (s.setDate(c.getDate() + v),
              s.setHours(Math.floor(N / 60), N % 60, 0, 0),
              (u = { meeting: x, reminderTime: s }));
          }
        }),
        u
      );
    }, [d]),
    l = (c, o) => {
      (i(c.id, o, o ? c.reminderMinutesBefore || 30 : 0),
        t({
          title: o ? "Reminder enabled" : "Reminder disabled",
          description: `${c.name} reminder ${o ? "enabled" : "disabled"}`,
        }));
    },
    m = (c, o) => {
      (i(c.id, !0, o),
        t({ title: "Reminder updated", description: `You'll be notified ${o} minutes before ${c.name}` }));
    },
    p = (c) => {
      const [o, f] = c.time.split(":"),
        u = parseInt(o, 10),
        A = u >= 12 ? "PM" : "AM";
      return `${u % 12 || 12}:${f} ${A}`;
    },
    h = (c) => {
      const o = new Date(),
        f = c.getTime() - o.getTime(),
        u = Math.floor(f / 6e4);
      if (u < 60) return `in ${u} minute${u !== 1 ? "s" : ""}`;
      const A = Math.floor(u / 60),
        x = u % 60;
      if (A < 24) return `in ${A} hour${A !== 1 ? "s" : ""}${x > 0 ? ` ${x} minute${x !== 1 ? "s" : ""}` : ""}`;
      const b = Math.floor(A / 24);
      return `in ${b} day${b !== 1 ? "s" : ""}`;
    };
  return n.length === 0
    ? e.jsxs($, {
        children: [
          e.jsxs(O, {
            children: [
              e.jsx(L, { children: "Meeting Reminders" }),
              e.jsx(W, { children: "Add meetings to your favorites to set up reminders" }),
            ],
          }),
          e.jsx(P, {
            children: e.jsx("p", {
              className: "text-sm text-muted-foreground",
              children:
                "No favorite meetings yet. Use the meeting finder to discover meetings and add them to your favorites.",
            }),
          }),
        ],
      })
    : e.jsxs("div", {
        className: "space-y-4",
        children: [
          a &&
            e.jsxs($, {
              className: "border-primary",
              children: [
                e.jsx(O, {
                  children: e.jsxs(L, {
                    className: "flex items-center gap-2",
                    children: [e.jsx(Qe, { className: "h-5 w-5 text-primary" }), "Next Reminder"],
                  }),
                }),
                e.jsx(P, {
                  children: e.jsxs("div", {
                    className: "space-y-2",
                    children: [
                      e.jsx("div", { className: "font-medium", children: a.meeting.name }),
                      e.jsxs("div", {
                        className: "text-sm text-muted-foreground",
                        children: [ve[a.meeting.dayOfWeek], " at ", p(a.meeting)],
                      }),
                      e.jsxs("div", {
                        className: "text-sm font-medium text-primary",
                        children: ["Reminder: ", h(a.reminderTime)],
                      }),
                    ],
                  }),
                }),
              ],
            }),
          e.jsxs($, {
            children: [
              e.jsxs(O, {
                children: [
                  e.jsx(L, { children: "Reminder Settings" }),
                  e.jsx(W, { children: "Manage reminders for your favorite meetings" }),
                ],
              }),
              e.jsx(P, {
                className: "space-y-4",
                children: n.map((c) =>
                  e.jsxs(
                    "div",
                    {
                      className: "flex items-start justify-between gap-4 p-4 border rounded-lg",
                      children: [
                        e.jsxs("div", {
                          className: "flex-1 space-y-2",
                          children: [
                            e.jsxs("div", {
                              className: "flex items-center gap-2",
                              children: [
                                e.jsx(R, { variant: "outline", children: c.program }),
                                e.jsx("div", { className: "font-medium", children: c.name }),
                              ],
                            }),
                            e.jsx("div", {
                              className: "text-sm text-muted-foreground",
                              children: e.jsxs("div", {
                                className: "flex items-center gap-2",
                                children: [e.jsx(z, { className: "h-3 w-3" }), ve[c.dayOfWeek], " at ", p(c)],
                              }),
                            }),
                          ],
                        }),
                        e.jsxs("div", {
                          className: "flex items-center gap-2",
                          children: [
                            e.jsxs("div", {
                              className: "flex items-center gap-2",
                              children: [
                                e.jsx(qe, { checked: c.reminderEnabled, onCheckedChange: (o) => l(c, o) }),
                                e.jsx(_, {
                                  htmlFor: `reminder-${c.id}`,
                                  className: "text-sm",
                                  children: c.reminderEnabled ? "Enabled" : "Disabled",
                                }),
                              ],
                            }),
                            c.reminderEnabled &&
                              e.jsxs(ne, {
                                value: c.reminderMinutesBefore.toString(),
                                onValueChange: (o) => m(c, parseInt(o, 10)),
                                children: [
                                  e.jsx(re, { className: "w-24", children: e.jsx(ie, {}) }),
                                  e.jsx(oe, {
                                    children: jt.map((o) =>
                                      e.jsxs(C, { value: o.toString(), children: [o, " min"] }, o),
                                    ),
                                  }),
                                ],
                              }),
                          ],
                        }),
                      ],
                    },
                    c.id,
                  ),
                ),
              }),
            ],
          }),
        ],
      });
}
function qt() {
  const [t, n] = w.useState("log"),
    [d, i] = w.useState(!1),
    [a, l] = w.useState({
      name: "",
      type: "NA",
      location: "",
      date: new Date().toISOString().split("T")[0],
      notes: "",
    }),
    [m, p] = w.useState(""),
    [h, c] = w.useState(""),
    o = y((s) => s.getFavoriteMeetings()),
    { toast: f } = G(),
    u = y((s) =>
      (s.meetings || []).sort((M, E) => {
        const F = M.date ? new Date(M.date) : M.createdAtISO ? new Date(M.createdAtISO) : new Date(0),
          U = E.date ? new Date(E.date) : E.createdAtISO ? new Date(E.createdAtISO) : new Date(0),
          B = isNaN(F.getTime()) ? 0 : F.getTime();
        return (isNaN(U.getTime()) ? 0 : U.getTime()) - B;
      }),
    ),
    A = (s) => {
      const j = y.getState(),
        M = `meeting_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        E = new Date(s.date),
        F = E.getDay(),
        U = `${String(E.getHours()).padStart(2, "0")}:${String(E.getMinutes()).padStart(2, "0")}`,
        B = {
          id: M,
          name: s.name,
          dayOfWeek: F,
          time: U,
          format: "in-person",
          type: "other",
          program: s.type === "NA" || s.type === "AA" ? s.type : "NA",
          source: "manual",
          isFavorite: !1,
          reminderEnabled: !1,
          reminderMinutesBefore: 30,
          createdAtISO: new Date().toISOString(),
          updatedAtISO: new Date().toISOString(),
          date: s.date,
          notes: s.notes,
          location: s.location ? { name: "", address: s.location, city: "", country: "US" } : void 0,
        };
      y.setState({ ...j, meetings: [...(j.meetings || []), B] });
    },
    x = (s) => {
      const j = y.getState();
      y.setState({ ...j, meetings: (j.meetings || []).filter((M) => M.id !== s) });
    },
    b = () => {
      if (!a.name || !a.location || !a.date) {
        f({
          title: "Missing fields",
          description: "Please fill in meeting name, location, and date",
          variant: "destructive",
        });
        return;
      }
      (A(a),
        f({ title: "Meeting logged", description: "Your meeting attendance has been recorded" }),
        i(!1),
        l({ name: "", type: "NA", location: "", date: new Date().toISOString().split("T")[0], notes: "" }));
    },
    I = (s, j) => {
      confirm(`Delete meeting "${j}"?`) &&
        (x(s), f({ title: "Meeting deleted", description: "Meeting has been removed from your log" }));
    },
    g = (s) => {
      let j = "";
      (s.location &&
        (typeof s.location == "string"
          ? (j = s.location)
          : (j = `${s.location.name || ""} ${s.location.address || ""} ${s.location.city || ""}`.trim())),
        l({
          name: s.name,
          type: s.program || "NA",
          location: j,
          date: new Date().toISOString().split("T")[0],
          notes: s.notes || "",
        }),
        i(!0),
        n("log"));
    },
    N = (s) => {
      switch (s) {
        case "NA":
          return "bg-primary text-primary-foreground";
        case "AA":
          return "bg-accent text-accent-foreground";
        case "CA":
          return "bg-secondary text-secondary-foreground";
        case "SMART":
          return "bg-muted text-muted-foreground";
        default:
          return "bg-secondary text-secondary-foreground";
      }
    },
    v = u.length,
    T = u.filter((s) => {
      const j = s.date ? new Date(s.date) : s.createdAtISO ? new Date(s.createdAtISO) : null;
      if (!j || isNaN(j.getTime())) return !1;
      const M = new Date();
      return (M.setDate(M.getDate() - 30), j >= M);
    }).length;
  return e.jsxs(e.Fragment, {
    children: [
      e.jsxs("div", {
        className: "max-w-3xl mx-auto px-6 pb-8 sm:pb-12 pt-8",
        children: [
          e.jsx("header", {
            className: "mb-8",
            children: e.jsxs("div", {
              className: "flex items-center justify-between gap-4",
              children: [
                e.jsxs("div", {
                  className: "flex-1",
                  children: [
                    e.jsx("h1", {
                      className: "text-3xl font-semibold text-foreground mb-2",
                      "data-testid": "text-meetings-title",
                      children: "Meeting Tracker",
                    }),
                    e.jsx("p", {
                      className: "text-base text-muted-foreground",
                      children: "Keep track of meetings you've attended",
                    }),
                  ],
                }),
                e.jsxs(D, {
                  onClick: () => i(!0),
                  className: "gap-2 shrink-0",
                  "data-testid": "button-add-meeting",
                  children: [e.jsx(Je, { className: "h-4 w-4" }), "Log Meeting"],
                }),
              ],
            }),
          }),
          e.jsxs(Ke, {
            value: t,
            onValueChange: n,
            className: "space-y-6",
            children: [
              e.jsxs(He, {
                className: "grid w-full grid-cols-3",
                children: [
                  e.jsx(Z, { value: "log", children: "Meeting Log" }),
                  e.jsx(Z, { value: "finder", children: "Find Meetings" }),
                  e.jsxs(Z, {
                    value: "reminders",
                    children: [
                      "Reminders",
                      o.filter((s) => s.reminderEnabled).length > 0 &&
                        e.jsx(R, {
                          variant: "secondary",
                          className: "ml-2",
                          children: o.filter((s) => s.reminderEnabled).length,
                        }),
                    ],
                  }),
                ],
              }),
              e.jsxs(X, {
                value: "log",
                className: "space-y-6",
                children: [
                  e.jsxs("div", {
                    className: "grid grid-cols-2 gap-4",
                    children: [
                      e.jsx($, {
                        children: e.jsxs(O, {
                          className: "pb-3",
                          children: [
                            e.jsx(W, { children: "Total Meetings" }),
                            e.jsx(L, { className: "text-3xl", "data-testid": "text-total-meetings", children: v }),
                          ],
                        }),
                      }),
                      e.jsx($, {
                        children: e.jsxs(O, {
                          className: "pb-3",
                          children: [
                            e.jsx(W, { children: "Last 30 Days" }),
                            e.jsx(L, { className: "text-3xl", "data-testid": "text-recent-meetings", children: T }),
                          ],
                        }),
                      }),
                    ],
                  }),
                  o.length > 0 &&
                    e.jsxs($, {
                      children: [
                        e.jsx(O, {
                          children: e.jsxs(L, {
                            className: "flex items-center gap-2",
                            children: [e.jsx(V, { className: "h-5 w-5" }), "Favorite Meetings"],
                          }),
                        }),
                        e.jsx(P, {
                          children: e.jsxs("div", {
                            className: "space-y-2",
                            children: [
                              o.slice(0, 3).map((s) => {
                                var j;
                                return e.jsxs(
                                  "div",
                                  {
                                    className:
                                      "flex items-center justify-between p-2 border rounded-lg cursor-pointer hover:bg-accent",
                                    onClick: () => g(s),
                                    children: [
                                      e.jsxs("div", {
                                        children: [
                                          e.jsx("div", { className: "font-medium text-sm", children: s.name }),
                                          e.jsx("div", {
                                            className: "text-xs text-muted-foreground",
                                            children: ((j = s.location) == null ? void 0 : j.city) || "Location TBD",
                                          }),
                                        ],
                                      }),
                                      e.jsx(R, { variant: "outline", children: s.program }),
                                    ],
                                  },
                                  s.id,
                                );
                              }),
                              o.length > 3 &&
                                e.jsxs(D, {
                                  variant: "ghost",
                                  size: "sm",
                                  className: "w-full",
                                  onClick: () => n("finder"),
                                  children: ["View all favorites (", o.length, ")"],
                                }),
                            ],
                          }),
                        }),
                      ],
                    }),
                  e.jsxs($, {
                    className: "bg-primary/5 border-primary/20",
                    children: [
                      e.jsxs(O, {
                        children: [
                          e.jsxs(L, {
                            className: "flex items-center gap-2 text-primary",
                            children: [e.jsx(ae, { className: "h-5 w-5" }), "Find NA Meetings Near You (SMS)"],
                          }),
                          e.jsx(W, { children: "Get meeting information sent directly to your phone via SMS" }),
                        ],
                      }),
                      e.jsxs(P, {
                        className: "space-y-4",
                        children: [
                          e.jsxs("div", {
                            className: "grid grid-cols-2 gap-3",
                            children: [
                              e.jsxs("div", {
                                className: "space-y-2",
                                children: [
                                  e.jsx(_, { htmlFor: "postcode", children: "Postcode" }),
                                  e.jsx(K, {
                                    id: "postcode",
                                    value: m,
                                    onChange: (s) => p(s.target.value),
                                    placeholder: "2000",
                                    maxLength: 4,
                                    "data-testid": "input-postcode",
                                  }),
                                ],
                              }),
                              e.jsxs("div", {
                                className: "space-y-2",
                                children: [
                                  e.jsx(_, { htmlFor: "state", children: "State/Territory" }),
                                  e.jsxs(ne, {
                                    value: h,
                                    onValueChange: c,
                                    children: [
                                      e.jsx(re, {
                                        "data-testid": "select-state",
                                        children: e.jsx(ie, { placeholder: "Select..." }),
                                      }),
                                      e.jsxs(oe, {
                                        children: [
                                          e.jsx(C, { value: "NSW", children: "NSW" }),
                                          e.jsx(C, { value: "VIC", children: "VIC" }),
                                          e.jsx(C, { value: "QLD", children: "QLD" }),
                                          e.jsx(C, { value: "SA", children: "SA" }),
                                          e.jsx(C, { value: "WA", children: "WA" }),
                                          e.jsx(C, { value: "TAS", children: "TAS" }),
                                          e.jsx(C, { value: "NT", children: "NT" }),
                                          e.jsx(C, { value: "ACT", children: "ACT" }),
                                        ],
                                      }),
                                    ],
                                  }),
                                ],
                              }),
                            ],
                          }),
                          e.jsxs("div", {
                            className: "space-y-3",
                            children: [
                              e.jsx("a", {
                                href:
                                  m && h ? `sms:0488811247?body=${encodeURIComponent(`${m} ${h}`)}` : "sms:0488811247",
                                className: "block",
                                children: e.jsxs(D, {
                                  className: "w-full",
                                  disabled: !m || !h,
                                  "data-testid": "button-sms-lookup",
                                  children: [
                                    e.jsx(Ze, { className: "h-4 w-4 mr-2" }),
                                    m && h ? `SMS "${m} ${h}" to 0488 811 247` : "Enter Postcode & State",
                                  ],
                                }),
                              }),
                              e.jsxs("div", {
                                className: "text-xs text-muted-foreground p-3 bg-muted/30 rounded-md space-y-1",
                                children: [
                                  e.jsx("p", { children: e.jsx("strong", { children: "How it works:" }) }),
                                  e.jsx("p", { children: "• Enter your postcode and state above" }),
                                  e.jsx("p", { children: "• Tap the button to open your SMS app" }),
                                  e.jsx("p", { children: "• Send the message to receive meeting info" }),
                                  e.jsx("p", {
                                    children: "• You'll get a list of meetings in your area within the next 24 hours",
                                  }),
                                ],
                              }),
                            ],
                          }),
                        ],
                      }),
                    ],
                  }),
                  e.jsxs("div", {
                    className: "space-y-4",
                    children: [
                      e.jsx("h2", { className: "text-lg font-semibold", children: "Meeting History" }),
                      u.length === 0 &&
                        e.jsx($, {
                          children: e.jsxs(P, {
                            className: "pt-6 text-center",
                            children: [
                              e.jsx(Ue, { className: "h-12 w-12 text-muted-foreground mx-auto mb-4" }),
                              e.jsx("p", {
                                className: "text-muted-foreground mb-4",
                                children: "No meetings logged yet",
                              }),
                              e.jsx(D, {
                                onClick: () => i(!0),
                                "data-testid": "button-first-meeting",
                                children: "Log Your First Meeting",
                              }),
                            ],
                          }),
                        }),
                      u.map((s) =>
                        e.jsxs(
                          $,
                          {
                            className: "hover-elevate",
                            "data-testid": `meeting-${s.id}`,
                            children: [
                              e.jsx(O, {
                                children: e.jsxs("div", {
                                  className: "flex items-start justify-between gap-4",
                                  children: [
                                    e.jsxs("div", {
                                      className: "flex-1",
                                      children: [
                                        e.jsxs("div", {
                                          className: "flex items-center gap-2 mb-2",
                                          children: [
                                            e.jsx(R, {
                                              className: N(typeof s.type == "string" ? s.type : s.program || "NA"),
                                              children: typeof s.type == "string" ? s.type : s.program || "NA",
                                            }),
                                            e.jsx(L, { className: "text-lg", children: s.name }),
                                          ],
                                        }),
                                        e.jsxs("div", {
                                          className: "space-y-1 text-sm text-muted-foreground",
                                          children: [
                                            e.jsxs("div", {
                                              className: "flex items-center gap-2",
                                              children: [
                                                e.jsx(Y, { className: "h-3 w-3" }),
                                                typeof s.location == "string"
                                                  ? s.location
                                                  : (s.location &&
                                                      `${s.location.name || ""} ${s.location.address || ""} ${s.location.city || ""}`.trim()) ||
                                                    "Location TBD",
                                              ],
                                            }),
                                            e.jsxs("div", {
                                              className: "flex items-center gap-2",
                                              children: [
                                                e.jsx(Ee, { className: "h-3 w-3" }),
                                                s.date
                                                  ? ge(new Date(s.date), "EEEE, MMMM d, yyyy")
                                                  : s.createdAtISO
                                                    ? ge(new Date(s.createdAtISO), "EEEE, MMMM d, yyyy")
                                                    : "Date unknown",
                                              ],
                                            }),
                                          ],
                                        }),
                                      ],
                                    }),
                                    e.jsx(D, {
                                      size: "icon",
                                      variant: "ghost",
                                      className: "h-8 w-8",
                                      onClick: () => I(s.id, s.name),
                                      "data-testid": `button-delete-${s.id}`,
                                      children: e.jsx(Xe, { className: "h-4 w-4" }),
                                    }),
                                  ],
                                }),
                              }),
                              s.notes &&
                                e.jsx(P, { children: e.jsx("p", { className: "text-sm", children: s.notes }) }),
                            ],
                          },
                          s.id,
                        ),
                      ),
                    ],
                  }),
                ],
              }),
              e.jsx(X, { value: "finder", className: "space-y-6", children: e.jsx(gt, { onMeetingSelect: g }) }),
              e.jsx(X, { value: "reminders", className: "space-y-6", children: e.jsx(yt, {}) }),
            ],
          }),
        ],
      }),
      e.jsx(Se, {
        open: d,
        onOpenChange: i,
        children: e.jsxs(Ae, {
          children: [
            e.jsxs(Me, {
              children: [
                e.jsx(De, { children: "Log Meeting Attendance" }),
                e.jsx(Te, { children: "Record the meeting you attended" }),
              ],
            }),
            e.jsxs("div", {
              className: "space-y-4 py-4",
              children: [
                e.jsxs("div", {
                  className: "space-y-2",
                  children: [
                    e.jsxs(_, {
                      htmlFor: "name",
                      children: ["Meeting Name ", e.jsx("span", { className: "text-destructive", children: "*" })],
                    }),
                    e.jsx(K, {
                      id: "name",
                      value: a.name,
                      onChange: (s) => l({ ...a, name: s.target.value }),
                      placeholder: "Monday Night Step Study",
                      "data-testid": "input-meeting-name",
                    }),
                  ],
                }),
                e.jsxs("div", {
                  className: "space-y-2",
                  children: [
                    e.jsx(_, { htmlFor: "type", children: "Fellowship Type" }),
                    e.jsxs(ne, {
                      value: a.type,
                      onValueChange: (s) => l({ ...a, type: s }),
                      children: [
                        e.jsx(re, { "data-testid": "select-meeting-type", children: e.jsx(ie, {}) }),
                        e.jsxs(oe, {
                          children: [
                            e.jsx(C, { value: "NA", children: "NA - Narcotics Anonymous" }),
                            e.jsx(C, { value: "AA", children: "AA - Alcoholics Anonymous" }),
                            e.jsx(C, { value: "CA", children: "CA - Cocaine Anonymous" }),
                            e.jsx(C, { value: "SMART", children: "SMART Recovery" }),
                            e.jsx(C, { value: "Other", children: "Other Fellowship" }),
                          ],
                        }),
                      ],
                    }),
                  ],
                }),
                e.jsxs("div", {
                  className: "space-y-2",
                  children: [
                    e.jsxs(_, {
                      htmlFor: "location",
                      children: ["Location ", e.jsx("span", { className: "text-destructive", children: "*" })],
                    }),
                    e.jsx(K, {
                      id: "location",
                      value: a.location,
                      onChange: (s) => l({ ...a, location: s.target.value }),
                      placeholder: "Community Center, Main St",
                      "data-testid": "input-meeting-location",
                    }),
                  ],
                }),
                e.jsxs("div", {
                  className: "space-y-2",
                  children: [
                    e.jsxs(_, {
                      htmlFor: "date",
                      children: ["Date ", e.jsx("span", { className: "text-destructive", children: "*" })],
                    }),
                    e.jsx(K, {
                      id: "date",
                      type: "date",
                      value: a.date,
                      onChange: (s) => l({ ...a, date: s.target.value }),
                      "data-testid": "input-meeting-date",
                    }),
                  ],
                }),
                e.jsxs("div", {
                  className: "space-y-2",
                  children: [
                    e.jsx(_, { htmlFor: "notes", children: "Notes (optional)" }),
                    e.jsx(We, {
                      id: "notes",
                      value: a.notes,
                      onChange: (s) => l({ ...a, notes: s.target.value }),
                      placeholder: "Speaker topic, key takeaways, etc.",
                      className: "min-h-20",
                      "data-testid": "textarea-meeting-notes",
                    }),
                  ],
                }),
              ],
            }),
            e.jsxs(Be, {
              className: "gap-2",
              children: [
                e.jsx(D, {
                  variant: "outline",
                  onClick: () => i(!1),
                  "data-testid": "button-cancel-meeting",
                  children: "Cancel",
                }),
                e.jsx(D, { onClick: b, "data-testid": "button-save-meeting", children: "Save Meeting" }),
              ],
            }),
          ],
        }),
      }),
    ],
  });
}
export { qt as default };
