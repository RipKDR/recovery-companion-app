import {
  a2 as b,
  a3 as w,
  j as e,
  a4 as h,
  a5 as i,
  a6 as l,
  a7 as m,
  a8 as c,
  a9 as p,
  aa as f,
  ab as u,
  ac as x,
  ad as g,
} from "./vendor-ui-BH4o8ZjN.js";
import { r as n } from "./vendor-react-DDFP909V.js";
import { a as r } from "./index-BvL1uxkl.js";
import { C as N } from "./chevron-right-COgSQvRD.js";
import { C as y } from "./check-wcA01S1z.js";
import { C as v } from "./circle-C2eXnEwe.js";
const q = b,
  A = w,
  j = n.forwardRef(({ className: a, inset: t, children: o, ...s }, d) =>
    e.jsxs(p, {
      ref: d,
      className: r(
        "flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none focus:bg-accent data-[state=open]:bg-accent [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
        t && "pl-8",
        a,
      ),
      ...s,
      children: [o, e.jsx(N, { className: "ml-auto" })],
    }),
  );
j.displayName = p.displayName;
const R = n.forwardRef(({ className: a, ...t }, o) =>
  e.jsx(f, {
    ref: o,
    className: r(
      "z-50 min-w-[8rem] overflow-hidden rounded-md border bg-popover p-1 text-popover-foreground shadow-lg data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 origin-[--radix-dropdown-menu-content-transform-origin]",
      a,
    ),
    ...t,
  }),
);
R.displayName = f.displayName;
const C = n.forwardRef(({ className: a, sideOffset: t = 4, ...o }, s) =>
  e.jsx(h, {
    children: e.jsx(i, {
      ref: s,
      sideOffset: t,
      className: r(
        "z-50 max-h-[var(--radix-dropdown-menu-content-available-height)] min-w-[8rem] overflow-y-auto overflow-x-hidden rounded-md border bg-popover p-1 text-popover-foreground shadow-md data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 origin-[--radix-dropdown-menu-content-transform-origin]",
        a,
      ),
      ...o,
    }),
  }),
);
C.displayName = i.displayName;
const D = n.forwardRef(({ className: a, inset: t, ...o }, s) =>
  e.jsx(c, {
    ref: s,
    className: r(
      "relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
      t && "pl-8",
      a,
    ),
    ...o,
  }),
);
D.displayName = c.displayName;
const M = n.forwardRef(({ className: a, children: t, checked: o, ...s }, d) =>
  e.jsxs(u, {
    ref: d,
    className: r(
      "relative flex cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
      a,
    ),
    checked: o,
    ...s,
    children: [
      e.jsx("span", {
        className: "absolute left-2 flex h-3.5 w-3.5 items-center justify-center",
        children: e.jsx(x, { children: e.jsx(y, { className: "h-4 w-4" }) }),
      }),
      t,
    ],
  }),
);
M.displayName = u.displayName;
const z = n.forwardRef(({ className: a, children: t, ...o }, s) =>
  e.jsxs(g, {
    ref: s,
    className: r(
      "relative flex cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
      a,
    ),
    ...o,
    children: [
      e.jsx("span", {
        className: "absolute left-2 flex h-3.5 w-3.5 items-center justify-center",
        children: e.jsx(x, { children: e.jsx(v, { className: "h-2 w-2 fill-current" }) }),
      }),
      t,
    ],
  }),
);
z.displayName = g.displayName;
const I = n.forwardRef(({ className: a, inset: t, ...o }, s) =>
  e.jsx(l, { ref: s, className: r("px-2 py-1.5 text-sm font-semibold", t && "pl-8", a), ...o }),
);
I.displayName = l.displayName;
const S = n.forwardRef(({ className: a, ...t }, o) =>
  e.jsx(m, { ref: o, className: r("-mx-1 my-1 h-px bg-muted", a), ...t }),
);
S.displayName = m.displayName;
export { q as D, A as a, C as b, I as c, S as d, D as e };
