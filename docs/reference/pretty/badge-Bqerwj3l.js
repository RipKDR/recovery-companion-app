import { j as s } from "./vendor-ui-BH4o8ZjN.js";
import { a, w as o } from "./index-BvL1uxkl.js";
const n = o(
  "whitespace-nowrap inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 hover-elevate ",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground shadow-xs",
        secondary: "border-transparent bg-secondary text-secondary-foreground",
        destructive: "border-transparent bg-destructive text-destructive-foreground shadow-xs",
        outline: " border [border-color:var(--badge-outline)] shadow-xs",
        completed:
          "border-transparent bg-[hsl(var(--status-completed))] text-[hsl(var(--status-completed-foreground))] shadow-xs",
        current:
          "border-transparent bg-[hsl(var(--status-current))] text-[hsl(var(--status-current-foreground))] shadow-xs",
        locked:
          "border-transparent bg-[hsl(var(--status-locked))] text-[hsl(var(--status-locked-foreground))] shadow-xs",
      },
    },
    defaultVariants: { variant: "default" },
  },
);
function i({ className: r, variant: e, ...t }) {
  return s.jsx("div", { className: a(n({ variant: e }), r), ...t });
}
export { i as B };
