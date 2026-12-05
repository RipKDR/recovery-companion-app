function o(t, e = "Australia/Melbourne", n) {
  const r = new Date(t),
    a = {
      timeZone: e,
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      ...n,
    };
  return new Intl.DateTimeFormat("en-AU", a).format(r);
}
function i(t = "Australia/Melbourne") {
  const e = new Date();
  return new Intl.DateTimeFormat("en-CA", { timeZone: t, year: "numeric", month: "2-digit", day: "2-digit" }).format(e);
}
function m() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return "Australia/Melbourne";
  }
}
export { m as d, o as f, i as g };
