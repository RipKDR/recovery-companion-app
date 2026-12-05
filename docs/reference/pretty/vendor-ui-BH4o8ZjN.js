import { r as s, R as X, a as Mt, b as Fs, c as So } from "./vendor-react-DDFP909V.js";
var Eo = { exports: {} },
  At = {};
/**
 * @license React
 * react-jsx-runtime.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */ var $s = s,
  Bs = Symbol.for("react.element"),
  Ws = Symbol.for("react.fragment"),
  Vs = Object.prototype.hasOwnProperty,
  Hs = $s.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentOwner,
  Us = { key: !0, ref: !0, __self: !0, __source: !0 };
function Ro(e, t, n) {
  var o,
    r = {},
    i = null,
    a = null;
  (n !== void 0 && (i = "" + n), t.key !== void 0 && (i = "" + t.key), t.ref !== void 0 && (a = t.ref));
  for (o in t) Vs.call(t, o) && !Us.hasOwnProperty(o) && (r[o] = t[o]);
  if (e && e.defaultProps) for (o in ((t = e.defaultProps), t)) r[o] === void 0 && (r[o] = t[o]);
  return { $$typeof: Bs, type: e, key: i, ref: a, props: r, _owner: Hs.current };
}
At.Fragment = Ws;
At.jsx = Ro;
At.jsxs = Ro;
Eo.exports = At;
var p = Eo.exports;
function P(e, t, { checkForDefaultPrevented: n = !0 } = {}) {
  return function (r) {
    if ((e == null || e(r), n === !1 || !r.defaultPrevented)) return t == null ? void 0 : t(r);
  };
}
function Xn(e, t) {
  if (typeof e == "function") return e(t);
  e != null && (e.current = t);
}
function _e(...e) {
  return (t) => {
    let n = !1;
    const o = e.map((r) => {
      const i = Xn(r, t);
      return (!n && typeof i == "function" && (n = !0), i);
    });
    if (n)
      return () => {
        for (let r = 0; r < o.length; r++) {
          const i = o[r];
          typeof i == "function" ? i() : Xn(e[r], null);
        }
      };
  };
}
function W(...e) {
  return s.useCallback(_e(...e), e);
}
function Gs(e, t) {
  const n = s.createContext(t),
    o = (i) => {
      const { children: a, ...c } = i,
        l = s.useMemo(() => c, Object.values(c));
      return p.jsx(n.Provider, { value: l, children: a });
    };
  o.displayName = e + "Provider";
  function r(i) {
    const a = s.useContext(n);
    if (a) return a;
    if (t !== void 0) return t;
    throw new Error(`\`${i}\` must be used within \`${e}\``);
  }
  return [o, r];
}
function xe(e, t = []) {
  let n = [];
  function o(i, a) {
    const c = s.createContext(a),
      l = n.length;
    n = [...n, a];
    const u = (f) => {
      var y;
      const { scope: h, children: v, ...w } = f,
        m = ((y = h == null ? void 0 : h[e]) == null ? void 0 : y[l]) || c,
        g = s.useMemo(() => w, Object.values(w));
      return p.jsx(m.Provider, { value: g, children: v });
    };
    u.displayName = i + "Provider";
    function d(f, h) {
      var m;
      const v = ((m = h == null ? void 0 : h[e]) == null ? void 0 : m[l]) || c,
        w = s.useContext(v);
      if (w) return w;
      if (a !== void 0) return a;
      throw new Error(`\`${f}\` must be used within \`${i}\``);
    }
    return [u, d];
  }
  const r = () => {
    const i = n.map((a) => s.createContext(a));
    return function (c) {
      const l = (c == null ? void 0 : c[e]) || i;
      return s.useMemo(() => ({ [`__scope${e}`]: { ...c, [e]: l } }), [c, l]);
    };
  };
  return ((r.scopeName = e), [o, Ks(r, ...t)]);
}
function Ks(...e) {
  const t = e[0];
  if (e.length === 1) return t;
  const n = () => {
    const o = e.map((r) => ({ useScope: r(), scopeName: r.scopeName }));
    return function (i) {
      const a = o.reduce((c, { useScope: l, scopeName: u }) => {
        const f = l(i)[`__scope${u}`];
        return { ...c, ...f };
      }, {});
      return s.useMemo(() => ({ [`__scope${t.scopeName}`]: a }), [a]);
    };
  };
  return ((n.scopeName = t.scopeName), n);
}
function Zn(e) {
  const t = zs(e),
    n = s.forwardRef((o, r) => {
      const { children: i, ...a } = o,
        c = s.Children.toArray(i),
        l = c.find(Xs);
      if (l) {
        const u = l.props.children,
          d = c.map((f) =>
            f === l
              ? s.Children.count(u) > 1
                ? s.Children.only(null)
                : s.isValidElement(u)
                  ? u.props.children
                  : null
              : f,
          );
        return p.jsx(t, { ...a, ref: r, children: s.isValidElement(u) ? s.cloneElement(u, void 0, d) : null });
      }
      return p.jsx(t, { ...a, ref: r, children: i });
    });
  return ((n.displayName = `${e}.Slot`), n);
}
function zs(e) {
  const t = s.forwardRef((n, o) => {
    const { children: r, ...i } = n;
    if (s.isValidElement(r)) {
      const a = qs(r),
        c = Zs(i, r.props);
      return (r.type !== s.Fragment && (c.ref = o ? _e(o, a) : a), s.cloneElement(r, c));
    }
    return s.Children.count(r) > 1 ? s.Children.only(null) : null;
  });
  return ((t.displayName = `${e}.SlotClone`), t);
}
var Ys = Symbol("radix.slottable");
function Xs(e) {
  return s.isValidElement(e) && typeof e.type == "function" && "__radixId" in e.type && e.type.__radixId === Ys;
}
function Zs(e, t) {
  const n = { ...t };
  for (const o in t) {
    const r = e[o],
      i = t[o];
    /^on[A-Z]/.test(o)
      ? r && i
        ? (n[o] = (...c) => {
            const l = i(...c);
            return (r(...c), l);
          })
        : r && (n[o] = r)
      : o === "style"
        ? (n[o] = { ...r, ...i })
        : o === "className" && (n[o] = [r, i].filter(Boolean).join(" "));
  }
  return { ...e, ...n };
}
function qs(e) {
  var o, r;
  let t = (o = Object.getOwnPropertyDescriptor(e.props, "ref")) == null ? void 0 : o.get,
    n = t && "isReactWarning" in t && t.isReactWarning;
  return n
    ? e.ref
    : ((t = (r = Object.getOwnPropertyDescriptor(e, "ref")) == null ? void 0 : r.get),
      (n = t && "isReactWarning" in t && t.isReactWarning),
      n ? e.props.ref : e.props.ref || e.ref);
}
function _t(e) {
  const t = e + "CollectionProvider",
    [n, o] = xe(t),
    [r, i] = n(t, { collectionRef: { current: null }, itemMap: new Map() }),
    a = (m) => {
      const { scope: g, children: y } = m,
        x = X.useRef(null),
        C = X.useRef(new Map()).current;
      return p.jsx(r, { scope: g, itemMap: C, collectionRef: x, children: y });
    };
  a.displayName = t;
  const c = e + "CollectionSlot",
    l = Zn(c),
    u = X.forwardRef((m, g) => {
      const { scope: y, children: x } = m,
        C = i(c, y),
        b = W(g, C.collectionRef);
      return p.jsx(l, { ref: b, children: x });
    });
  u.displayName = c;
  const d = e + "CollectionItemSlot",
    f = "data-radix-collection-item",
    h = Zn(d),
    v = X.forwardRef((m, g) => {
      const { scope: y, children: x, ...C } = m,
        b = X.useRef(null),
        S = W(g, b),
        M = i(d, y);
      return (
        X.useEffect(() => (M.itemMap.set(b, { ref: b, ...C }), () => void M.itemMap.delete(b))),
        p.jsx(h, { [f]: "", ref: S, children: x })
      );
    });
  v.displayName = d;
  function w(m) {
    const g = i(e + "CollectionConsumer", m);
    return X.useCallback(() => {
      const x = g.collectionRef.current;
      if (!x) return [];
      const C = Array.from(x.querySelectorAll(`[${f}]`));
      return Array.from(g.itemMap.values()).sort((M, E) => C.indexOf(M.ref.current) - C.indexOf(E.ref.current));
    }, [g.collectionRef, g.itemMap]);
  }
  return [{ Provider: a, Slot: u, ItemSlot: v }, w, o];
}
function Qs(e) {
  const t = Js(e),
    n = s.forwardRef((o, r) => {
      const { children: i, ...a } = o,
        c = s.Children.toArray(i),
        l = c.find(ta);
      if (l) {
        const u = l.props.children,
          d = c.map((f) =>
            f === l
              ? s.Children.count(u) > 1
                ? s.Children.only(null)
                : s.isValidElement(u)
                  ? u.props.children
                  : null
              : f,
          );
        return p.jsx(t, { ...a, ref: r, children: s.isValidElement(u) ? s.cloneElement(u, void 0, d) : null });
      }
      return p.jsx(t, { ...a, ref: r, children: i });
    });
  return ((n.displayName = `${e}.Slot`), n);
}
function Js(e) {
  const t = s.forwardRef((n, o) => {
    const { children: r, ...i } = n;
    if (s.isValidElement(r)) {
      const a = oa(r),
        c = na(i, r.props);
      return (r.type !== s.Fragment && (c.ref = o ? _e(o, a) : a), s.cloneElement(r, c));
    }
    return s.Children.count(r) > 1 ? s.Children.only(null) : null;
  });
  return ((t.displayName = `${e}.SlotClone`), t);
}
var ea = Symbol("radix.slottable");
function ta(e) {
  return s.isValidElement(e) && typeof e.type == "function" && "__radixId" in e.type && e.type.__radixId === ea;
}
function na(e, t) {
  const n = { ...t };
  for (const o in t) {
    const r = e[o],
      i = t[o];
    /^on[A-Z]/.test(o)
      ? r && i
        ? (n[o] = (...c) => {
            const l = i(...c);
            return (r(...c), l);
          })
        : r && (n[o] = r)
      : o === "style"
        ? (n[o] = { ...r, ...i })
        : o === "className" && (n[o] = [r, i].filter(Boolean).join(" "));
  }
  return { ...e, ...n };
}
function oa(e) {
  var o, r;
  let t = (o = Object.getOwnPropertyDescriptor(e.props, "ref")) == null ? void 0 : o.get,
    n = t && "isReactWarning" in t && t.isReactWarning;
  return n
    ? e.ref
    : ((t = (r = Object.getOwnPropertyDescriptor(e, "ref")) == null ? void 0 : r.get),
      (n = t && "isReactWarning" in t && t.isReactWarning),
      n ? e.props.ref : e.props.ref || e.ref);
}
var ra = [
    "a",
    "button",
    "div",
    "form",
    "h2",
    "h3",
    "img",
    "input",
    "label",
    "li",
    "nav",
    "ol",
    "p",
    "select",
    "span",
    "svg",
    "ul",
  ],
  D = ra.reduce((e, t) => {
    const n = Qs(`Primitive.${t}`),
      o = s.forwardRef((r, i) => {
        const { asChild: a, ...c } = r,
          l = a ? n : t;
        return (typeof window < "u" && (window[Symbol.for("radix-ui")] = !0), p.jsx(l, { ...c, ref: i }));
      });
    return ((o.displayName = `Primitive.${t}`), { ...e, [t]: o });
  }, {});
function Po(e, t) {
  e && Mt.flushSync(() => e.dispatchEvent(t));
}
function ce(e) {
  const t = s.useRef(e);
  return (
    s.useEffect(() => {
      t.current = e;
    }),
    s.useMemo(
      () =>
        (...n) => {
          var o;
          return (o = t.current) == null ? void 0 : o.call(t, ...n);
        },
      [],
    )
  );
}
function ia(e, t = globalThis == null ? void 0 : globalThis.document) {
  const n = ce(e);
  s.useEffect(() => {
    const o = (r) => {
      r.key === "Escape" && n(r);
    };
    return (
      t.addEventListener("keydown", o, { capture: !0 }),
      () => t.removeEventListener("keydown", o, { capture: !0 })
    );
  }, [n, t]);
}
var sa = "DismissableLayer",
  cn = "dismissableLayer.update",
  aa = "dismissableLayer.pointerDownOutside",
  ca = "dismissableLayer.focusOutside",
  qn,
  Mo = s.createContext({ layers: new Set(), layersWithOutsidePointerEventsDisabled: new Set(), branches: new Set() }),
  nt = s.forwardRef((e, t) => {
    const {
        disableOutsidePointerEvents: n = !1,
        onEscapeKeyDown: o,
        onPointerDownOutside: r,
        onFocusOutside: i,
        onInteractOutside: a,
        onDismiss: c,
        ...l
      } = e,
      u = s.useContext(Mo),
      [d, f] = s.useState(null),
      h = (d == null ? void 0 : d.ownerDocument) ?? (globalThis == null ? void 0 : globalThis.document),
      [, v] = s.useState({}),
      w = W(t, (E) => f(E)),
      m = Array.from(u.layers),
      [g] = [...u.layersWithOutsidePointerEventsDisabled].slice(-1),
      y = m.indexOf(g),
      x = d ? m.indexOf(d) : -1,
      C = u.layersWithOutsidePointerEventsDisabled.size > 0,
      b = x >= y,
      S = ua((E) => {
        const A = E.target,
          O = [...u.branches].some((N) => N.contains(A));
        !b || O || (r == null || r(E), a == null || a(E), E.defaultPrevented || c == null || c());
      }, h),
      M = da((E) => {
        const A = E.target;
        [...u.branches].some((N) => N.contains(A)) ||
          (i == null || i(E), a == null || a(E), E.defaultPrevented || c == null || c());
      }, h);
    return (
      ia((E) => {
        x === u.layers.size - 1 && (o == null || o(E), !E.defaultPrevented && c && (E.preventDefault(), c()));
      }, h),
      s.useEffect(() => {
        if (d)
          return (
            n &&
              (u.layersWithOutsidePointerEventsDisabled.size === 0 &&
                ((qn = h.body.style.pointerEvents), (h.body.style.pointerEvents = "none")),
              u.layersWithOutsidePointerEventsDisabled.add(d)),
            u.layers.add(d),
            Qn(),
            () => {
              n && u.layersWithOutsidePointerEventsDisabled.size === 1 && (h.body.style.pointerEvents = qn);
            }
          );
      }, [d, h, n, u]),
      s.useEffect(
        () => () => {
          d && (u.layers.delete(d), u.layersWithOutsidePointerEventsDisabled.delete(d), Qn());
        },
        [d, u],
      ),
      s.useEffect(() => {
        const E = () => v({});
        return (document.addEventListener(cn, E), () => document.removeEventListener(cn, E));
      }, []),
      p.jsx(D.div, {
        ...l,
        ref: w,
        style: { pointerEvents: C ? (b ? "auto" : "none") : void 0, ...e.style },
        onFocusCapture: P(e.onFocusCapture, M.onFocusCapture),
        onBlurCapture: P(e.onBlurCapture, M.onBlurCapture),
        onPointerDownCapture: P(e.onPointerDownCapture, S.onPointerDownCapture),
      })
    );
  });
nt.displayName = sa;
var la = "DismissableLayerBranch",
  Ao = s.forwardRef((e, t) => {
    const n = s.useContext(Mo),
      o = s.useRef(null),
      r = W(t, o);
    return (
      s.useEffect(() => {
        const i = o.current;
        if (i)
          return (
            n.branches.add(i),
            () => {
              n.branches.delete(i);
            }
          );
      }, [n.branches]),
      p.jsx(D.div, { ...e, ref: r })
    );
  });
Ao.displayName = la;
function ua(e, t = globalThis == null ? void 0 : globalThis.document) {
  const n = ce(e),
    o = s.useRef(!1),
    r = s.useRef(() => {});
  return (
    s.useEffect(() => {
      const i = (c) => {
          if (c.target && !o.current) {
            let l = function () {
              _o(aa, n, u, { discrete: !0 });
            };
            const u = { originalEvent: c };
            c.pointerType === "touch"
              ? (t.removeEventListener("click", r.current),
                (r.current = l),
                t.addEventListener("click", r.current, { once: !0 }))
              : l();
          } else t.removeEventListener("click", r.current);
          o.current = !1;
        },
        a = window.setTimeout(() => {
          t.addEventListener("pointerdown", i);
        }, 0);
      return () => {
        (window.clearTimeout(a), t.removeEventListener("pointerdown", i), t.removeEventListener("click", r.current));
      };
    }, [t, n]),
    { onPointerDownCapture: () => (o.current = !0) }
  );
}
function da(e, t = globalThis == null ? void 0 : globalThis.document) {
  const n = ce(e),
    o = s.useRef(!1);
  return (
    s.useEffect(() => {
      const r = (i) => {
        i.target && !o.current && _o(ca, n, { originalEvent: i }, { discrete: !1 });
      };
      return (t.addEventListener("focusin", r), () => t.removeEventListener("focusin", r));
    }, [t, n]),
    { onFocusCapture: () => (o.current = !0), onBlurCapture: () => (o.current = !1) }
  );
}
function Qn() {
  const e = new CustomEvent(cn);
  document.dispatchEvent(e);
}
function _o(e, t, n, { discrete: o }) {
  const r = n.originalEvent.target,
    i = new CustomEvent(e, { bubbles: !1, cancelable: !0, detail: n });
  (t && r.addEventListener(e, t, { once: !0 }), o ? Po(r, i) : r.dispatchEvent(i));
}
var ff = nt,
  pf = Ao,
  Z = globalThis != null && globalThis.document ? s.useLayoutEffect : () => {},
  fa = "Portal",
  It = s.forwardRef((e, t) => {
    var c;
    const { container: n, ...o } = e,
      [r, i] = s.useState(!1);
    Z(() => i(!0), []);
    const a = n || (r && ((c = globalThis == null ? void 0 : globalThis.document) == null ? void 0 : c.body));
    return a ? Fs.createPortal(p.jsx(D.div, { ...o, ref: t }), a) : null;
  });
It.displayName = fa;
function pa(e, t) {
  return s.useReducer((n, o) => t[n][o] ?? n, e);
}
var Ee = (e) => {
  const { present: t, children: n } = e,
    o = ma(t),
    r = typeof n == "function" ? n({ present: o.isPresent }) : s.Children.only(n),
    i = W(o.ref, ha(r));
  return typeof n == "function" || o.isPresent ? s.cloneElement(r, { ref: i }) : null;
};
Ee.displayName = "Presence";
function ma(e) {
  const [t, n] = s.useState(),
    o = s.useRef(null),
    r = s.useRef(e),
    i = s.useRef("none"),
    a = e ? "mounted" : "unmounted",
    [c, l] = pa(a, {
      mounted: { UNMOUNT: "unmounted", ANIMATION_OUT: "unmountSuspended" },
      unmountSuspended: { MOUNT: "mounted", ANIMATION_END: "unmounted" },
      unmounted: { MOUNT: "mounted" },
    });
  return (
    s.useEffect(() => {
      const u = ct(o.current);
      i.current = c === "mounted" ? u : "none";
    }, [c]),
    Z(() => {
      const u = o.current,
        d = r.current;
      if (d !== e) {
        const h = i.current,
          v = ct(u);
        (e
          ? l("MOUNT")
          : v === "none" || (u == null ? void 0 : u.display) === "none"
            ? l("UNMOUNT")
            : l(d && h !== v ? "ANIMATION_OUT" : "UNMOUNT"),
          (r.current = e));
      }
    }, [e, l]),
    Z(() => {
      if (t) {
        let u;
        const d = t.ownerDocument.defaultView ?? window,
          f = (v) => {
            const m = ct(o.current).includes(CSS.escape(v.animationName));
            if (v.target === t && m && (l("ANIMATION_END"), !r.current)) {
              const g = t.style.animationFillMode;
              ((t.style.animationFillMode = "forwards"),
                (u = d.setTimeout(() => {
                  t.style.animationFillMode === "forwards" && (t.style.animationFillMode = g);
                })));
            }
          },
          h = (v) => {
            v.target === t && (i.current = ct(o.current));
          };
        return (
          t.addEventListener("animationstart", h),
          t.addEventListener("animationcancel", f),
          t.addEventListener("animationend", f),
          () => {
            (d.clearTimeout(u),
              t.removeEventListener("animationstart", h),
              t.removeEventListener("animationcancel", f),
              t.removeEventListener("animationend", f));
          }
        );
      } else l("ANIMATION_END");
    }, [t, l]),
    {
      isPresent: ["mounted", "unmountSuspended"].includes(c),
      ref: s.useCallback((u) => {
        ((o.current = u ? getComputedStyle(u) : null), n(u));
      }, []),
    }
  );
}
function ct(e) {
  return (e == null ? void 0 : e.animationName) || "none";
}
function ha(e) {
  var o, r;
  let t = (o = Object.getOwnPropertyDescriptor(e.props, "ref")) == null ? void 0 : o.get,
    n = t && "isReactWarning" in t && t.isReactWarning;
  return n
    ? e.ref
    : ((t = (r = Object.getOwnPropertyDescriptor(e, "ref")) == null ? void 0 : r.get),
      (n = t && "isReactWarning" in t && t.isReactWarning),
      n ? e.props.ref : e.props.ref || e.ref);
}
var va = So[" useInsertionEffect ".trim().toString()] || Z;
function Pe({ prop: e, defaultProp: t, onChange: n = () => {}, caller: o }) {
  const [r, i, a] = ga({ defaultProp: t, onChange: n }),
    c = e !== void 0,
    l = c ? e : r;
  {
    const d = s.useRef(e !== void 0);
    s.useEffect(() => {
      const f = d.current;
      (f !== c &&
        console.warn(
          `${o} is changing from ${f ? "controlled" : "uncontrolled"} to ${c ? "controlled" : "uncontrolled"}. Components should not switch from controlled to uncontrolled (or vice versa). Decide between using a controlled or uncontrolled value for the lifetime of the component.`,
        ),
        (d.current = c));
    }, [c, o]);
  }
  const u = s.useCallback(
    (d) => {
      var f;
      if (c) {
        const h = xa(d) ? d(e) : d;
        h !== e && ((f = a.current) == null || f.call(a, h));
      } else i(d);
    },
    [c, e, i, a],
  );
  return [l, u];
}
function ga({ defaultProp: e, onChange: t }) {
  const [n, o] = s.useState(e),
    r = s.useRef(n),
    i = s.useRef(t);
  return (
    va(() => {
      i.current = t;
    }, [t]),
    s.useEffect(() => {
      var a;
      r.current !== n && ((a = i.current) == null || a.call(i, n), (r.current = n));
    }, [n, r]),
    [n, o, i]
  );
}
function xa(e) {
  return typeof e == "function";
}
var Io = Object.freeze({
    position: "absolute",
    border: 0,
    width: 1,
    height: 1,
    padding: 0,
    margin: -1,
    overflow: "hidden",
    clip: "rect(0, 0, 0, 0)",
    whiteSpace: "nowrap",
    wordWrap: "normal",
  }),
  wa = "VisuallyHidden",
  To = s.forwardRef((e, t) => p.jsx(D.span, { ...e, ref: t, style: { ...Io, ...e.style } }));
To.displayName = wa;
var mf = To,
  ya = So[" useId ".trim().toString()] || (() => {}),
  Ca = 0;
function ae(e) {
  const [t, n] = s.useState(ya());
  return (
    Z(() => {
      n((o) => o ?? String(Ca++));
    }, [e]),
    t ? `radix-${t}` : ""
  );
}
const ba = ["top", "right", "bottom", "left"],
  Me = Math.min,
  ne = Math.max,
  xt = Math.round,
  lt = Math.floor,
  ve = (e) => ({ x: e, y: e }),
  Sa = { left: "right", right: "left", bottom: "top", top: "bottom" },
  Ea = { start: "end", end: "start" };
function ln(e, t, n) {
  return ne(e, Me(t, n));
}
function be(e, t) {
  return typeof e == "function" ? e(t) : e;
}
function Se(e) {
  return e.split("-")[0];
}
function Ue(e) {
  return e.split("-")[1];
}
function Cn(e) {
  return e === "x" ? "y" : "x";
}
function bn(e) {
  return e === "y" ? "height" : "width";
}
const Ra = new Set(["top", "bottom"]);
function he(e) {
  return Ra.has(Se(e)) ? "y" : "x";
}
function Sn(e) {
  return Cn(he(e));
}
function Pa(e, t, n) {
  n === void 0 && (n = !1);
  const o = Ue(e),
    r = Sn(e),
    i = bn(r);
  let a = r === "x" ? (o === (n ? "end" : "start") ? "right" : "left") : o === "start" ? "bottom" : "top";
  return (t.reference[i] > t.floating[i] && (a = wt(a)), [a, wt(a)]);
}
function Ma(e) {
  const t = wt(e);
  return [un(e), t, un(t)];
}
function un(e) {
  return e.replace(/start|end/g, (t) => Ea[t]);
}
const Jn = ["left", "right"],
  eo = ["right", "left"],
  Aa = ["top", "bottom"],
  _a = ["bottom", "top"];
function Ia(e, t, n) {
  switch (e) {
    case "top":
    case "bottom":
      return n ? (t ? eo : Jn) : t ? Jn : eo;
    case "left":
    case "right":
      return t ? Aa : _a;
    default:
      return [];
  }
}
function Ta(e, t, n, o) {
  const r = Ue(e);
  let i = Ia(Se(e), n === "start", o);
  return (r && ((i = i.map((a) => a + "-" + r)), t && (i = i.concat(i.map(un)))), i);
}
function wt(e) {
  return e.replace(/left|right|bottom|top/g, (t) => Sa[t]);
}
function Na(e) {
  return { top: 0, right: 0, bottom: 0, left: 0, ...e };
}
function No(e) {
  return typeof e != "number" ? Na(e) : { top: e, right: e, bottom: e, left: e };
}
function yt(e) {
  const { x: t, y: n, width: o, height: r } = e;
  return { width: o, height: r, top: n, left: t, right: t + o, bottom: n + r, x: t, y: n };
}
function to(e, t, n) {
  let { reference: o, floating: r } = e;
  const i = he(t),
    a = Sn(t),
    c = bn(a),
    l = Se(t),
    u = i === "y",
    d = o.x + o.width / 2 - r.width / 2,
    f = o.y + o.height / 2 - r.height / 2,
    h = o[c] / 2 - r[c] / 2;
  let v;
  switch (l) {
    case "top":
      v = { x: d, y: o.y - r.height };
      break;
    case "bottom":
      v = { x: d, y: o.y + o.height };
      break;
    case "right":
      v = { x: o.x + o.width, y: f };
      break;
    case "left":
      v = { x: o.x - r.width, y: f };
      break;
    default:
      v = { x: o.x, y: o.y };
  }
  switch (Ue(t)) {
    case "start":
      v[a] -= h * (n && u ? -1 : 1);
      break;
    case "end":
      v[a] += h * (n && u ? -1 : 1);
      break;
  }
  return v;
}
const Oa = async (e, t, n) => {
  const { placement: o = "bottom", strategy: r = "absolute", middleware: i = [], platform: a } = n,
    c = i.filter(Boolean),
    l = await (a.isRTL == null ? void 0 : a.isRTL(t));
  let u = await a.getElementRects({ reference: e, floating: t, strategy: r }),
    { x: d, y: f } = to(u, o, l),
    h = o,
    v = {},
    w = 0;
  for (let m = 0; m < c.length; m++) {
    const { name: g, fn: y } = c[m],
      {
        x,
        y: C,
        data: b,
        reset: S,
      } = await y({
        x: d,
        y: f,
        initialPlacement: o,
        placement: h,
        strategy: r,
        middlewareData: v,
        rects: u,
        platform: a,
        elements: { reference: e, floating: t },
      });
    ((d = x ?? d),
      (f = C ?? f),
      (v = { ...v, [g]: { ...v[g], ...b } }),
      S &&
        w <= 50 &&
        (w++,
        typeof S == "object" &&
          (S.placement && (h = S.placement),
          S.rects &&
            (u = S.rects === !0 ? await a.getElementRects({ reference: e, floating: t, strategy: r }) : S.rects),
          ({ x: d, y: f } = to(u, h, l))),
        (m = -1)));
  }
  return { x: d, y: f, placement: h, strategy: r, middlewareData: v };
};
async function Qe(e, t) {
  var n;
  t === void 0 && (t = {});
  const { x: o, y: r, platform: i, rects: a, elements: c, strategy: l } = e,
    {
      boundary: u = "clippingAncestors",
      rootBoundary: d = "viewport",
      elementContext: f = "floating",
      altBoundary: h = !1,
      padding: v = 0,
    } = be(t, e),
    w = No(v),
    g = c[h ? (f === "floating" ? "reference" : "floating") : f],
    y = yt(
      await i.getClippingRect({
        element:
          (n = await (i.isElement == null ? void 0 : i.isElement(g))) == null || n
            ? g
            : g.contextElement || (await (i.getDocumentElement == null ? void 0 : i.getDocumentElement(c.floating))),
        boundary: u,
        rootBoundary: d,
        strategy: l,
      }),
    ),
    x = f === "floating" ? { x: o, y: r, width: a.floating.width, height: a.floating.height } : a.reference,
    C = await (i.getOffsetParent == null ? void 0 : i.getOffsetParent(c.floating)),
    b = (await (i.isElement == null ? void 0 : i.isElement(C)))
      ? (await (i.getScale == null ? void 0 : i.getScale(C))) || { x: 1, y: 1 }
      : { x: 1, y: 1 },
    S = yt(
      i.convertOffsetParentRelativeRectToViewportRelativeRect
        ? await i.convertOffsetParentRelativeRectToViewportRelativeRect({
            elements: c,
            rect: x,
            offsetParent: C,
            strategy: l,
          })
        : x,
    );
  return {
    top: (y.top - S.top + w.top) / b.y,
    bottom: (S.bottom - y.bottom + w.bottom) / b.y,
    left: (y.left - S.left + w.left) / b.x,
    right: (S.right - y.right + w.right) / b.x,
  };
}
const Da = (e) => ({
    name: "arrow",
    options: e,
    async fn(t) {
      const { x: n, y: o, placement: r, rects: i, platform: a, elements: c, middlewareData: l } = t,
        { element: u, padding: d = 0 } = be(e, t) || {};
      if (u == null) return {};
      const f = No(d),
        h = { x: n, y: o },
        v = Sn(r),
        w = bn(v),
        m = await a.getDimensions(u),
        g = v === "y",
        y = g ? "top" : "left",
        x = g ? "bottom" : "right",
        C = g ? "clientHeight" : "clientWidth",
        b = i.reference[w] + i.reference[v] - h[v] - i.floating[w],
        S = h[v] - i.reference[v],
        M = await (a.getOffsetParent == null ? void 0 : a.getOffsetParent(u));
      let E = M ? M[C] : 0;
      (!E || !(await (a.isElement == null ? void 0 : a.isElement(M)))) && (E = c.floating[C] || i.floating[w]);
      const A = b / 2 - S / 2,
        O = E / 2 - m[w] / 2 - 1,
        N = Me(f[y], O),
        F = Me(f[x], O),
        $ = N,
        L = E - m[w] - F,
        j = E / 2 - m[w] / 2 + A,
        G = ln($, j, L),
        T = !l.arrow && Ue(r) != null && j !== G && i.reference[w] / 2 - (j < $ ? N : F) - m[w] / 2 < 0,
        k = T ? (j < $ ? j - $ : j - L) : 0;
      return { [v]: h[v] + k, data: { [v]: G, centerOffset: j - G - k, ...(T && { alignmentOffset: k }) }, reset: T };
    },
  }),
  ja = function (e) {
    return (
      e === void 0 && (e = {}),
      {
        name: "flip",
        options: e,
        async fn(t) {
          var n, o;
          const { placement: r, middlewareData: i, rects: a, initialPlacement: c, platform: l, elements: u } = t,
            {
              mainAxis: d = !0,
              crossAxis: f = !0,
              fallbackPlacements: h,
              fallbackStrategy: v = "bestFit",
              fallbackAxisSideDirection: w = "none",
              flipAlignment: m = !0,
              ...g
            } = be(e, t);
          if ((n = i.arrow) != null && n.alignmentOffset) return {};
          const y = Se(r),
            x = he(c),
            C = Se(c) === c,
            b = await (l.isRTL == null ? void 0 : l.isRTL(u.floating)),
            S = h || (C || !m ? [wt(c)] : Ma(c)),
            M = w !== "none";
          !h && M && S.push(...Ta(c, m, w, b));
          const E = [c, ...S],
            A = await Qe(t, g),
            O = [];
          let N = ((o = i.flip) == null ? void 0 : o.overflows) || [];
          if ((d && O.push(A[y]), f)) {
            const j = Pa(r, a, b);
            O.push(A[j[0]], A[j[1]]);
          }
          if (((N = [...N, { placement: r, overflows: O }]), !O.every((j) => j <= 0))) {
            var F, $;
            const j = (((F = i.flip) == null ? void 0 : F.index) || 0) + 1,
              G = E[j];
            if (
              G &&
              (!(f === "alignment" ? x !== he(G) : !1) ||
                N.every((_) => (he(_.placement) === x ? _.overflows[0] > 0 : !0)))
            )
              return { data: { index: j, overflows: N }, reset: { placement: G } };
            let T =
              ($ = N.filter((k) => k.overflows[0] <= 0).sort((k, _) => k.overflows[1] - _.overflows[1])[0]) == null
                ? void 0
                : $.placement;
            if (!T)
              switch (v) {
                case "bestFit": {
                  var L;
                  const k =
                    (L = N.filter((_) => {
                      if (M) {
                        const R = he(_.placement);
                        return R === x || R === "y";
                      }
                      return !0;
                    })
                      .map((_) => [_.placement, _.overflows.filter((R) => R > 0).reduce((R, K) => R + K, 0)])
                      .sort((_, R) => _[1] - R[1])[0]) == null
                      ? void 0
                      : L[0];
                  k && (T = k);
                  break;
                }
                case "initialPlacement":
                  T = c;
                  break;
              }
            if (r !== T) return { reset: { placement: T } };
          }
          return {};
        },
      }
    );
  };
function no(e, t) {
  return { top: e.top - t.height, right: e.right - t.width, bottom: e.bottom - t.height, left: e.left - t.width };
}
function oo(e) {
  return ba.some((t) => e[t] >= 0);
}
const La = function (e) {
    return (
      e === void 0 && (e = {}),
      {
        name: "hide",
        options: e,
        async fn(t) {
          const { rects: n } = t,
            { strategy: o = "referenceHidden", ...r } = be(e, t);
          switch (o) {
            case "referenceHidden": {
              const i = await Qe(t, { ...r, elementContext: "reference" }),
                a = no(i, n.reference);
              return { data: { referenceHiddenOffsets: a, referenceHidden: oo(a) } };
            }
            case "escaped": {
              const i = await Qe(t, { ...r, altBoundary: !0 }),
                a = no(i, n.floating);
              return { data: { escapedOffsets: a, escaped: oo(a) } };
            }
            default:
              return {};
          }
        },
      }
    );
  },
  Oo = new Set(["left", "top"]);
async function ka(e, t) {
  const { placement: n, platform: o, elements: r } = e,
    i = await (o.isRTL == null ? void 0 : o.isRTL(r.floating)),
    a = Se(n),
    c = Ue(n),
    l = he(n) === "y",
    u = Oo.has(a) ? -1 : 1,
    d = i && l ? -1 : 1,
    f = be(t, e);
  let {
    mainAxis: h,
    crossAxis: v,
    alignmentAxis: w,
  } = typeof f == "number"
    ? { mainAxis: f, crossAxis: 0, alignmentAxis: null }
    : { mainAxis: f.mainAxis || 0, crossAxis: f.crossAxis || 0, alignmentAxis: f.alignmentAxis };
  return (
    c && typeof w == "number" && (v = c === "end" ? w * -1 : w),
    l ? { x: v * d, y: h * u } : { x: h * u, y: v * d }
  );
}
const Fa = function (e) {
    return (
      e === void 0 && (e = 0),
      {
        name: "offset",
        options: e,
        async fn(t) {
          var n, o;
          const { x: r, y: i, placement: a, middlewareData: c } = t,
            l = await ka(t, e);
          return a === ((n = c.offset) == null ? void 0 : n.placement) && (o = c.arrow) != null && o.alignmentOffset
            ? {}
            : { x: r + l.x, y: i + l.y, data: { ...l, placement: a } };
        },
      }
    );
  },
  $a = function (e) {
    return (
      e === void 0 && (e = {}),
      {
        name: "shift",
        options: e,
        async fn(t) {
          const { x: n, y: o, placement: r } = t,
            {
              mainAxis: i = !0,
              crossAxis: a = !1,
              limiter: c = {
                fn: (g) => {
                  let { x: y, y: x } = g;
                  return { x: y, y: x };
                },
              },
              ...l
            } = be(e, t),
            u = { x: n, y: o },
            d = await Qe(t, l),
            f = he(Se(r)),
            h = Cn(f);
          let v = u[h],
            w = u[f];
          if (i) {
            const g = h === "y" ? "top" : "left",
              y = h === "y" ? "bottom" : "right",
              x = v + d[g],
              C = v - d[y];
            v = ln(x, v, C);
          }
          if (a) {
            const g = f === "y" ? "top" : "left",
              y = f === "y" ? "bottom" : "right",
              x = w + d[g],
              C = w - d[y];
            w = ln(x, w, C);
          }
          const m = c.fn({ ...t, [h]: v, [f]: w });
          return { ...m, data: { x: m.x - n, y: m.y - o, enabled: { [h]: i, [f]: a } } };
        },
      }
    );
  },
  Ba = function (e) {
    return (
      e === void 0 && (e = {}),
      {
        options: e,
        fn(t) {
          const { x: n, y: o, placement: r, rects: i, middlewareData: a } = t,
            { offset: c = 0, mainAxis: l = !0, crossAxis: u = !0 } = be(e, t),
            d = { x: n, y: o },
            f = he(r),
            h = Cn(f);
          let v = d[h],
            w = d[f];
          const m = be(c, t),
            g = typeof m == "number" ? { mainAxis: m, crossAxis: 0 } : { mainAxis: 0, crossAxis: 0, ...m };
          if (l) {
            const C = h === "y" ? "height" : "width",
              b = i.reference[h] - i.floating[C] + g.mainAxis,
              S = i.reference[h] + i.reference[C] - g.mainAxis;
            v < b ? (v = b) : v > S && (v = S);
          }
          if (u) {
            var y, x;
            const C = h === "y" ? "width" : "height",
              b = Oo.has(Se(r)),
              S =
                i.reference[f] -
                i.floating[C] +
                ((b && ((y = a.offset) == null ? void 0 : y[f])) || 0) +
                (b ? 0 : g.crossAxis),
              M =
                i.reference[f] +
                i.reference[C] +
                (b ? 0 : ((x = a.offset) == null ? void 0 : x[f]) || 0) -
                (b ? g.crossAxis : 0);
            w < S ? (w = S) : w > M && (w = M);
          }
          return { [h]: v, [f]: w };
        },
      }
    );
  },
  Wa = function (e) {
    return (
      e === void 0 && (e = {}),
      {
        name: "size",
        options: e,
        async fn(t) {
          var n, o;
          const { placement: r, rects: i, platform: a, elements: c } = t,
            { apply: l = () => {}, ...u } = be(e, t),
            d = await Qe(t, u),
            f = Se(r),
            h = Ue(r),
            v = he(r) === "y",
            { width: w, height: m } = i.floating;
          let g, y;
          f === "top" || f === "bottom"
            ? ((g = f),
              (y =
                h === ((await (a.isRTL == null ? void 0 : a.isRTL(c.floating))) ? "start" : "end") ? "left" : "right"))
            : ((y = f), (g = h === "end" ? "top" : "bottom"));
          const x = m - d.top - d.bottom,
            C = w - d.left - d.right,
            b = Me(m - d[g], x),
            S = Me(w - d[y], C),
            M = !t.middlewareData.shift;
          let E = b,
            A = S;
          if (
            ((n = t.middlewareData.shift) != null && n.enabled.x && (A = C),
            (o = t.middlewareData.shift) != null && o.enabled.y && (E = x),
            M && !h)
          ) {
            const N = ne(d.left, 0),
              F = ne(d.right, 0),
              $ = ne(d.top, 0),
              L = ne(d.bottom, 0);
            v
              ? (A = w - 2 * (N !== 0 || F !== 0 ? N + F : ne(d.left, d.right)))
              : (E = m - 2 * ($ !== 0 || L !== 0 ? $ + L : ne(d.top, d.bottom)));
          }
          await l({ ...t, availableWidth: A, availableHeight: E });
          const O = await a.getDimensions(c.floating);
          return w !== O.width || m !== O.height ? { reset: { rects: !0 } } : {};
        },
      }
    );
  };
function Tt() {
  return typeof window < "u";
}
function Ge(e) {
  return Do(e) ? (e.nodeName || "").toLowerCase() : "#document";
}
function oe(e) {
  var t;
  return (e == null || (t = e.ownerDocument) == null ? void 0 : t.defaultView) || window;
}
function we(e) {
  var t;
  return (t = (Do(e) ? e.ownerDocument : e.document) || window.document) == null ? void 0 : t.documentElement;
}
function Do(e) {
  return Tt() ? e instanceof Node || e instanceof oe(e).Node : !1;
}
function le(e) {
  return Tt() ? e instanceof Element || e instanceof oe(e).Element : !1;
}
function ge(e) {
  return Tt() ? e instanceof HTMLElement || e instanceof oe(e).HTMLElement : !1;
}
function ro(e) {
  return !Tt() || typeof ShadowRoot > "u" ? !1 : e instanceof ShadowRoot || e instanceof oe(e).ShadowRoot;
}
const Va = new Set(["inline", "contents"]);
function ot(e) {
  const { overflow: t, overflowX: n, overflowY: o, display: r } = ue(e);
  return /auto|scroll|overlay|hidden|clip/.test(t + o + n) && !Va.has(r);
}
const Ha = new Set(["table", "td", "th"]);
function Ua(e) {
  return Ha.has(Ge(e));
}
const Ga = [":popover-open", ":modal"];
function Nt(e) {
  return Ga.some((t) => {
    try {
      return e.matches(t);
    } catch {
      return !1;
    }
  });
}
const Ka = ["transform", "translate", "scale", "rotate", "perspective"],
  za = ["transform", "translate", "scale", "rotate", "perspective", "filter"],
  Ya = ["paint", "layout", "strict", "content"];
function En(e) {
  const t = Rn(),
    n = le(e) ? ue(e) : e;
  return (
    Ka.some((o) => (n[o] ? n[o] !== "none" : !1)) ||
    (n.containerType ? n.containerType !== "normal" : !1) ||
    (!t && (n.backdropFilter ? n.backdropFilter !== "none" : !1)) ||
    (!t && (n.filter ? n.filter !== "none" : !1)) ||
    za.some((o) => (n.willChange || "").includes(o)) ||
    Ya.some((o) => (n.contain || "").includes(o))
  );
}
function Xa(e) {
  let t = Ae(e);
  for (; ge(t) && !He(t);) {
    if (En(t)) return t;
    if (Nt(t)) return null;
    t = Ae(t);
  }
  return null;
}
function Rn() {
  return typeof CSS > "u" || !CSS.supports ? !1 : CSS.supports("-webkit-backdrop-filter", "none");
}
const Za = new Set(["html", "body", "#document"]);
function He(e) {
  return Za.has(Ge(e));
}
function ue(e) {
  return oe(e).getComputedStyle(e);
}
function Ot(e) {
  return le(e) ? { scrollLeft: e.scrollLeft, scrollTop: e.scrollTop } : { scrollLeft: e.scrollX, scrollTop: e.scrollY };
}
function Ae(e) {
  if (Ge(e) === "html") return e;
  const t = e.assignedSlot || e.parentNode || (ro(e) && e.host) || we(e);
  return ro(t) ? t.host : t;
}
function jo(e) {
  const t = Ae(e);
  return He(t) ? (e.ownerDocument ? e.ownerDocument.body : e.body) : ge(t) && ot(t) ? t : jo(t);
}
function Je(e, t, n) {
  var o;
  (t === void 0 && (t = []), n === void 0 && (n = !0));
  const r = jo(e),
    i = r === ((o = e.ownerDocument) == null ? void 0 : o.body),
    a = oe(r);
  if (i) {
    const c = dn(a);
    return t.concat(a, a.visualViewport || [], ot(r) ? r : [], c && n ? Je(c) : []);
  }
  return t.concat(r, Je(r, [], n));
}
function dn(e) {
  return e.parent && Object.getPrototypeOf(e.parent) ? e.frameElement : null;
}
function Lo(e) {
  const t = ue(e);
  let n = parseFloat(t.width) || 0,
    o = parseFloat(t.height) || 0;
  const r = ge(e),
    i = r ? e.offsetWidth : n,
    a = r ? e.offsetHeight : o,
    c = xt(n) !== i || xt(o) !== a;
  return (c && ((n = i), (o = a)), { width: n, height: o, $: c });
}
function Pn(e) {
  return le(e) ? e : e.contextElement;
}
function We(e) {
  const t = Pn(e);
  if (!ge(t)) return ve(1);
  const n = t.getBoundingClientRect(),
    { width: o, height: r, $: i } = Lo(t);
  let a = (i ? xt(n.width) : n.width) / o,
    c = (i ? xt(n.height) : n.height) / r;
  return ((!a || !Number.isFinite(a)) && (a = 1), (!c || !Number.isFinite(c)) && (c = 1), { x: a, y: c });
}
const qa = ve(0);
function ko(e) {
  const t = oe(e);
  return !Rn() || !t.visualViewport ? qa : { x: t.visualViewport.offsetLeft, y: t.visualViewport.offsetTop };
}
function Qa(e, t, n) {
  return (t === void 0 && (t = !1), !n || (t && n !== oe(e)) ? !1 : t);
}
function Ne(e, t, n, o) {
  (t === void 0 && (t = !1), n === void 0 && (n = !1));
  const r = e.getBoundingClientRect(),
    i = Pn(e);
  let a = ve(1);
  t && (o ? le(o) && (a = We(o)) : (a = We(e)));
  const c = Qa(i, n, o) ? ko(i) : ve(0);
  let l = (r.left + c.x) / a.x,
    u = (r.top + c.y) / a.y,
    d = r.width / a.x,
    f = r.height / a.y;
  if (i) {
    const h = oe(i),
      v = o && le(o) ? oe(o) : o;
    let w = h,
      m = dn(w);
    for (; m && o && v !== w;) {
      const g = We(m),
        y = m.getBoundingClientRect(),
        x = ue(m),
        C = y.left + (m.clientLeft + parseFloat(x.paddingLeft)) * g.x,
        b = y.top + (m.clientTop + parseFloat(x.paddingTop)) * g.y;
      ((l *= g.x), (u *= g.y), (d *= g.x), (f *= g.y), (l += C), (u += b), (w = oe(m)), (m = dn(w)));
    }
  }
  return yt({ width: d, height: f, x: l, y: u });
}
function Dt(e, t) {
  const n = Ot(e).scrollLeft;
  return t ? t.left + n : Ne(we(e)).left + n;
}
function Fo(e, t) {
  const n = e.getBoundingClientRect(),
    o = n.left + t.scrollLeft - Dt(e, n),
    r = n.top + t.scrollTop;
  return { x: o, y: r };
}
function Ja(e) {
  let { elements: t, rect: n, offsetParent: o, strategy: r } = e;
  const i = r === "fixed",
    a = we(o),
    c = t ? Nt(t.floating) : !1;
  if (o === a || (c && i)) return n;
  let l = { scrollLeft: 0, scrollTop: 0 },
    u = ve(1);
  const d = ve(0),
    f = ge(o);
  if ((f || (!f && !i)) && ((Ge(o) !== "body" || ot(a)) && (l = Ot(o)), ge(o))) {
    const v = Ne(o);
    ((u = We(o)), (d.x = v.x + o.clientLeft), (d.y = v.y + o.clientTop));
  }
  const h = a && !f && !i ? Fo(a, l) : ve(0);
  return {
    width: n.width * u.x,
    height: n.height * u.y,
    x: n.x * u.x - l.scrollLeft * u.x + d.x + h.x,
    y: n.y * u.y - l.scrollTop * u.y + d.y + h.y,
  };
}
function ec(e) {
  return Array.from(e.getClientRects());
}
function tc(e) {
  const t = we(e),
    n = Ot(e),
    o = e.ownerDocument.body,
    r = ne(t.scrollWidth, t.clientWidth, o.scrollWidth, o.clientWidth),
    i = ne(t.scrollHeight, t.clientHeight, o.scrollHeight, o.clientHeight);
  let a = -n.scrollLeft + Dt(e);
  const c = -n.scrollTop;
  return (
    ue(o).direction === "rtl" && (a += ne(t.clientWidth, o.clientWidth) - r),
    { width: r, height: i, x: a, y: c }
  );
}
const io = 25;
function nc(e, t) {
  const n = oe(e),
    o = we(e),
    r = n.visualViewport;
  let i = o.clientWidth,
    a = o.clientHeight,
    c = 0,
    l = 0;
  if (r) {
    ((i = r.width), (a = r.height));
    const d = Rn();
    (!d || (d && t === "fixed")) && ((c = r.offsetLeft), (l = r.offsetTop));
  }
  const u = Dt(o);
  if (u <= 0) {
    const d = o.ownerDocument,
      f = d.body,
      h = getComputedStyle(f),
      v = (d.compatMode === "CSS1Compat" && parseFloat(h.marginLeft) + parseFloat(h.marginRight)) || 0,
      w = Math.abs(o.clientWidth - f.clientWidth - v);
    w <= io && (i -= w);
  } else u <= io && (i += u);
  return { width: i, height: a, x: c, y: l };
}
const oc = new Set(["absolute", "fixed"]);
function rc(e, t) {
  const n = Ne(e, !0, t === "fixed"),
    o = n.top + e.clientTop,
    r = n.left + e.clientLeft,
    i = ge(e) ? We(e) : ve(1),
    a = e.clientWidth * i.x,
    c = e.clientHeight * i.y,
    l = r * i.x,
    u = o * i.y;
  return { width: a, height: c, x: l, y: u };
}
function so(e, t, n) {
  let o;
  if (t === "viewport") o = nc(e, n);
  else if (t === "document") o = tc(we(e));
  else if (le(t)) o = rc(t, n);
  else {
    const r = ko(e);
    o = { x: t.x - r.x, y: t.y - r.y, width: t.width, height: t.height };
  }
  return yt(o);
}
function $o(e, t) {
  const n = Ae(e);
  return n === t || !le(n) || He(n) ? !1 : ue(n).position === "fixed" || $o(n, t);
}
function ic(e, t) {
  const n = t.get(e);
  if (n) return n;
  let o = Je(e, [], !1).filter((c) => le(c) && Ge(c) !== "body"),
    r = null;
  const i = ue(e).position === "fixed";
  let a = i ? Ae(e) : e;
  for (; le(a) && !He(a);) {
    const c = ue(a),
      l = En(a);
    (!l && c.position === "fixed" && (r = null),
      (i ? !l && !r : (!l && c.position === "static" && !!r && oc.has(r.position)) || (ot(a) && !l && $o(e, a)))
        ? (o = o.filter((d) => d !== a))
        : (r = c),
      (a = Ae(a)));
  }
  return (t.set(e, o), o);
}
function sc(e) {
  let { element: t, boundary: n, rootBoundary: o, strategy: r } = e;
  const a = [...(n === "clippingAncestors" ? (Nt(t) ? [] : ic(t, this._c)) : [].concat(n)), o],
    c = a[0],
    l = a.reduce(
      (u, d) => {
        const f = so(t, d, r);
        return (
          (u.top = ne(f.top, u.top)),
          (u.right = Me(f.right, u.right)),
          (u.bottom = Me(f.bottom, u.bottom)),
          (u.left = ne(f.left, u.left)),
          u
        );
      },
      so(t, c, r),
    );
  return { width: l.right - l.left, height: l.bottom - l.top, x: l.left, y: l.top };
}
function ac(e) {
  const { width: t, height: n } = Lo(e);
  return { width: t, height: n };
}
function cc(e, t, n) {
  const o = ge(t),
    r = we(t),
    i = n === "fixed",
    a = Ne(e, !0, i, t);
  let c = { scrollLeft: 0, scrollTop: 0 };
  const l = ve(0);
  function u() {
    l.x = Dt(r);
  }
  if (o || (!o && !i))
    if (((Ge(t) !== "body" || ot(r)) && (c = Ot(t)), o)) {
      const v = Ne(t, !0, i, t);
      ((l.x = v.x + t.clientLeft), (l.y = v.y + t.clientTop));
    } else r && u();
  i && !o && r && u();
  const d = r && !o && !i ? Fo(r, c) : ve(0),
    f = a.left + c.scrollLeft - l.x - d.x,
    h = a.top + c.scrollTop - l.y - d.y;
  return { x: f, y: h, width: a.width, height: a.height };
}
function qt(e) {
  return ue(e).position === "static";
}
function ao(e, t) {
  if (!ge(e) || ue(e).position === "fixed") return null;
  if (t) return t(e);
  let n = e.offsetParent;
  return (we(e) === n && (n = n.ownerDocument.body), n);
}
function Bo(e, t) {
  const n = oe(e);
  if (Nt(e)) return n;
  if (!ge(e)) {
    let r = Ae(e);
    for (; r && !He(r);) {
      if (le(r) && !qt(r)) return r;
      r = Ae(r);
    }
    return n;
  }
  let o = ao(e, t);
  for (; o && Ua(o) && qt(o);) o = ao(o, t);
  return o && He(o) && qt(o) && !En(o) ? n : o || Xa(e) || n;
}
const lc = async function (e) {
  const t = this.getOffsetParent || Bo,
    n = this.getDimensions,
    o = await n(e.floating);
  return {
    reference: cc(e.reference, await t(e.floating), e.strategy),
    floating: { x: 0, y: 0, width: o.width, height: o.height },
  };
};
function uc(e) {
  return ue(e).direction === "rtl";
}
const dc = {
  convertOffsetParentRelativeRectToViewportRelativeRect: Ja,
  getDocumentElement: we,
  getClippingRect: sc,
  getOffsetParent: Bo,
  getElementRects: lc,
  getClientRects: ec,
  getDimensions: ac,
  getScale: We,
  isElement: le,
  isRTL: uc,
};
function Wo(e, t) {
  return e.x === t.x && e.y === t.y && e.width === t.width && e.height === t.height;
}
function fc(e, t) {
  let n = null,
    o;
  const r = we(e);
  function i() {
    var c;
    (clearTimeout(o), (c = n) == null || c.disconnect(), (n = null));
  }
  function a(c, l) {
    (c === void 0 && (c = !1), l === void 0 && (l = 1), i());
    const u = e.getBoundingClientRect(),
      { left: d, top: f, width: h, height: v } = u;
    if ((c || t(), !h || !v)) return;
    const w = lt(f),
      m = lt(r.clientWidth - (d + h)),
      g = lt(r.clientHeight - (f + v)),
      y = lt(d),
      C = { rootMargin: -w + "px " + -m + "px " + -g + "px " + -y + "px", threshold: ne(0, Me(1, l)) || 1 };
    let b = !0;
    function S(M) {
      const E = M[0].intersectionRatio;
      if (E !== l) {
        if (!b) return a();
        E
          ? a(!1, E)
          : (o = setTimeout(() => {
              a(!1, 1e-7);
            }, 1e3));
      }
      (E === 1 && !Wo(u, e.getBoundingClientRect()) && a(), (b = !1));
    }
    try {
      n = new IntersectionObserver(S, { ...C, root: r.ownerDocument });
    } catch {
      n = new IntersectionObserver(S, C);
    }
    n.observe(e);
  }
  return (a(!0), i);
}
function pc(e, t, n, o) {
  o === void 0 && (o = {});
  const {
      ancestorScroll: r = !0,
      ancestorResize: i = !0,
      elementResize: a = typeof ResizeObserver == "function",
      layoutShift: c = typeof IntersectionObserver == "function",
      animationFrame: l = !1,
    } = o,
    u = Pn(e),
    d = r || i ? [...(u ? Je(u) : []), ...Je(t)] : [];
  d.forEach((y) => {
    (r && y.addEventListener("scroll", n, { passive: !0 }), i && y.addEventListener("resize", n));
  });
  const f = u && c ? fc(u, n) : null;
  let h = -1,
    v = null;
  a &&
    ((v = new ResizeObserver((y) => {
      let [x] = y;
      (x &&
        x.target === u &&
        v &&
        (v.unobserve(t),
        cancelAnimationFrame(h),
        (h = requestAnimationFrame(() => {
          var C;
          (C = v) == null || C.observe(t);
        }))),
        n());
    })),
    u && !l && v.observe(u),
    v.observe(t));
  let w,
    m = l ? Ne(e) : null;
  l && g();
  function g() {
    const y = Ne(e);
    (m && !Wo(m, y) && n(), (m = y), (w = requestAnimationFrame(g)));
  }
  return (
    n(),
    () => {
      var y;
      (d.forEach((x) => {
        (r && x.removeEventListener("scroll", n), i && x.removeEventListener("resize", n));
      }),
        f == null || f(),
        (y = v) == null || y.disconnect(),
        (v = null),
        l && cancelAnimationFrame(w));
    }
  );
}
const mc = Fa,
  hc = $a,
  vc = ja,
  gc = Wa,
  xc = La,
  co = Da,
  wc = Ba,
  yc = (e, t, n) => {
    const o = new Map(),
      r = { platform: dc, ...n },
      i = { ...r.platform, _c: o };
    return Oa(e, t, { ...r, platform: i });
  };
var Cc = typeof document < "u",
  bc = function () {},
  ht = Cc ? s.useLayoutEffect : bc;
function Ct(e, t) {
  if (e === t) return !0;
  if (typeof e != typeof t) return !1;
  if (typeof e == "function" && e.toString() === t.toString()) return !0;
  let n, o, r;
  if (e && t && typeof e == "object") {
    if (Array.isArray(e)) {
      if (((n = e.length), n !== t.length)) return !1;
      for (o = n; o-- !== 0;) if (!Ct(e[o], t[o])) return !1;
      return !0;
    }
    if (((r = Object.keys(e)), (n = r.length), n !== Object.keys(t).length)) return !1;
    for (o = n; o-- !== 0;) if (!{}.hasOwnProperty.call(t, r[o])) return !1;
    for (o = n; o-- !== 0;) {
      const i = r[o];
      if (!(i === "_owner" && e.$$typeof) && !Ct(e[i], t[i])) return !1;
    }
    return !0;
  }
  return e !== e && t !== t;
}
function Vo(e) {
  return typeof window > "u" ? 1 : (e.ownerDocument.defaultView || window).devicePixelRatio || 1;
}
function lo(e, t) {
  const n = Vo(e);
  return Math.round(t * n) / n;
}
function Qt(e) {
  const t = s.useRef(e);
  return (
    ht(() => {
      t.current = e;
    }),
    t
  );
}
function Sc(e) {
  e === void 0 && (e = {});
  const {
      placement: t = "bottom",
      strategy: n = "absolute",
      middleware: o = [],
      platform: r,
      elements: { reference: i, floating: a } = {},
      transform: c = !0,
      whileElementsMounted: l,
      open: u,
    } = e,
    [d, f] = s.useState({ x: 0, y: 0, strategy: n, placement: t, middlewareData: {}, isPositioned: !1 }),
    [h, v] = s.useState(o);
  Ct(h, o) || v(o);
  const [w, m] = s.useState(null),
    [g, y] = s.useState(null),
    x = s.useCallback((_) => {
      _ !== M.current && ((M.current = _), m(_));
    }, []),
    C = s.useCallback((_) => {
      _ !== E.current && ((E.current = _), y(_));
    }, []),
    b = i || w,
    S = a || g,
    M = s.useRef(null),
    E = s.useRef(null),
    A = s.useRef(d),
    O = l != null,
    N = Qt(l),
    F = Qt(r),
    $ = Qt(u),
    L = s.useCallback(() => {
      if (!M.current || !E.current) return;
      const _ = { placement: t, strategy: n, middleware: h };
      (F.current && (_.platform = F.current),
        yc(M.current, E.current, _).then((R) => {
          const K = { ...R, isPositioned: $.current !== !1 };
          j.current &&
            !Ct(A.current, K) &&
            ((A.current = K),
            Mt.flushSync(() => {
              f(K);
            }));
        }));
    }, [h, t, n, F, $]);
  ht(() => {
    u === !1 && A.current.isPositioned && ((A.current.isPositioned = !1), f((_) => ({ ..._, isPositioned: !1 })));
  }, [u]);
  const j = s.useRef(!1);
  (ht(
    () => (
      (j.current = !0),
      () => {
        j.current = !1;
      }
    ),
    [],
  ),
    ht(() => {
      if ((b && (M.current = b), S && (E.current = S), b && S)) {
        if (N.current) return N.current(b, S, L);
        L();
      }
    }, [b, S, L, N, O]));
  const G = s.useMemo(() => ({ reference: M, floating: E, setReference: x, setFloating: C }), [x, C]),
    T = s.useMemo(() => ({ reference: b, floating: S }), [b, S]),
    k = s.useMemo(() => {
      const _ = { position: n, left: 0, top: 0 };
      if (!T.floating) return _;
      const R = lo(T.floating, d.x),
        K = lo(T.floating, d.y);
      return c
        ? {
            ..._,
            transform: "translate(" + R + "px, " + K + "px)",
            ...(Vo(T.floating) >= 1.5 && { willChange: "transform" }),
          }
        : { position: n, left: R, top: K };
    }, [n, c, T.floating, d.x, d.y]);
  return s.useMemo(() => ({ ...d, update: L, refs: G, elements: T, floatingStyles: k }), [d, L, G, T, k]);
}
const Ec = (e) => {
    function t(n) {
      return {}.hasOwnProperty.call(n, "current");
    }
    return {
      name: "arrow",
      options: e,
      fn(n) {
        const { element: o, padding: r } = typeof e == "function" ? e(n) : e;
        return o && t(o)
          ? o.current != null
            ? co({ element: o.current, padding: r }).fn(n)
            : {}
          : o
            ? co({ element: o, padding: r }).fn(n)
            : {};
      },
    };
  },
  Rc = (e, t) => ({ ...mc(e), options: [e, t] }),
  Pc = (e, t) => ({ ...hc(e), options: [e, t] }),
  Mc = (e, t) => ({ ...wc(e), options: [e, t] }),
  Ac = (e, t) => ({ ...vc(e), options: [e, t] }),
  _c = (e, t) => ({ ...gc(e), options: [e, t] }),
  Ic = (e, t) => ({ ...xc(e), options: [e, t] }),
  Tc = (e, t) => ({ ...Ec(e), options: [e, t] });
var Nc = "Arrow",
  Ho = s.forwardRef((e, t) => {
    const { children: n, width: o = 10, height: r = 5, ...i } = e;
    return p.jsx(D.svg, {
      ...i,
      ref: t,
      width: o,
      height: r,
      viewBox: "0 0 30 10",
      preserveAspectRatio: "none",
      children: e.asChild ? n : p.jsx("polygon", { points: "0,0 30,0 15,10" }),
    });
  });
Ho.displayName = Nc;
var Oc = Ho;
function Dc(e) {
  const [t, n] = s.useState(void 0);
  return (
    Z(() => {
      if (e) {
        n({ width: e.offsetWidth, height: e.offsetHeight });
        const o = new ResizeObserver((r) => {
          if (!Array.isArray(r) || !r.length) return;
          const i = r[0];
          let a, c;
          if ("borderBoxSize" in i) {
            const l = i.borderBoxSize,
              u = Array.isArray(l) ? l[0] : l;
            ((a = u.inlineSize), (c = u.blockSize));
          } else ((a = e.offsetWidth), (c = e.offsetHeight));
          n({ width: a, height: c });
        });
        return (o.observe(e, { box: "border-box" }), () => o.unobserve(e));
      } else n(void 0);
    }, [e]),
    t
  );
}
var Mn = "Popper",
  [Uo, jt] = xe(Mn),
  [jc, Go] = Uo(Mn),
  Ko = (e) => {
    const { __scopePopper: t, children: n } = e,
      [o, r] = s.useState(null);
    return p.jsx(jc, { scope: t, anchor: o, onAnchorChange: r, children: n });
  };
Ko.displayName = Mn;
var zo = "PopperAnchor",
  Yo = s.forwardRef((e, t) => {
    const { __scopePopper: n, virtualRef: o, ...r } = e,
      i = Go(zo, n),
      a = s.useRef(null),
      c = W(t, a),
      l = s.useRef(null);
    return (
      s.useEffect(() => {
        const u = l.current;
        ((l.current = (o == null ? void 0 : o.current) || a.current), u !== l.current && i.onAnchorChange(l.current));
      }),
      o ? null : p.jsx(D.div, { ...r, ref: c })
    );
  });
Yo.displayName = zo;
var An = "PopperContent",
  [Lc, kc] = Uo(An),
  Xo = s.forwardRef((e, t) => {
    var I, V, z, B, H, U;
    const {
        __scopePopper: n,
        side: o = "bottom",
        sideOffset: r = 0,
        align: i = "center",
        alignOffset: a = 0,
        arrowPadding: c = 0,
        avoidCollisions: l = !0,
        collisionBoundary: u = [],
        collisionPadding: d = 0,
        sticky: f = "partial",
        hideWhenDetached: h = !1,
        updatePositionStrategy: v = "optimized",
        onPlaced: w,
        ...m
      } = e,
      g = Go(An, n),
      [y, x] = s.useState(null),
      C = W(t, (te) => x(te)),
      [b, S] = s.useState(null),
      M = Dc(b),
      E = (M == null ? void 0 : M.width) ?? 0,
      A = (M == null ? void 0 : M.height) ?? 0,
      O = o + (i !== "center" ? "-" + i : ""),
      N = typeof d == "number" ? d : { top: 0, right: 0, bottom: 0, left: 0, ...d },
      F = Array.isArray(u) ? u : [u],
      $ = F.length > 0,
      L = { padding: N, boundary: F.filter($c), altBoundary: $ },
      {
        refs: j,
        floatingStyles: G,
        placement: T,
        isPositioned: k,
        middlewareData: _,
      } = Sc({
        strategy: "fixed",
        placement: O,
        whileElementsMounted: (...te) => pc(...te, { animationFrame: v === "always" }),
        elements: { reference: g.anchor },
        middleware: [
          Rc({ mainAxis: r + A, alignmentAxis: a }),
          l && Pc({ mainAxis: !0, crossAxis: !1, limiter: f === "partial" ? Mc() : void 0, ...L }),
          l && Ac({ ...L }),
          _c({
            ...L,
            apply: ({ elements: te, rects: pe, availableWidth: ze, availableHeight: Ye }) => {
              const { width: Xe, height: ks } = pe.reference,
                at = te.floating.style;
              (at.setProperty("--radix-popper-available-width", `${ze}px`),
                at.setProperty("--radix-popper-available-height", `${Ye}px`),
                at.setProperty("--radix-popper-anchor-width", `${Xe}px`),
                at.setProperty("--radix-popper-anchor-height", `${ks}px`));
            },
          }),
          b && Tc({ element: b, padding: c }),
          Bc({ arrowWidth: E, arrowHeight: A }),
          h && Ic({ strategy: "referenceHidden", ...L }),
        ],
      }),
      [R, K] = Qo(T),
      Y = ce(w);
    Z(() => {
      k && (Y == null || Y());
    }, [k, Y]);
    const J = (I = _.arrow) == null ? void 0 : I.x,
      ye = (V = _.arrow) == null ? void 0 : V.y,
      re = ((z = _.arrow) == null ? void 0 : z.centerOffset) !== 0,
      [Ce, ee] = s.useState();
    return (
      Z(() => {
        y && ee(window.getComputedStyle(y).zIndex);
      }, [y]),
      p.jsx("div", {
        ref: j.setFloating,
        "data-radix-popper-content-wrapper": "",
        style: {
          ...G,
          transform: k ? G.transform : "translate(0, -200%)",
          minWidth: "max-content",
          zIndex: Ce,
          "--radix-popper-transform-origin": [
            (B = _.transformOrigin) == null ? void 0 : B.x,
            (H = _.transformOrigin) == null ? void 0 : H.y,
          ].join(" "),
          ...(((U = _.hide) == null ? void 0 : U.referenceHidden) && { visibility: "hidden", pointerEvents: "none" }),
        },
        dir: e.dir,
        children: p.jsx(Lc, {
          scope: n,
          placedSide: R,
          onArrowChange: S,
          arrowX: J,
          arrowY: ye,
          shouldHideArrow: re,
          children: p.jsx(D.div, {
            "data-side": R,
            "data-align": K,
            ...m,
            ref: C,
            style: { ...m.style, animation: k ? void 0 : "none" },
          }),
        }),
      })
    );
  });
Xo.displayName = An;
var Zo = "PopperArrow",
  Fc = { top: "bottom", right: "left", bottom: "top", left: "right" },
  qo = s.forwardRef(function (t, n) {
    const { __scopePopper: o, ...r } = t,
      i = kc(Zo, o),
      a = Fc[i.placedSide];
    return p.jsx("span", {
      ref: i.onArrowChange,
      style: {
        position: "absolute",
        left: i.arrowX,
        top: i.arrowY,
        [a]: 0,
        transformOrigin: { top: "", right: "0 0", bottom: "center 0", left: "100% 0" }[i.placedSide],
        transform: {
          top: "translateY(100%)",
          right: "translateY(50%) rotate(90deg) translateX(-50%)",
          bottom: "rotate(180deg)",
          left: "translateY(50%) rotate(-90deg) translateX(50%)",
        }[i.placedSide],
        visibility: i.shouldHideArrow ? "hidden" : void 0,
      },
      children: p.jsx(Oc, { ...r, ref: n, style: { ...r.style, display: "block" } }),
    });
  });
qo.displayName = Zo;
function $c(e) {
  return e !== null;
}
var Bc = (e) => ({
  name: "transformOrigin",
  options: e,
  fn(t) {
    var g, y, x;
    const { placement: n, rects: o, middlewareData: r } = t,
      a = ((g = r.arrow) == null ? void 0 : g.centerOffset) !== 0,
      c = a ? 0 : e.arrowWidth,
      l = a ? 0 : e.arrowHeight,
      [u, d] = Qo(n),
      f = { start: "0%", center: "50%", end: "100%" }[d],
      h = (((y = r.arrow) == null ? void 0 : y.x) ?? 0) + c / 2,
      v = (((x = r.arrow) == null ? void 0 : x.y) ?? 0) + l / 2;
    let w = "",
      m = "";
    return (
      u === "bottom"
        ? ((w = a ? f : `${h}px`), (m = `${-l}px`))
        : u === "top"
          ? ((w = a ? f : `${h}px`), (m = `${o.floating.height + l}px`))
          : u === "right"
            ? ((w = `${-l}px`), (m = a ? f : `${v}px`))
            : u === "left" && ((w = `${o.floating.width + l}px`), (m = a ? f : `${v}px`)),
      { data: { x: w, y: m } }
    );
  },
});
function Qo(e) {
  const [t, n = "center"] = e.split("-");
  return [t, n];
}
var Jo = Ko,
  er = Yo,
  tr = Xo,
  nr = qo,
  Jt = "focusScope.autoFocusOnMount",
  en = "focusScope.autoFocusOnUnmount",
  uo = { bubbles: !1, cancelable: !0 },
  Wc = "FocusScope",
  Lt = s.forwardRef((e, t) => {
    const { loop: n = !1, trapped: o = !1, onMountAutoFocus: r, onUnmountAutoFocus: i, ...a } = e,
      [c, l] = s.useState(null),
      u = ce(r),
      d = ce(i),
      f = s.useRef(null),
      h = W(t, (m) => l(m)),
      v = s.useRef({
        paused: !1,
        pause() {
          this.paused = !0;
        },
        resume() {
          this.paused = !1;
        },
      }).current;
    (s.useEffect(() => {
      if (o) {
        let m = function (C) {
            if (v.paused || !c) return;
            const b = C.target;
            c.contains(b) ? (f.current = b) : Re(f.current, { select: !0 });
          },
          g = function (C) {
            if (v.paused || !c) return;
            const b = C.relatedTarget;
            b !== null && (c.contains(b) || Re(f.current, { select: !0 }));
          },
          y = function (C) {
            if (document.activeElement === document.body) for (const S of C) S.removedNodes.length > 0 && Re(c);
          };
        (document.addEventListener("focusin", m), document.addEventListener("focusout", g));
        const x = new MutationObserver(y);
        return (
          c && x.observe(c, { childList: !0, subtree: !0 }),
          () => {
            (document.removeEventListener("focusin", m), document.removeEventListener("focusout", g), x.disconnect());
          }
        );
      }
    }, [o, c, v.paused]),
      s.useEffect(() => {
        if (c) {
          po.add(v);
          const m = document.activeElement;
          if (!c.contains(m)) {
            const y = new CustomEvent(Jt, uo);
            (c.addEventListener(Jt, u),
              c.dispatchEvent(y),
              y.defaultPrevented || (Vc(zc(or(c)), { select: !0 }), document.activeElement === m && Re(c)));
          }
          return () => {
            (c.removeEventListener(Jt, u),
              setTimeout(() => {
                const y = new CustomEvent(en, uo);
                (c.addEventListener(en, d),
                  c.dispatchEvent(y),
                  y.defaultPrevented || Re(m ?? document.body, { select: !0 }),
                  c.removeEventListener(en, d),
                  po.remove(v));
              }, 0));
          };
        }
      }, [c, u, d, v]));
    const w = s.useCallback(
      (m) => {
        if ((!n && !o) || v.paused) return;
        const g = m.key === "Tab" && !m.altKey && !m.ctrlKey && !m.metaKey,
          y = document.activeElement;
        if (g && y) {
          const x = m.currentTarget,
            [C, b] = Hc(x);
          C && b
            ? !m.shiftKey && y === b
              ? (m.preventDefault(), n && Re(C, { select: !0 }))
              : m.shiftKey && y === C && (m.preventDefault(), n && Re(b, { select: !0 }))
            : y === x && m.preventDefault();
        }
      },
      [n, o, v.paused],
    );
    return p.jsx(D.div, { tabIndex: -1, ...a, ref: h, onKeyDown: w });
  });
Lt.displayName = Wc;
function Vc(e, { select: t = !1 } = {}) {
  const n = document.activeElement;
  for (const o of e) if ((Re(o, { select: t }), document.activeElement !== n)) return;
}
function Hc(e) {
  const t = or(e),
    n = fo(t, e),
    o = fo(t.reverse(), e);
  return [n, o];
}
function or(e) {
  const t = [],
    n = document.createTreeWalker(e, NodeFilter.SHOW_ELEMENT, {
      acceptNode: (o) => {
        const r = o.tagName === "INPUT" && o.type === "hidden";
        return o.disabled || o.hidden || r
          ? NodeFilter.FILTER_SKIP
          : o.tabIndex >= 0
            ? NodeFilter.FILTER_ACCEPT
            : NodeFilter.FILTER_SKIP;
      },
    });
  for (; n.nextNode();) t.push(n.currentNode);
  return t;
}
function fo(e, t) {
  for (const n of e) if (!Uc(n, { upTo: t })) return n;
}
function Uc(e, { upTo: t }) {
  if (getComputedStyle(e).visibility === "hidden") return !0;
  for (; e;) {
    if (t !== void 0 && e === t) return !1;
    if (getComputedStyle(e).display === "none") return !0;
    e = e.parentElement;
  }
  return !1;
}
function Gc(e) {
  return e instanceof HTMLInputElement && "select" in e;
}
function Re(e, { select: t = !1 } = {}) {
  if (e && e.focus) {
    const n = document.activeElement;
    (e.focus({ preventScroll: !0 }), e !== n && Gc(e) && t && e.select());
  }
}
var po = Kc();
function Kc() {
  let e = [];
  return {
    add(t) {
      const n = e[0];
      (t !== n && (n == null || n.pause()), (e = mo(e, t)), e.unshift(t));
    },
    remove(t) {
      var n;
      ((e = mo(e, t)), (n = e[0]) == null || n.resume());
    },
  };
}
function mo(e, t) {
  const n = [...e],
    o = n.indexOf(t);
  return (o !== -1 && n.splice(o, 1), n);
}
function zc(e) {
  return e.filter((t) => t.tagName !== "A");
}
var tn = 0;
function _n() {
  s.useEffect(() => {
    const e = document.querySelectorAll("[data-radix-focus-guard]");
    return (
      document.body.insertAdjacentElement("afterbegin", e[0] ?? ho()),
      document.body.insertAdjacentElement("beforeend", e[1] ?? ho()),
      tn++,
      () => {
        (tn === 1 && document.querySelectorAll("[data-radix-focus-guard]").forEach((t) => t.remove()), tn--);
      }
    );
  }, []);
}
function ho() {
  const e = document.createElement("span");
  return (
    e.setAttribute("data-radix-focus-guard", ""),
    (e.tabIndex = 0),
    (e.style.outline = "none"),
    (e.style.opacity = "0"),
    (e.style.position = "fixed"),
    (e.style.pointerEvents = "none"),
    e
  );
}
var me = function () {
  return (
    (me =
      Object.assign ||
      function (t) {
        for (var n, o = 1, r = arguments.length; o < r; o++) {
          n = arguments[o];
          for (var i in n) Object.prototype.hasOwnProperty.call(n, i) && (t[i] = n[i]);
        }
        return t;
      }),
    me.apply(this, arguments)
  );
};
function rr(e, t) {
  var n = {};
  for (var o in e) Object.prototype.hasOwnProperty.call(e, o) && t.indexOf(o) < 0 && (n[o] = e[o]);
  if (e != null && typeof Object.getOwnPropertySymbols == "function")
    for (var r = 0, o = Object.getOwnPropertySymbols(e); r < o.length; r++)
      t.indexOf(o[r]) < 0 && Object.prototype.propertyIsEnumerable.call(e, o[r]) && (n[o[r]] = e[o[r]]);
  return n;
}
function Yc(e, t, n) {
  if (n || arguments.length === 2)
    for (var o = 0, r = t.length, i; o < r; o++)
      (i || !(o in t)) && (i || (i = Array.prototype.slice.call(t, 0, o)), (i[o] = t[o]));
  return e.concat(i || Array.prototype.slice.call(t));
}
var vt = "right-scroll-bar-position",
  gt = "width-before-scroll-bar",
  Xc = "with-scroll-bars-hidden",
  Zc = "--removed-body-scroll-bar-size";
function nn(e, t) {
  return (typeof e == "function" ? e(t) : e && (e.current = t), e);
}
function qc(e, t) {
  var n = s.useState(function () {
    return {
      value: e,
      callback: t,
      facade: {
        get current() {
          return n.value;
        },
        set current(o) {
          var r = n.value;
          r !== o && ((n.value = o), n.callback(o, r));
        },
      },
    };
  })[0];
  return ((n.callback = t), n.facade);
}
var Qc = typeof window < "u" ? s.useLayoutEffect : s.useEffect,
  vo = new WeakMap();
function Jc(e, t) {
  var n = qc(null, function (o) {
    return e.forEach(function (r) {
      return nn(r, o);
    });
  });
  return (
    Qc(
      function () {
        var o = vo.get(n);
        if (o) {
          var r = new Set(o),
            i = new Set(e),
            a = n.current;
          (r.forEach(function (c) {
            i.has(c) || nn(c, null);
          }),
            i.forEach(function (c) {
              r.has(c) || nn(c, a);
            }));
        }
        vo.set(n, e);
      },
      [e],
    ),
    n
  );
}
function el(e) {
  return e;
}
function tl(e, t) {
  t === void 0 && (t = el);
  var n = [],
    o = !1,
    r = {
      read: function () {
        if (o)
          throw new Error(
            "Sidecar: could not `read` from an `assigned` medium. `read` could be used only with `useMedium`.",
          );
        return n.length ? n[n.length - 1] : e;
      },
      useMedium: function (i) {
        var a = t(i, o);
        return (
          n.push(a),
          function () {
            n = n.filter(function (c) {
              return c !== a;
            });
          }
        );
      },
      assignSyncMedium: function (i) {
        for (o = !0; n.length;) {
          var a = n;
          ((n = []), a.forEach(i));
        }
        n = {
          push: function (c) {
            return i(c);
          },
          filter: function () {
            return n;
          },
        };
      },
      assignMedium: function (i) {
        o = !0;
        var a = [];
        if (n.length) {
          var c = n;
          ((n = []), c.forEach(i), (a = n));
        }
        var l = function () {
            var d = a;
            ((a = []), d.forEach(i));
          },
          u = function () {
            return Promise.resolve().then(l);
          };
        (u(),
          (n = {
            push: function (d) {
              (a.push(d), u());
            },
            filter: function (d) {
              return ((a = a.filter(d)), n);
            },
          }));
      },
    };
  return r;
}
function nl(e) {
  e === void 0 && (e = {});
  var t = tl(null);
  return ((t.options = me({ async: !0, ssr: !1 }, e)), t);
}
var ir = function (e) {
  var t = e.sideCar,
    n = rr(e, ["sideCar"]);
  if (!t) throw new Error("Sidecar: please provide `sideCar` property to import the right car");
  var o = t.read();
  if (!o) throw new Error("Sidecar medium not found");
  return s.createElement(o, me({}, n));
};
ir.isSideCarExport = !0;
function ol(e, t) {
  return (e.useMedium(t), ir);
}
var sr = nl(),
  on = function () {},
  kt = s.forwardRef(function (e, t) {
    var n = s.useRef(null),
      o = s.useState({ onScrollCapture: on, onWheelCapture: on, onTouchMoveCapture: on }),
      r = o[0],
      i = o[1],
      a = e.forwardProps,
      c = e.children,
      l = e.className,
      u = e.removeScrollBar,
      d = e.enabled,
      f = e.shards,
      h = e.sideCar,
      v = e.noRelative,
      w = e.noIsolation,
      m = e.inert,
      g = e.allowPinchZoom,
      y = e.as,
      x = y === void 0 ? "div" : y,
      C = e.gapMode,
      b = rr(e, [
        "forwardProps",
        "children",
        "className",
        "removeScrollBar",
        "enabled",
        "shards",
        "sideCar",
        "noRelative",
        "noIsolation",
        "inert",
        "allowPinchZoom",
        "as",
        "gapMode",
      ]),
      S = h,
      M = Jc([n, t]),
      E = me(me({}, b), r);
    return s.createElement(
      s.Fragment,
      null,
      d &&
        s.createElement(S, {
          sideCar: sr,
          removeScrollBar: u,
          shards: f,
          noRelative: v,
          noIsolation: w,
          inert: m,
          setCallbacks: i,
          allowPinchZoom: !!g,
          lockRef: n,
          gapMode: C,
        }),
      a
        ? s.cloneElement(s.Children.only(c), me(me({}, E), { ref: M }))
        : s.createElement(x, me({}, E, { className: l, ref: M }), c),
    );
  });
kt.defaultProps = { enabled: !0, removeScrollBar: !0, inert: !1 };
kt.classNames = { fullWidth: gt, zeroRight: vt };
var rl = function () {
  if (typeof __webpack_nonce__ < "u") return __webpack_nonce__;
};
function il() {
  if (!document) return null;
  var e = document.createElement("style");
  e.type = "text/css";
  var t = rl();
  return (t && e.setAttribute("nonce", t), e);
}
function sl(e, t) {
  e.styleSheet ? (e.styleSheet.cssText = t) : e.appendChild(document.createTextNode(t));
}
function al(e) {
  var t = document.head || document.getElementsByTagName("head")[0];
  t.appendChild(e);
}
var cl = function () {
    var e = 0,
      t = null;
    return {
      add: function (n) {
        (e == 0 && (t = il()) && (sl(t, n), al(t)), e++);
      },
      remove: function () {
        (e--, !e && t && (t.parentNode && t.parentNode.removeChild(t), (t = null)));
      },
    };
  },
  ll = function () {
    var e = cl();
    return function (t, n) {
      s.useEffect(
        function () {
          return (
            e.add(t),
            function () {
              e.remove();
            }
          );
        },
        [t && n],
      );
    };
  },
  ar = function () {
    var e = ll(),
      t = function (n) {
        var o = n.styles,
          r = n.dynamic;
        return (e(o, r), null);
      };
    return t;
  },
  ul = { left: 0, top: 0, right: 0, gap: 0 },
  rn = function (e) {
    return parseInt(e || "", 10) || 0;
  },
  dl = function (e) {
    var t = window.getComputedStyle(document.body),
      n = t[e === "padding" ? "paddingLeft" : "marginLeft"],
      o = t[e === "padding" ? "paddingTop" : "marginTop"],
      r = t[e === "padding" ? "paddingRight" : "marginRight"];
    return [rn(n), rn(o), rn(r)];
  },
  fl = function (e) {
    if ((e === void 0 && (e = "margin"), typeof window > "u")) return ul;
    var t = dl(e),
      n = document.documentElement.clientWidth,
      o = window.innerWidth;
    return { left: t[0], top: t[1], right: t[2], gap: Math.max(0, o - n + t[2] - t[0]) };
  },
  pl = ar(),
  Ve = "data-scroll-locked",
  ml = function (e, t, n, o) {
    var r = e.left,
      i = e.top,
      a = e.right,
      c = e.gap;
    return (
      n === void 0 && (n = "margin"),
      `
  .`
        .concat(
          Xc,
          ` {
   overflow: hidden `,
        )
        .concat(
          o,
          `;
   padding-right: `,
        )
        .concat(c, "px ")
        .concat(
          o,
          `;
  }
  body[`,
        )
        .concat(
          Ve,
          `] {
    overflow: hidden `,
        )
        .concat(
          o,
          `;
    overscroll-behavior: contain;
    `,
        )
        .concat(
          [
            t && "position: relative ".concat(o, ";"),
            n === "margin" &&
              `
    padding-left: `
                .concat(
                  r,
                  `px;
    padding-top: `,
                )
                .concat(
                  i,
                  `px;
    padding-right: `,
                )
                .concat(
                  a,
                  `px;
    margin-left:0;
    margin-top:0;
    margin-right: `,
                )
                .concat(c, "px ")
                .concat(
                  o,
                  `;
    `,
                ),
            n === "padding" && "padding-right: ".concat(c, "px ").concat(o, ";"),
          ]
            .filter(Boolean)
            .join(""),
          `
  }
  
  .`,
        )
        .concat(
          vt,
          ` {
    right: `,
        )
        .concat(c, "px ")
        .concat(
          o,
          `;
  }
  
  .`,
        )
        .concat(
          gt,
          ` {
    margin-right: `,
        )
        .concat(c, "px ")
        .concat(
          o,
          `;
  }
  
  .`,
        )
        .concat(vt, " .")
        .concat(
          vt,
          ` {
    right: 0 `,
        )
        .concat(
          o,
          `;
  }
  
  .`,
        )
        .concat(gt, " .")
        .concat(
          gt,
          ` {
    margin-right: 0 `,
        )
        .concat(
          o,
          `;
  }
  
  body[`,
        )
        .concat(
          Ve,
          `] {
    `,
        )
        .concat(Zc, ": ")
        .concat(
          c,
          `px;
  }
`,
        )
    );
  },
  go = function () {
    var e = parseInt(document.body.getAttribute(Ve) || "0", 10);
    return isFinite(e) ? e : 0;
  },
  hl = function () {
    s.useEffect(function () {
      return (
        document.body.setAttribute(Ve, (go() + 1).toString()),
        function () {
          var e = go() - 1;
          e <= 0 ? document.body.removeAttribute(Ve) : document.body.setAttribute(Ve, e.toString());
        }
      );
    }, []);
  },
  vl = function (e) {
    var t = e.noRelative,
      n = e.noImportant,
      o = e.gapMode,
      r = o === void 0 ? "margin" : o;
    hl();
    var i = s.useMemo(
      function () {
        return fl(r);
      },
      [r],
    );
    return s.createElement(pl, { styles: ml(i, !t, r, n ? "" : "!important") });
  },
  fn = !1;
if (typeof window < "u")
  try {
    var ut = Object.defineProperty({}, "passive", {
      get: function () {
        return ((fn = !0), !0);
      },
    });
    (window.addEventListener("test", ut, ut), window.removeEventListener("test", ut, ut));
  } catch {
    fn = !1;
  }
var Fe = fn ? { passive: !1 } : !1,
  gl = function (e) {
    return e.tagName === "TEXTAREA";
  },
  cr = function (e, t) {
    if (!(e instanceof Element)) return !1;
    var n = window.getComputedStyle(e);
    return n[t] !== "hidden" && !(n.overflowY === n.overflowX && !gl(e) && n[t] === "visible");
  },
  xl = function (e) {
    return cr(e, "overflowY");
  },
  wl = function (e) {
    return cr(e, "overflowX");
  },
  xo = function (e, t) {
    var n = t.ownerDocument,
      o = t;
    do {
      typeof ShadowRoot < "u" && o instanceof ShadowRoot && (o = o.host);
      var r = lr(e, o);
      if (r) {
        var i = ur(e, o),
          a = i[1],
          c = i[2];
        if (a > c) return !0;
      }
      o = o.parentNode;
    } while (o && o !== n.body);
    return !1;
  },
  yl = function (e) {
    var t = e.scrollTop,
      n = e.scrollHeight,
      o = e.clientHeight;
    return [t, n, o];
  },
  Cl = function (e) {
    var t = e.scrollLeft,
      n = e.scrollWidth,
      o = e.clientWidth;
    return [t, n, o];
  },
  lr = function (e, t) {
    return e === "v" ? xl(t) : wl(t);
  },
  ur = function (e, t) {
    return e === "v" ? yl(t) : Cl(t);
  },
  bl = function (e, t) {
    return e === "h" && t === "rtl" ? -1 : 1;
  },
  Sl = function (e, t, n, o, r) {
    var i = bl(e, window.getComputedStyle(t).direction),
      a = i * o,
      c = n.target,
      l = t.contains(c),
      u = !1,
      d = a > 0,
      f = 0,
      h = 0;
    do {
      if (!c) break;
      var v = ur(e, c),
        w = v[0],
        m = v[1],
        g = v[2],
        y = m - g - i * w;
      (w || y) && lr(e, c) && ((f += y), (h += w));
      var x = c.parentNode;
      c = x && x.nodeType === Node.DOCUMENT_FRAGMENT_NODE ? x.host : x;
    } while ((!l && c !== document.body) || (l && (t.contains(c) || t === c)));
    return (((d && Math.abs(f) < 1) || (!d && Math.abs(h) < 1)) && (u = !0), u);
  },
  dt = function (e) {
    return "changedTouches" in e ? [e.changedTouches[0].clientX, e.changedTouches[0].clientY] : [0, 0];
  },
  wo = function (e) {
    return [e.deltaX, e.deltaY];
  },
  yo = function (e) {
    return e && "current" in e ? e.current : e;
  },
  El = function (e, t) {
    return e[0] === t[0] && e[1] === t[1];
  },
  Rl = function (e) {
    return `
  .block-interactivity-`
      .concat(
        e,
        ` {pointer-events: none;}
  .allow-interactivity-`,
      )
      .concat(
        e,
        ` {pointer-events: all;}
`,
      );
  },
  Pl = 0,
  $e = [];
function Ml(e) {
  var t = s.useRef([]),
    n = s.useRef([0, 0]),
    o = s.useRef(),
    r = s.useState(Pl++)[0],
    i = s.useState(ar)[0],
    a = s.useRef(e);
  (s.useEffect(
    function () {
      a.current = e;
    },
    [e],
  ),
    s.useEffect(
      function () {
        if (e.inert) {
          document.body.classList.add("block-interactivity-".concat(r));
          var m = Yc([e.lockRef.current], (e.shards || []).map(yo), !0).filter(Boolean);
          return (
            m.forEach(function (g) {
              return g.classList.add("allow-interactivity-".concat(r));
            }),
            function () {
              (document.body.classList.remove("block-interactivity-".concat(r)),
                m.forEach(function (g) {
                  return g.classList.remove("allow-interactivity-".concat(r));
                }));
            }
          );
        }
      },
      [e.inert, e.lockRef.current, e.shards],
    ));
  var c = s.useCallback(function (m, g) {
      if (("touches" in m && m.touches.length === 2) || (m.type === "wheel" && m.ctrlKey))
        return !a.current.allowPinchZoom;
      var y = dt(m),
        x = n.current,
        C = "deltaX" in m ? m.deltaX : x[0] - y[0],
        b = "deltaY" in m ? m.deltaY : x[1] - y[1],
        S,
        M = m.target,
        E = Math.abs(C) > Math.abs(b) ? "h" : "v";
      if ("touches" in m && E === "h" && M.type === "range") return !1;
      var A = xo(E, M);
      if (!A) return !0;
      if ((A ? (S = E) : ((S = E === "v" ? "h" : "v"), (A = xo(E, M))), !A)) return !1;
      if ((!o.current && "changedTouches" in m && (C || b) && (o.current = S), !S)) return !0;
      var O = o.current || S;
      return Sl(O, g, m, O === "h" ? C : b);
    }, []),
    l = s.useCallback(function (m) {
      var g = m;
      if (!(!$e.length || $e[$e.length - 1] !== i)) {
        var y = "deltaY" in g ? wo(g) : dt(g),
          x = t.current.filter(function (S) {
            return S.name === g.type && (S.target === g.target || g.target === S.shadowParent) && El(S.delta, y);
          })[0];
        if (x && x.should) {
          g.cancelable && g.preventDefault();
          return;
        }
        if (!x) {
          var C = (a.current.shards || [])
              .map(yo)
              .filter(Boolean)
              .filter(function (S) {
                return S.contains(g.target);
              }),
            b = C.length > 0 ? c(g, C[0]) : !a.current.noIsolation;
          b && g.cancelable && g.preventDefault();
        }
      }
    }, []),
    u = s.useCallback(function (m, g, y, x) {
      var C = { name: m, delta: g, target: y, should: x, shadowParent: Al(y) };
      (t.current.push(C),
        setTimeout(function () {
          t.current = t.current.filter(function (b) {
            return b !== C;
          });
        }, 1));
    }, []),
    d = s.useCallback(function (m) {
      ((n.current = dt(m)), (o.current = void 0));
    }, []),
    f = s.useCallback(function (m) {
      u(m.type, wo(m), m.target, c(m, e.lockRef.current));
    }, []),
    h = s.useCallback(function (m) {
      u(m.type, dt(m), m.target, c(m, e.lockRef.current));
    }, []);
  s.useEffect(function () {
    return (
      $e.push(i),
      e.setCallbacks({ onScrollCapture: f, onWheelCapture: f, onTouchMoveCapture: h }),
      document.addEventListener("wheel", l, Fe),
      document.addEventListener("touchmove", l, Fe),
      document.addEventListener("touchstart", d, Fe),
      function () {
        (($e = $e.filter(function (m) {
          return m !== i;
        })),
          document.removeEventListener("wheel", l, Fe),
          document.removeEventListener("touchmove", l, Fe),
          document.removeEventListener("touchstart", d, Fe));
      }
    );
  }, []);
  var v = e.removeScrollBar,
    w = e.inert;
  return s.createElement(
    s.Fragment,
    null,
    w ? s.createElement(i, { styles: Rl(r) }) : null,
    v ? s.createElement(vl, { noRelative: e.noRelative, gapMode: e.gapMode }) : null,
  );
}
function Al(e) {
  for (var t = null; e !== null;) (e instanceof ShadowRoot && ((t = e.host), (e = e.host)), (e = e.parentNode));
  return t;
}
const _l = ol(sr, Ml);
var Ft = s.forwardRef(function (e, t) {
  return s.createElement(kt, me({}, e, { ref: t, sideCar: _l }));
});
Ft.classNames = kt.classNames;
var Il = function (e) {
    if (typeof document > "u") return null;
    var t = Array.isArray(e) ? e[0] : e;
    return t.ownerDocument.body;
  },
  Be = new WeakMap(),
  ft = new WeakMap(),
  pt = {},
  sn = 0,
  dr = function (e) {
    return e && (e.host || dr(e.parentNode));
  },
  Tl = function (e, t) {
    return t
      .map(function (n) {
        if (e.contains(n)) return n;
        var o = dr(n);
        return o && e.contains(o)
          ? o
          : (console.error("aria-hidden", n, "in not contained inside", e, ". Doing nothing"), null);
      })
      .filter(function (n) {
        return !!n;
      });
  },
  Nl = function (e, t, n, o) {
    var r = Tl(t, Array.isArray(e) ? e : [e]);
    pt[n] || (pt[n] = new WeakMap());
    var i = pt[n],
      a = [],
      c = new Set(),
      l = new Set(r),
      u = function (f) {
        !f || c.has(f) || (c.add(f), u(f.parentNode));
      };
    r.forEach(u);
    var d = function (f) {
      !f ||
        l.has(f) ||
        Array.prototype.forEach.call(f.children, function (h) {
          if (c.has(h)) d(h);
          else
            try {
              var v = h.getAttribute(o),
                w = v !== null && v !== "false",
                m = (Be.get(h) || 0) + 1,
                g = (i.get(h) || 0) + 1;
              (Be.set(h, m),
                i.set(h, g),
                a.push(h),
                m === 1 && w && ft.set(h, !0),
                g === 1 && h.setAttribute(n, "true"),
                w || h.setAttribute(o, "true"));
            } catch (y) {
              console.error("aria-hidden: cannot operate on ", h, y);
            }
        });
    };
    return (
      d(t),
      c.clear(),
      sn++,
      function () {
        (a.forEach(function (f) {
          var h = Be.get(f) - 1,
            v = i.get(f) - 1;
          (Be.set(f, h),
            i.set(f, v),
            h || (ft.has(f) || f.removeAttribute(o), ft.delete(f)),
            v || f.removeAttribute(n));
        }),
          sn--,
          sn || ((Be = new WeakMap()), (Be = new WeakMap()), (ft = new WeakMap()), (pt = {})));
      }
    );
  },
  In = function (e, t, n) {
    n === void 0 && (n = "data-aria-hidden");
    var o = Array.from(Array.isArray(e) ? e : [e]),
      r = Il(e);
    return r
      ? (o.push.apply(o, Array.from(r.querySelectorAll("[aria-live], script"))), Nl(o, r, n, "aria-hidden"))
      : function () {
          return null;
        };
  };
function Ol(e) {
  const t = Dl(e),
    n = s.forwardRef((o, r) => {
      const { children: i, ...a } = o,
        c = s.Children.toArray(i),
        l = c.find(Ll);
      if (l) {
        const u = l.props.children,
          d = c.map((f) =>
            f === l
              ? s.Children.count(u) > 1
                ? s.Children.only(null)
                : s.isValidElement(u)
                  ? u.props.children
                  : null
              : f,
          );
        return p.jsx(t, { ...a, ref: r, children: s.isValidElement(u) ? s.cloneElement(u, void 0, d) : null });
      }
      return p.jsx(t, { ...a, ref: r, children: i });
    });
  return ((n.displayName = `${e}.Slot`), n);
}
function Dl(e) {
  const t = s.forwardRef((n, o) => {
    const { children: r, ...i } = n;
    if (s.isValidElement(r)) {
      const a = Fl(r),
        c = kl(i, r.props);
      return (r.type !== s.Fragment && (c.ref = o ? _e(o, a) : a), s.cloneElement(r, c));
    }
    return s.Children.count(r) > 1 ? s.Children.only(null) : null;
  });
  return ((t.displayName = `${e}.SlotClone`), t);
}
var jl = Symbol("radix.slottable");
function Ll(e) {
  return s.isValidElement(e) && typeof e.type == "function" && "__radixId" in e.type && e.type.__radixId === jl;
}
function kl(e, t) {
  const n = { ...t };
  for (const o in t) {
    const r = e[o],
      i = t[o];
    /^on[A-Z]/.test(o)
      ? r && i
        ? (n[o] = (...c) => {
            const l = i(...c);
            return (r(...c), l);
          })
        : r && (n[o] = r)
      : o === "style"
        ? (n[o] = { ...r, ...i })
        : o === "className" && (n[o] = [r, i].filter(Boolean).join(" "));
  }
  return { ...e, ...n };
}
function Fl(e) {
  var o, r;
  let t = (o = Object.getOwnPropertyDescriptor(e.props, "ref")) == null ? void 0 : o.get,
    n = t && "isReactWarning" in t && t.isReactWarning;
  return n
    ? e.ref
    : ((t = (r = Object.getOwnPropertyDescriptor(e, "ref")) == null ? void 0 : r.get),
      (n = t && "isReactWarning" in t && t.isReactWarning),
      n ? e.props.ref : e.props.ref || e.ref);
}
var $t = "Dialog",
  [fr, hf] = xe($t),
  [$l, de] = fr($t),
  pr = (e) => {
    const { __scopeDialog: t, children: n, open: o, defaultOpen: r, onOpenChange: i, modal: a = !0 } = e,
      c = s.useRef(null),
      l = s.useRef(null),
      [u, d] = Pe({ prop: o, defaultProp: r ?? !1, onChange: i, caller: $t });
    return p.jsx($l, {
      scope: t,
      triggerRef: c,
      contentRef: l,
      contentId: ae(),
      titleId: ae(),
      descriptionId: ae(),
      open: u,
      onOpenChange: d,
      onOpenToggle: s.useCallback(() => d((f) => !f), [d]),
      modal: a,
      children: n,
    });
  };
pr.displayName = $t;
var mr = "DialogTrigger",
  hr = s.forwardRef((e, t) => {
    const { __scopeDialog: n, ...o } = e,
      r = de(mr, n),
      i = W(t, r.triggerRef);
    return p.jsx(D.button, {
      type: "button",
      "aria-haspopup": "dialog",
      "aria-expanded": r.open,
      "aria-controls": r.contentId,
      "data-state": On(r.open),
      ...o,
      ref: i,
      onClick: P(e.onClick, r.onOpenToggle),
    });
  });
hr.displayName = mr;
var Tn = "DialogPortal",
  [Bl, vr] = fr(Tn, { forceMount: void 0 }),
  gr = (e) => {
    const { __scopeDialog: t, forceMount: n, children: o, container: r } = e,
      i = de(Tn, t);
    return p.jsx(Bl, {
      scope: t,
      forceMount: n,
      children: s.Children.map(o, (a) =>
        p.jsx(Ee, { present: n || i.open, children: p.jsx(It, { asChild: !0, container: r, children: a }) }),
      ),
    });
  };
gr.displayName = Tn;
var bt = "DialogOverlay",
  xr = s.forwardRef((e, t) => {
    const n = vr(bt, e.__scopeDialog),
      { forceMount: o = n.forceMount, ...r } = e,
      i = de(bt, e.__scopeDialog);
    return i.modal ? p.jsx(Ee, { present: o || i.open, children: p.jsx(Vl, { ...r, ref: t }) }) : null;
  });
xr.displayName = bt;
var Wl = Ol("DialogOverlay.RemoveScroll"),
  Vl = s.forwardRef((e, t) => {
    const { __scopeDialog: n, ...o } = e,
      r = de(bt, n);
    return p.jsx(Ft, {
      as: Wl,
      allowPinchZoom: !0,
      shards: [r.contentRef],
      children: p.jsx(D.div, { "data-state": On(r.open), ...o, ref: t, style: { pointerEvents: "auto", ...o.style } }),
    });
  }),
  Oe = "DialogContent",
  wr = s.forwardRef((e, t) => {
    const n = vr(Oe, e.__scopeDialog),
      { forceMount: o = n.forceMount, ...r } = e,
      i = de(Oe, e.__scopeDialog);
    return p.jsx(Ee, {
      present: o || i.open,
      children: i.modal ? p.jsx(Hl, { ...r, ref: t }) : p.jsx(Ul, { ...r, ref: t }),
    });
  });
wr.displayName = Oe;
var Hl = s.forwardRef((e, t) => {
    const n = de(Oe, e.__scopeDialog),
      o = s.useRef(null),
      r = W(t, n.contentRef, o);
    return (
      s.useEffect(() => {
        const i = o.current;
        if (i) return In(i);
      }, []),
      p.jsx(yr, {
        ...e,
        ref: r,
        trapFocus: n.open,
        disableOutsidePointerEvents: !0,
        onCloseAutoFocus: P(e.onCloseAutoFocus, (i) => {
          var a;
          (i.preventDefault(), (a = n.triggerRef.current) == null || a.focus());
        }),
        onPointerDownOutside: P(e.onPointerDownOutside, (i) => {
          const a = i.detail.originalEvent,
            c = a.button === 0 && a.ctrlKey === !0;
          (a.button === 2 || c) && i.preventDefault();
        }),
        onFocusOutside: P(e.onFocusOutside, (i) => i.preventDefault()),
      })
    );
  }),
  Ul = s.forwardRef((e, t) => {
    const n = de(Oe, e.__scopeDialog),
      o = s.useRef(!1),
      r = s.useRef(!1);
    return p.jsx(yr, {
      ...e,
      ref: t,
      trapFocus: !1,
      disableOutsidePointerEvents: !1,
      onCloseAutoFocus: (i) => {
        var a, c;
        ((a = e.onCloseAutoFocus) == null || a.call(e, i),
          i.defaultPrevented || (o.current || (c = n.triggerRef.current) == null || c.focus(), i.preventDefault()),
          (o.current = !1),
          (r.current = !1));
      },
      onInteractOutside: (i) => {
        var l, u;
        ((l = e.onInteractOutside) == null || l.call(e, i),
          i.defaultPrevented || ((o.current = !0), i.detail.originalEvent.type === "pointerdown" && (r.current = !0)));
        const a = i.target;
        (((u = n.triggerRef.current) == null ? void 0 : u.contains(a)) && i.preventDefault(),
          i.detail.originalEvent.type === "focusin" && r.current && i.preventDefault());
      },
    });
  }),
  yr = s.forwardRef((e, t) => {
    const { __scopeDialog: n, trapFocus: o, onOpenAutoFocus: r, onCloseAutoFocus: i, ...a } = e,
      c = de(Oe, n),
      l = s.useRef(null),
      u = W(t, l);
    return (
      _n(),
      p.jsxs(p.Fragment, {
        children: [
          p.jsx(Lt, {
            asChild: !0,
            loop: !0,
            trapped: o,
            onMountAutoFocus: r,
            onUnmountAutoFocus: i,
            children: p.jsx(nt, {
              role: "dialog",
              id: c.contentId,
              "aria-describedby": c.descriptionId,
              "aria-labelledby": c.titleId,
              "data-state": On(c.open),
              ...a,
              ref: u,
              onDismiss: () => c.onOpenChange(!1),
            }),
          }),
          p.jsxs(p.Fragment, {
            children: [p.jsx(Gl, { titleId: c.titleId }), p.jsx(zl, { contentRef: l, descriptionId: c.descriptionId })],
          }),
        ],
      })
    );
  }),
  Nn = "DialogTitle",
  Cr = s.forwardRef((e, t) => {
    const { __scopeDialog: n, ...o } = e,
      r = de(Nn, n);
    return p.jsx(D.h2, { id: r.titleId, ...o, ref: t });
  });
Cr.displayName = Nn;
var br = "DialogDescription",
  Sr = s.forwardRef((e, t) => {
    const { __scopeDialog: n, ...o } = e,
      r = de(br, n);
    return p.jsx(D.p, { id: r.descriptionId, ...o, ref: t });
  });
Sr.displayName = br;
var Er = "DialogClose",
  Rr = s.forwardRef((e, t) => {
    const { __scopeDialog: n, ...o } = e,
      r = de(Er, n);
    return p.jsx(D.button, { type: "button", ...o, ref: t, onClick: P(e.onClick, () => r.onOpenChange(!1)) });
  });
Rr.displayName = Er;
function On(e) {
  return e ? "open" : "closed";
}
var Pr = "DialogTitleWarning",
  [vf, Mr] = Gs(Pr, { contentName: Oe, titleName: Nn, docsSlug: "dialog" }),
  Gl = ({ titleId: e }) => {
    const t = Mr(Pr),
      n = `\`${t.contentName}\` requires a \`${t.titleName}\` for the component to be accessible for screen reader users.

If you want to hide the \`${t.titleName}\`, you can wrap it with our VisuallyHidden component.

For more information, see https://radix-ui.com/primitives/docs/components/${t.docsSlug}`;
    return (
      s.useEffect(() => {
        e && (document.getElementById(e) || console.error(n));
      }, [n, e]),
      null
    );
  },
  Kl = "DialogDescriptionWarning",
  zl = ({ contentRef: e, descriptionId: t }) => {
    const o = `Warning: Missing \`Description\` or \`aria-describedby={undefined}\` for {${Mr(Kl).contentName}}.`;
    return (
      s.useEffect(() => {
        var i;
        const r = (i = e.current) == null ? void 0 : i.getAttribute("aria-describedby");
        t && r && (document.getElementById(t) || console.warn(o));
      }, [o, e, t]),
      null
    );
  },
  gf = pr,
  xf = hr,
  wf = gr,
  yf = xr,
  Cf = wr,
  bf = Cr,
  Sf = Sr,
  Ef = Rr;
function Co(e, [t, n]) {
  return Math.min(n, Math.max(t, e));
}
var Yl = s.createContext(void 0);
function Bt(e) {
  const t = s.useContext(Yl);
  return e || t || "ltr";
}
function Xl(e) {
  const t = Zl(e),
    n = s.forwardRef((o, r) => {
      const { children: i, ...a } = o,
        c = s.Children.toArray(i),
        l = c.find(Ql);
      if (l) {
        const u = l.props.children,
          d = c.map((f) =>
            f === l
              ? s.Children.count(u) > 1
                ? s.Children.only(null)
                : s.isValidElement(u)
                  ? u.props.children
                  : null
              : f,
          );
        return p.jsx(t, { ...a, ref: r, children: s.isValidElement(u) ? s.cloneElement(u, void 0, d) : null });
      }
      return p.jsx(t, { ...a, ref: r, children: i });
    });
  return ((n.displayName = `${e}.Slot`), n);
}
function Zl(e) {
  const t = s.forwardRef((n, o) => {
    const { children: r, ...i } = n;
    if (s.isValidElement(r)) {
      const a = eu(r),
        c = Jl(i, r.props);
      return (r.type !== s.Fragment && (c.ref = o ? _e(o, a) : a), s.cloneElement(r, c));
    }
    return s.Children.count(r) > 1 ? s.Children.only(null) : null;
  });
  return ((t.displayName = `${e}.SlotClone`), t);
}
var ql = Symbol("radix.slottable");
function Ql(e) {
  return s.isValidElement(e) && typeof e.type == "function" && "__radixId" in e.type && e.type.__radixId === ql;
}
function Jl(e, t) {
  const n = { ...t };
  for (const o in t) {
    const r = e[o],
      i = t[o];
    /^on[A-Z]/.test(o)
      ? r && i
        ? (n[o] = (...c) => {
            const l = i(...c);
            return (r(...c), l);
          })
        : r && (n[o] = r)
      : o === "style"
        ? (n[o] = { ...r, ...i })
        : o === "className" && (n[o] = [r, i].filter(Boolean).join(" "));
  }
  return { ...e, ...n };
}
function eu(e) {
  var o, r;
  let t = (o = Object.getOwnPropertyDescriptor(e.props, "ref")) == null ? void 0 : o.get,
    n = t && "isReactWarning" in t && t.isReactWarning;
  return n
    ? e.ref
    : ((t = (r = Object.getOwnPropertyDescriptor(e, "ref")) == null ? void 0 : r.get),
      (n = t && "isReactWarning" in t && t.isReactWarning),
      n ? e.props.ref : e.props.ref || e.ref);
}
function tu(e) {
  const t = s.useRef({ value: e, previous: e });
  return s.useMemo(
    () => (
      t.current.value !== e && ((t.current.previous = t.current.value), (t.current.value = e)),
      t.current.previous
    ),
    [e],
  );
}
var nu = [" ", "Enter", "ArrowUp", "ArrowDown"],
  ou = [" ", "Enter"],
  De = "Select",
  [Wt, Vt, ru] = _t(De),
  [Ke] = xe(De, [ru, jt]),
  Ht = jt(),
  [iu, Ie] = Ke(De),
  [su, au] = Ke(De),
  Ar = (e) => {
    const {
        __scopeSelect: t,
        children: n,
        open: o,
        defaultOpen: r,
        onOpenChange: i,
        value: a,
        defaultValue: c,
        onValueChange: l,
        dir: u,
        name: d,
        autoComplete: f,
        disabled: h,
        required: v,
        form: w,
      } = e,
      m = Ht(t),
      [g, y] = s.useState(null),
      [x, C] = s.useState(null),
      [b, S] = s.useState(!1),
      M = Bt(u),
      [E, A] = Pe({ prop: o, defaultProp: r ?? !1, onChange: i, caller: De }),
      [O, N] = Pe({ prop: a, defaultProp: c, onChange: l, caller: De }),
      F = s.useRef(null),
      $ = g ? w || !!g.closest("form") : !0,
      [L, j] = s.useState(new Set()),
      G = Array.from(L)
        .map((T) => T.props.value)
        .join(";");
    return p.jsx(Jo, {
      ...m,
      children: p.jsxs(iu, {
        required: v,
        scope: t,
        trigger: g,
        onTriggerChange: y,
        valueNode: x,
        onValueNodeChange: C,
        valueNodeHasChildren: b,
        onValueNodeHasChildrenChange: S,
        contentId: ae(),
        value: O,
        onValueChange: N,
        open: E,
        onOpenChange: A,
        dir: M,
        triggerPointerDownPosRef: F,
        disabled: h,
        children: [
          p.jsx(Wt.Provider, {
            scope: t,
            children: p.jsx(su, {
              scope: e.__scopeSelect,
              onNativeOptionAdd: s.useCallback((T) => {
                j((k) => new Set(k).add(T));
              }, []),
              onNativeOptionRemove: s.useCallback((T) => {
                j((k) => {
                  const _ = new Set(k);
                  return (_.delete(T), _);
                });
              }, []),
              children: n,
            }),
          }),
          $
            ? p.jsxs(
                Qr,
                {
                  "aria-hidden": !0,
                  required: v,
                  tabIndex: -1,
                  name: d,
                  autoComplete: f,
                  value: O,
                  onChange: (T) => N(T.target.value),
                  disabled: h,
                  form: w,
                  children: [O === void 0 ? p.jsx("option", { value: "" }) : null, Array.from(L)],
                },
                G,
              )
            : null,
        ],
      }),
    });
  };
Ar.displayName = De;
var _r = "SelectTrigger",
  Ir = s.forwardRef((e, t) => {
    const { __scopeSelect: n, disabled: o = !1, ...r } = e,
      i = Ht(n),
      a = Ie(_r, n),
      c = a.disabled || o,
      l = W(t, a.onTriggerChange),
      u = Vt(n),
      d = s.useRef("touch"),
      [f, h, v] = ei((m) => {
        const g = u().filter((C) => !C.disabled),
          y = g.find((C) => C.value === a.value),
          x = ti(g, m, y);
        x !== void 0 && a.onValueChange(x.value);
      }),
      w = (m) => {
        (c || (a.onOpenChange(!0), v()),
          m && (a.triggerPointerDownPosRef.current = { x: Math.round(m.pageX), y: Math.round(m.pageY) }));
      };
    return p.jsx(er, {
      asChild: !0,
      ...i,
      children: p.jsx(D.button, {
        type: "button",
        role: "combobox",
        "aria-controls": a.contentId,
        "aria-expanded": a.open,
        "aria-required": a.required,
        "aria-autocomplete": "none",
        dir: a.dir,
        "data-state": a.open ? "open" : "closed",
        disabled: c,
        "data-disabled": c ? "" : void 0,
        "data-placeholder": Jr(a.value) ? "" : void 0,
        ...r,
        ref: l,
        onClick: P(r.onClick, (m) => {
          (m.currentTarget.focus(), d.current !== "mouse" && w(m));
        }),
        onPointerDown: P(r.onPointerDown, (m) => {
          d.current = m.pointerType;
          const g = m.target;
          (g.hasPointerCapture(m.pointerId) && g.releasePointerCapture(m.pointerId),
            m.button === 0 && m.ctrlKey === !1 && m.pointerType === "mouse" && (w(m), m.preventDefault()));
        }),
        onKeyDown: P(r.onKeyDown, (m) => {
          const g = f.current !== "";
          (!(m.ctrlKey || m.altKey || m.metaKey) && m.key.length === 1 && h(m.key),
            !(g && m.key === " ") && nu.includes(m.key) && (w(), m.preventDefault()));
        }),
      }),
    });
  });
Ir.displayName = _r;
var Tr = "SelectValue",
  Nr = s.forwardRef((e, t) => {
    const { __scopeSelect: n, className: o, style: r, children: i, placeholder: a = "", ...c } = e,
      l = Ie(Tr, n),
      { onValueNodeHasChildrenChange: u } = l,
      d = i !== void 0,
      f = W(t, l.onValueNodeChange);
    return (
      Z(() => {
        u(d);
      }, [u, d]),
      p.jsx(D.span, {
        ...c,
        ref: f,
        style: { pointerEvents: "none" },
        children: Jr(l.value) ? p.jsx(p.Fragment, { children: a }) : i,
      })
    );
  });
Nr.displayName = Tr;
var cu = "SelectIcon",
  Or = s.forwardRef((e, t) => {
    const { __scopeSelect: n, children: o, ...r } = e;
    return p.jsx(D.span, { "aria-hidden": !0, ...r, ref: t, children: o || "▼" });
  });
Or.displayName = cu;
var lu = "SelectPortal",
  Dr = (e) => p.jsx(It, { asChild: !0, ...e });
Dr.displayName = lu;
var je = "SelectContent",
  jr = s.forwardRef((e, t) => {
    const n = Ie(je, e.__scopeSelect),
      [o, r] = s.useState();
    if (
      (Z(() => {
        r(new DocumentFragment());
      }, []),
      !n.open)
    ) {
      const i = o;
      return i
        ? Mt.createPortal(
            p.jsx(Lr, {
              scope: e.__scopeSelect,
              children: p.jsx(Wt.Slot, { scope: e.__scopeSelect, children: p.jsx("div", { children: e.children }) }),
            }),
            i,
          )
        : null;
    }
    return p.jsx(kr, { ...e, ref: t });
  });
jr.displayName = je;
var se = 10,
  [Lr, Te] = Ke(je),
  uu = "SelectContentImpl",
  du = Xl("SelectContent.RemoveScroll"),
  kr = s.forwardRef((e, t) => {
    const {
        __scopeSelect: n,
        position: o = "item-aligned",
        onCloseAutoFocus: r,
        onEscapeKeyDown: i,
        onPointerDownOutside: a,
        side: c,
        sideOffset: l,
        align: u,
        alignOffset: d,
        arrowPadding: f,
        collisionBoundary: h,
        collisionPadding: v,
        sticky: w,
        hideWhenDetached: m,
        avoidCollisions: g,
        ...y
      } = e,
      x = Ie(je, n),
      [C, b] = s.useState(null),
      [S, M] = s.useState(null),
      E = W(t, (I) => b(I)),
      [A, O] = s.useState(null),
      [N, F] = s.useState(null),
      $ = Vt(n),
      [L, j] = s.useState(!1),
      G = s.useRef(!1);
    (s.useEffect(() => {
      if (C) return In(C);
    }, [C]),
      _n());
    const T = s.useCallback(
        (I) => {
          const [V, ...z] = $().map((U) => U.ref.current),
            [B] = z.slice(-1),
            H = document.activeElement;
          for (const U of I)
            if (
              U === H ||
              (U == null || U.scrollIntoView({ block: "nearest" }),
              U === V && S && (S.scrollTop = 0),
              U === B && S && (S.scrollTop = S.scrollHeight),
              U == null || U.focus(),
              document.activeElement !== H)
            )
              return;
        },
        [$, S],
      ),
      k = s.useCallback(() => T([A, C]), [T, A, C]);
    s.useEffect(() => {
      L && k();
    }, [L, k]);
    const { onOpenChange: _, triggerPointerDownPosRef: R } = x;
    (s.useEffect(() => {
      if (C) {
        let I = { x: 0, y: 0 };
        const V = (B) => {
            var H, U;
            I = {
              x: Math.abs(Math.round(B.pageX) - (((H = R.current) == null ? void 0 : H.x) ?? 0)),
              y: Math.abs(Math.round(B.pageY) - (((U = R.current) == null ? void 0 : U.y) ?? 0)),
            };
          },
          z = (B) => {
            (I.x <= 10 && I.y <= 10 ? B.preventDefault() : C.contains(B.target) || _(!1),
              document.removeEventListener("pointermove", V),
              (R.current = null));
          };
        return (
          R.current !== null &&
            (document.addEventListener("pointermove", V),
            document.addEventListener("pointerup", z, { capture: !0, once: !0 })),
          () => {
            (document.removeEventListener("pointermove", V),
              document.removeEventListener("pointerup", z, { capture: !0 }));
          }
        );
      }
    }, [C, _, R]),
      s.useEffect(() => {
        const I = () => _(!1);
        return (
          window.addEventListener("blur", I),
          window.addEventListener("resize", I),
          () => {
            (window.removeEventListener("blur", I), window.removeEventListener("resize", I));
          }
        );
      }, [_]));
    const [K, Y] = ei((I) => {
        const V = $().filter((H) => !H.disabled),
          z = V.find((H) => H.ref.current === document.activeElement),
          B = ti(V, I, z);
        B && setTimeout(() => B.ref.current.focus());
      }),
      J = s.useCallback(
        (I, V, z) => {
          const B = !G.current && !z;
          ((x.value !== void 0 && x.value === V) || B) && (O(I), B && (G.current = !0));
        },
        [x.value],
      ),
      ye = s.useCallback(() => (C == null ? void 0 : C.focus()), [C]),
      re = s.useCallback(
        (I, V, z) => {
          const B = !G.current && !z;
          ((x.value !== void 0 && x.value === V) || B) && F(I);
        },
        [x.value],
      ),
      Ce = o === "popper" ? pn : Fr,
      ee =
        Ce === pn
          ? {
              side: c,
              sideOffset: l,
              align: u,
              alignOffset: d,
              arrowPadding: f,
              collisionBoundary: h,
              collisionPadding: v,
              sticky: w,
              hideWhenDetached: m,
              avoidCollisions: g,
            }
          : {};
    return p.jsx(Lr, {
      scope: n,
      content: C,
      viewport: S,
      onViewportChange: M,
      itemRefCallback: J,
      selectedItem: A,
      onItemLeave: ye,
      itemTextRefCallback: re,
      focusSelectedItem: k,
      selectedItemText: N,
      position: o,
      isPositioned: L,
      searchRef: K,
      children: p.jsx(Ft, {
        as: du,
        allowPinchZoom: !0,
        children: p.jsx(Lt, {
          asChild: !0,
          trapped: x.open,
          onMountAutoFocus: (I) => {
            I.preventDefault();
          },
          onUnmountAutoFocus: P(r, (I) => {
            var V;
            ((V = x.trigger) == null || V.focus({ preventScroll: !0 }), I.preventDefault());
          }),
          children: p.jsx(nt, {
            asChild: !0,
            disableOutsidePointerEvents: !0,
            onEscapeKeyDown: i,
            onPointerDownOutside: a,
            onFocusOutside: (I) => I.preventDefault(),
            onDismiss: () => x.onOpenChange(!1),
            children: p.jsx(Ce, {
              role: "listbox",
              id: x.contentId,
              "data-state": x.open ? "open" : "closed",
              dir: x.dir,
              onContextMenu: (I) => I.preventDefault(),
              ...y,
              ...ee,
              onPlaced: () => j(!0),
              ref: E,
              style: { display: "flex", flexDirection: "column", outline: "none", ...y.style },
              onKeyDown: P(y.onKeyDown, (I) => {
                const V = I.ctrlKey || I.altKey || I.metaKey;
                if (
                  (I.key === "Tab" && I.preventDefault(),
                  !V && I.key.length === 1 && Y(I.key),
                  ["ArrowUp", "ArrowDown", "Home", "End"].includes(I.key))
                ) {
                  let B = $()
                    .filter((H) => !H.disabled)
                    .map((H) => H.ref.current);
                  if (
                    (["ArrowUp", "End"].includes(I.key) && (B = B.slice().reverse()),
                    ["ArrowUp", "ArrowDown"].includes(I.key))
                  ) {
                    const H = I.target,
                      U = B.indexOf(H);
                    B = B.slice(U + 1);
                  }
                  (setTimeout(() => T(B)), I.preventDefault());
                }
              }),
            }),
          }),
        }),
      }),
    });
  });
kr.displayName = uu;
var fu = "SelectItemAlignedPosition",
  Fr = s.forwardRef((e, t) => {
    const { __scopeSelect: n, onPlaced: o, ...r } = e,
      i = Ie(je, n),
      a = Te(je, n),
      [c, l] = s.useState(null),
      [u, d] = s.useState(null),
      f = W(t, (E) => d(E)),
      h = Vt(n),
      v = s.useRef(!1),
      w = s.useRef(!0),
      { viewport: m, selectedItem: g, selectedItemText: y, focusSelectedItem: x } = a,
      C = s.useCallback(() => {
        if (i.trigger && i.valueNode && c && u && m && g && y) {
          const E = i.trigger.getBoundingClientRect(),
            A = u.getBoundingClientRect(),
            O = i.valueNode.getBoundingClientRect(),
            N = y.getBoundingClientRect();
          if (i.dir !== "rtl") {
            const H = N.left - A.left,
              U = O.left - H,
              te = E.left - U,
              pe = E.width + te,
              ze = Math.max(pe, A.width),
              Ye = window.innerWidth - se,
              Xe = Co(U, [se, Math.max(se, Ye - ze)]);
            ((c.style.minWidth = pe + "px"), (c.style.left = Xe + "px"));
          } else {
            const H = A.right - N.right,
              U = window.innerWidth - O.right - H,
              te = window.innerWidth - E.right - U,
              pe = E.width + te,
              ze = Math.max(pe, A.width),
              Ye = window.innerWidth - se,
              Xe = Co(U, [se, Math.max(se, Ye - ze)]);
            ((c.style.minWidth = pe + "px"), (c.style.right = Xe + "px"));
          }
          const F = h(),
            $ = window.innerHeight - se * 2,
            L = m.scrollHeight,
            j = window.getComputedStyle(u),
            G = parseInt(j.borderTopWidth, 10),
            T = parseInt(j.paddingTop, 10),
            k = parseInt(j.borderBottomWidth, 10),
            _ = parseInt(j.paddingBottom, 10),
            R = G + T + L + _ + k,
            K = Math.min(g.offsetHeight * 5, R),
            Y = window.getComputedStyle(m),
            J = parseInt(Y.paddingTop, 10),
            ye = parseInt(Y.paddingBottom, 10),
            re = E.top + E.height / 2 - se,
            Ce = $ - re,
            ee = g.offsetHeight / 2,
            I = g.offsetTop + ee,
            V = G + T + I,
            z = R - V;
          if (V <= re) {
            const H = F.length > 0 && g === F[F.length - 1].ref.current;
            c.style.bottom = "0px";
            const U = u.clientHeight - m.offsetTop - m.offsetHeight,
              te = Math.max(Ce, ee + (H ? ye : 0) + U + k),
              pe = V + te;
            c.style.height = pe + "px";
          } else {
            const H = F.length > 0 && g === F[0].ref.current;
            c.style.top = "0px";
            const te = Math.max(re, G + m.offsetTop + (H ? J : 0) + ee) + z;
            ((c.style.height = te + "px"), (m.scrollTop = V - re + m.offsetTop));
          }
          ((c.style.margin = `${se}px 0`),
            (c.style.minHeight = K + "px"),
            (c.style.maxHeight = $ + "px"),
            o == null || o(),
            requestAnimationFrame(() => (v.current = !0)));
        }
      }, [h, i.trigger, i.valueNode, c, u, m, g, y, i.dir, o]);
    Z(() => C(), [C]);
    const [b, S] = s.useState();
    Z(() => {
      u && S(window.getComputedStyle(u).zIndex);
    }, [u]);
    const M = s.useCallback(
      (E) => {
        E && w.current === !0 && (C(), x == null || x(), (w.current = !1));
      },
      [C, x],
    );
    return p.jsx(mu, {
      scope: n,
      contentWrapper: c,
      shouldExpandOnScrollRef: v,
      onScrollButtonChange: M,
      children: p.jsx("div", {
        ref: l,
        style: { display: "flex", flexDirection: "column", position: "fixed", zIndex: b },
        children: p.jsx(D.div, { ...r, ref: f, style: { boxSizing: "border-box", maxHeight: "100%", ...r.style } }),
      }),
    });
  });
Fr.displayName = fu;
var pu = "SelectPopperPosition",
  pn = s.forwardRef((e, t) => {
    const { __scopeSelect: n, align: o = "start", collisionPadding: r = se, ...i } = e,
      a = Ht(n);
    return p.jsx(tr, {
      ...a,
      ...i,
      ref: t,
      align: o,
      collisionPadding: r,
      style: {
        boxSizing: "border-box",
        ...i.style,
        "--radix-select-content-transform-origin": "var(--radix-popper-transform-origin)",
        "--radix-select-content-available-width": "var(--radix-popper-available-width)",
        "--radix-select-content-available-height": "var(--radix-popper-available-height)",
        "--radix-select-trigger-width": "var(--radix-popper-anchor-width)",
        "--radix-select-trigger-height": "var(--radix-popper-anchor-height)",
      },
    });
  });
pn.displayName = pu;
var [mu, Dn] = Ke(je, {}),
  mn = "SelectViewport",
  $r = s.forwardRef((e, t) => {
    const { __scopeSelect: n, nonce: o, ...r } = e,
      i = Te(mn, n),
      a = Dn(mn, n),
      c = W(t, i.onViewportChange),
      l = s.useRef(0);
    return p.jsxs(p.Fragment, {
      children: [
        p.jsx("style", {
          dangerouslySetInnerHTML: {
            __html:
              "[data-radix-select-viewport]{scrollbar-width:none;-ms-overflow-style:none;-webkit-overflow-scrolling:touch;}[data-radix-select-viewport]::-webkit-scrollbar{display:none}",
          },
          nonce: o,
        }),
        p.jsx(Wt.Slot, {
          scope: n,
          children: p.jsx(D.div, {
            "data-radix-select-viewport": "",
            role: "presentation",
            ...r,
            ref: c,
            style: { position: "relative", flex: 1, overflow: "hidden auto", ...r.style },
            onScroll: P(r.onScroll, (u) => {
              const d = u.currentTarget,
                { contentWrapper: f, shouldExpandOnScrollRef: h } = a;
              if (h != null && h.current && f) {
                const v = Math.abs(l.current - d.scrollTop);
                if (v > 0) {
                  const w = window.innerHeight - se * 2,
                    m = parseFloat(f.style.minHeight),
                    g = parseFloat(f.style.height),
                    y = Math.max(m, g);
                  if (y < w) {
                    const x = y + v,
                      C = Math.min(w, x),
                      b = x - C;
                    ((f.style.height = C + "px"),
                      f.style.bottom === "0px" &&
                        ((d.scrollTop = b > 0 ? b : 0), (f.style.justifyContent = "flex-end")));
                  }
                }
              }
              l.current = d.scrollTop;
            }),
          }),
        }),
      ],
    });
  });
$r.displayName = mn;
var Br = "SelectGroup",
  [hu, vu] = Ke(Br),
  gu = s.forwardRef((e, t) => {
    const { __scopeSelect: n, ...o } = e,
      r = ae();
    return p.jsx(hu, {
      scope: n,
      id: r,
      children: p.jsx(D.div, { role: "group", "aria-labelledby": r, ...o, ref: t }),
    });
  });
gu.displayName = Br;
var Wr = "SelectLabel",
  Vr = s.forwardRef((e, t) => {
    const { __scopeSelect: n, ...o } = e,
      r = vu(Wr, n);
    return p.jsx(D.div, { id: r.id, ...o, ref: t });
  });
Vr.displayName = Wr;
var St = "SelectItem",
  [xu, Hr] = Ke(St),
  Ur = s.forwardRef((e, t) => {
    const { __scopeSelect: n, value: o, disabled: r = !1, textValue: i, ...a } = e,
      c = Ie(St, n),
      l = Te(St, n),
      u = c.value === o,
      [d, f] = s.useState(i ?? ""),
      [h, v] = s.useState(!1),
      w = W(t, (x) => {
        var C;
        return (C = l.itemRefCallback) == null ? void 0 : C.call(l, x, o, r);
      }),
      m = ae(),
      g = s.useRef("touch"),
      y = () => {
        r || (c.onValueChange(o), c.onOpenChange(!1));
      };
    if (o === "")
      throw new Error(
        "A <Select.Item /> must have a value prop that is not an empty string. This is because the Select value can be set to an empty string to clear the selection and show the placeholder.",
      );
    return p.jsx(xu, {
      scope: n,
      value: o,
      disabled: r,
      textId: m,
      isSelected: u,
      onItemTextChange: s.useCallback((x) => {
        f((C) => C || ((x == null ? void 0 : x.textContent) ?? "").trim());
      }, []),
      children: p.jsx(Wt.ItemSlot, {
        scope: n,
        value: o,
        disabled: r,
        textValue: d,
        children: p.jsx(D.div, {
          role: "option",
          "aria-labelledby": m,
          "data-highlighted": h ? "" : void 0,
          "aria-selected": u && h,
          "data-state": u ? "checked" : "unchecked",
          "aria-disabled": r || void 0,
          "data-disabled": r ? "" : void 0,
          tabIndex: r ? void 0 : -1,
          ...a,
          ref: w,
          onFocus: P(a.onFocus, () => v(!0)),
          onBlur: P(a.onBlur, () => v(!1)),
          onClick: P(a.onClick, () => {
            g.current !== "mouse" && y();
          }),
          onPointerUp: P(a.onPointerUp, () => {
            g.current === "mouse" && y();
          }),
          onPointerDown: P(a.onPointerDown, (x) => {
            g.current = x.pointerType;
          }),
          onPointerMove: P(a.onPointerMove, (x) => {
            var C;
            ((g.current = x.pointerType),
              r
                ? (C = l.onItemLeave) == null || C.call(l)
                : g.current === "mouse" && x.currentTarget.focus({ preventScroll: !0 }));
          }),
          onPointerLeave: P(a.onPointerLeave, (x) => {
            var C;
            x.currentTarget === document.activeElement && ((C = l.onItemLeave) == null || C.call(l));
          }),
          onKeyDown: P(a.onKeyDown, (x) => {
            var b;
            (((b = l.searchRef) == null ? void 0 : b.current) !== "" && x.key === " ") ||
              (ou.includes(x.key) && y(), x.key === " " && x.preventDefault());
          }),
        }),
      }),
    });
  });
Ur.displayName = St;
var Ze = "SelectItemText",
  Gr = s.forwardRef((e, t) => {
    const { __scopeSelect: n, className: o, style: r, ...i } = e,
      a = Ie(Ze, n),
      c = Te(Ze, n),
      l = Hr(Ze, n),
      u = au(Ze, n),
      [d, f] = s.useState(null),
      h = W(
        t,
        (y) => f(y),
        l.onItemTextChange,
        (y) => {
          var x;
          return (x = c.itemTextRefCallback) == null ? void 0 : x.call(c, y, l.value, l.disabled);
        },
      ),
      v = d == null ? void 0 : d.textContent,
      w = s.useMemo(
        () => p.jsx("option", { value: l.value, disabled: l.disabled, children: v }, l.value),
        [l.disabled, l.value, v],
      ),
      { onNativeOptionAdd: m, onNativeOptionRemove: g } = u;
    return (
      Z(() => (m(w), () => g(w)), [m, g, w]),
      p.jsxs(p.Fragment, {
        children: [
          p.jsx(D.span, { id: l.textId, ...i, ref: h }),
          l.isSelected && a.valueNode && !a.valueNodeHasChildren ? Mt.createPortal(i.children, a.valueNode) : null,
        ],
      })
    );
  });
Gr.displayName = Ze;
var Kr = "SelectItemIndicator",
  zr = s.forwardRef((e, t) => {
    const { __scopeSelect: n, ...o } = e;
    return Hr(Kr, n).isSelected ? p.jsx(D.span, { "aria-hidden": !0, ...o, ref: t }) : null;
  });
zr.displayName = Kr;
var hn = "SelectScrollUpButton",
  Yr = s.forwardRef((e, t) => {
    const n = Te(hn, e.__scopeSelect),
      o = Dn(hn, e.__scopeSelect),
      [r, i] = s.useState(!1),
      a = W(t, o.onScrollButtonChange);
    return (
      Z(() => {
        if (n.viewport && n.isPositioned) {
          let c = function () {
            const u = l.scrollTop > 0;
            i(u);
          };
          const l = n.viewport;
          return (c(), l.addEventListener("scroll", c), () => l.removeEventListener("scroll", c));
        }
      }, [n.viewport, n.isPositioned]),
      r
        ? p.jsx(Zr, {
            ...e,
            ref: a,
            onAutoScroll: () => {
              const { viewport: c, selectedItem: l } = n;
              c && l && (c.scrollTop = c.scrollTop - l.offsetHeight);
            },
          })
        : null
    );
  });
Yr.displayName = hn;
var vn = "SelectScrollDownButton",
  Xr = s.forwardRef((e, t) => {
    const n = Te(vn, e.__scopeSelect),
      o = Dn(vn, e.__scopeSelect),
      [r, i] = s.useState(!1),
      a = W(t, o.onScrollButtonChange);
    return (
      Z(() => {
        if (n.viewport && n.isPositioned) {
          let c = function () {
            const u = l.scrollHeight - l.clientHeight,
              d = Math.ceil(l.scrollTop) < u;
            i(d);
          };
          const l = n.viewport;
          return (c(), l.addEventListener("scroll", c), () => l.removeEventListener("scroll", c));
        }
      }, [n.viewport, n.isPositioned]),
      r
        ? p.jsx(Zr, {
            ...e,
            ref: a,
            onAutoScroll: () => {
              const { viewport: c, selectedItem: l } = n;
              c && l && (c.scrollTop = c.scrollTop + l.offsetHeight);
            },
          })
        : null
    );
  });
Xr.displayName = vn;
var Zr = s.forwardRef((e, t) => {
    const { __scopeSelect: n, onAutoScroll: o, ...r } = e,
      i = Te("SelectScrollButton", n),
      a = s.useRef(null),
      c = Vt(n),
      l = s.useCallback(() => {
        a.current !== null && (window.clearInterval(a.current), (a.current = null));
      }, []);
    return (
      s.useEffect(() => () => l(), [l]),
      Z(() => {
        var d;
        const u = c().find((f) => f.ref.current === document.activeElement);
        (d = u == null ? void 0 : u.ref.current) == null || d.scrollIntoView({ block: "nearest" });
      }, [c]),
      p.jsx(D.div, {
        "aria-hidden": !0,
        ...r,
        ref: t,
        style: { flexShrink: 0, ...r.style },
        onPointerDown: P(r.onPointerDown, () => {
          a.current === null && (a.current = window.setInterval(o, 50));
        }),
        onPointerMove: P(r.onPointerMove, () => {
          var u;
          ((u = i.onItemLeave) == null || u.call(i), a.current === null && (a.current = window.setInterval(o, 50)));
        }),
        onPointerLeave: P(r.onPointerLeave, () => {
          l();
        }),
      })
    );
  }),
  wu = "SelectSeparator",
  qr = s.forwardRef((e, t) => {
    const { __scopeSelect: n, ...o } = e;
    return p.jsx(D.div, { "aria-hidden": !0, ...o, ref: t });
  });
qr.displayName = wu;
var gn = "SelectArrow",
  yu = s.forwardRef((e, t) => {
    const { __scopeSelect: n, ...o } = e,
      r = Ht(n),
      i = Ie(gn, n),
      a = Te(gn, n);
    return i.open && a.position === "popper" ? p.jsx(nr, { ...r, ...o, ref: t }) : null;
  });
yu.displayName = gn;
var Cu = "SelectBubbleInput",
  Qr = s.forwardRef(({ __scopeSelect: e, value: t, ...n }, o) => {
    const r = s.useRef(null),
      i = W(o, r),
      a = tu(t);
    return (
      s.useEffect(() => {
        const c = r.current;
        if (!c) return;
        const l = window.HTMLSelectElement.prototype,
          d = Object.getOwnPropertyDescriptor(l, "value").set;
        if (a !== t && d) {
          const f = new Event("change", { bubbles: !0 });
          (d.call(c, t), c.dispatchEvent(f));
        }
      }, [a, t]),
      p.jsx(D.select, { ...n, style: { ...Io, ...n.style }, ref: i, defaultValue: t })
    );
  });
Qr.displayName = Cu;
function Jr(e) {
  return e === "" || e === void 0;
}
function ei(e) {
  const t = ce(e),
    n = s.useRef(""),
    o = s.useRef(0),
    r = s.useCallback(
      (a) => {
        const c = n.current + a;
        (t(c),
          (function l(u) {
            ((n.current = u),
              window.clearTimeout(o.current),
              u !== "" && (o.current = window.setTimeout(() => l(""), 1e3)));
          })(c));
      },
      [t],
    ),
    i = s.useCallback(() => {
      ((n.current = ""), window.clearTimeout(o.current));
    }, []);
  return (s.useEffect(() => () => window.clearTimeout(o.current), []), [n, r, i]);
}
function ti(e, t, n) {
  const r = t.length > 1 && Array.from(t).every((u) => u === t[0]) ? t[0] : t,
    i = n ? e.indexOf(n) : -1;
  let a = bu(e, Math.max(i, 0));
  r.length === 1 && (a = a.filter((u) => u !== n));
  const l = a.find((u) => u.textValue.toLowerCase().startsWith(r.toLowerCase()));
  return l !== n ? l : void 0;
}
function bu(e, t) {
  return e.map((n, o) => e[(t + o) % e.length]);
}
var Rf = Ar,
  Pf = Ir,
  Mf = Nr,
  Af = Or,
  _f = Dr,
  If = jr,
  Tf = $r,
  Nf = Vr,
  Of = Ur,
  Df = Gr,
  jf = zr,
  Lf = Yr,
  kf = Xr,
  Ff = qr,
  Ut = "Collapsible",
  [Su, ni] = xe(Ut),
  [Eu, jn] = Su(Ut),
  oi = s.forwardRef((e, t) => {
    const { __scopeCollapsible: n, open: o, defaultOpen: r, disabled: i, onOpenChange: a, ...c } = e,
      [l, u] = Pe({ prop: o, defaultProp: r ?? !1, onChange: a, caller: Ut });
    return p.jsx(Eu, {
      scope: n,
      disabled: i,
      contentId: ae(),
      open: l,
      onOpenToggle: s.useCallback(() => u((d) => !d), [u]),
      children: p.jsx(D.div, { "data-state": kn(l), "data-disabled": i ? "" : void 0, ...c, ref: t }),
    });
  });
oi.displayName = Ut;
var ri = "CollapsibleTrigger",
  ii = s.forwardRef((e, t) => {
    const { __scopeCollapsible: n, ...o } = e,
      r = jn(ri, n);
    return p.jsx(D.button, {
      type: "button",
      "aria-controls": r.contentId,
      "aria-expanded": r.open || !1,
      "data-state": kn(r.open),
      "data-disabled": r.disabled ? "" : void 0,
      disabled: r.disabled,
      ...o,
      ref: t,
      onClick: P(e.onClick, r.onOpenToggle),
    });
  });
ii.displayName = ri;
var Ln = "CollapsibleContent",
  si = s.forwardRef((e, t) => {
    const { forceMount: n, ...o } = e,
      r = jn(Ln, e.__scopeCollapsible);
    return p.jsx(Ee, { present: n || r.open, children: ({ present: i }) => p.jsx(Ru, { ...o, ref: t, present: i }) });
  });
si.displayName = Ln;
var Ru = s.forwardRef((e, t) => {
  const { __scopeCollapsible: n, present: o, children: r, ...i } = e,
    a = jn(Ln, n),
    [c, l] = s.useState(o),
    u = s.useRef(null),
    d = W(t, u),
    f = s.useRef(0),
    h = f.current,
    v = s.useRef(0),
    w = v.current,
    m = a.open || c,
    g = s.useRef(m),
    y = s.useRef(void 0);
  return (
    s.useEffect(() => {
      const x = requestAnimationFrame(() => (g.current = !1));
      return () => cancelAnimationFrame(x);
    }, []),
    Z(() => {
      const x = u.current;
      if (x) {
        ((y.current = y.current || {
          transitionDuration: x.style.transitionDuration,
          animationName: x.style.animationName,
        }),
          (x.style.transitionDuration = "0s"),
          (x.style.animationName = "none"));
        const C = x.getBoundingClientRect();
        ((f.current = C.height),
          (v.current = C.width),
          g.current ||
            ((x.style.transitionDuration = y.current.transitionDuration),
            (x.style.animationName = y.current.animationName)),
          l(o));
      }
    }, [a.open, o]),
    p.jsx(D.div, {
      "data-state": kn(a.open),
      "data-disabled": a.disabled ? "" : void 0,
      id: a.contentId,
      hidden: !m,
      ...i,
      ref: d,
      style: {
        "--radix-collapsible-content-height": h ? `${h}px` : void 0,
        "--radix-collapsible-content-width": w ? `${w}px` : void 0,
        ...e.style,
      },
      children: m && r,
    })
  );
});
function kn(e) {
  return e ? "open" : "closed";
}
var Pu = oi,
  Mu = ii,
  Au = si,
  fe = "Accordion",
  _u = ["Home", "End", "ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"],
  [Fn, Iu, Tu] = _t(fe),
  [Gt] = xe(fe, [Tu, ni]),
  $n = ni(),
  ai = X.forwardRef((e, t) => {
    const { type: n, ...o } = e,
      r = o,
      i = o;
    return p.jsx(Fn.Provider, {
      scope: e.__scopeAccordion,
      children: n === "multiple" ? p.jsx(ju, { ...i, ref: t }) : p.jsx(Du, { ...r, ref: t }),
    });
  });
ai.displayName = fe;
var [ci, Nu] = Gt(fe),
  [li, Ou] = Gt(fe, { collapsible: !1 }),
  Du = X.forwardRef((e, t) => {
    const { value: n, defaultValue: o, onValueChange: r = () => {}, collapsible: i = !1, ...a } = e,
      [c, l] = Pe({ prop: n, defaultProp: o ?? "", onChange: r, caller: fe });
    return p.jsx(ci, {
      scope: e.__scopeAccordion,
      value: X.useMemo(() => (c ? [c] : []), [c]),
      onItemOpen: l,
      onItemClose: X.useCallback(() => i && l(""), [i, l]),
      children: p.jsx(li, { scope: e.__scopeAccordion, collapsible: i, children: p.jsx(ui, { ...a, ref: t }) }),
    });
  }),
  ju = X.forwardRef((e, t) => {
    const { value: n, defaultValue: o, onValueChange: r = () => {}, ...i } = e,
      [a, c] = Pe({ prop: n, defaultProp: o ?? [], onChange: r, caller: fe }),
      l = X.useCallback((d) => c((f = []) => [...f, d]), [c]),
      u = X.useCallback((d) => c((f = []) => f.filter((h) => h !== d)), [c]);
    return p.jsx(ci, {
      scope: e.__scopeAccordion,
      value: a,
      onItemOpen: l,
      onItemClose: u,
      children: p.jsx(li, { scope: e.__scopeAccordion, collapsible: !0, children: p.jsx(ui, { ...i, ref: t }) }),
    });
  }),
  [Lu, Kt] = Gt(fe),
  ui = X.forwardRef((e, t) => {
    const { __scopeAccordion: n, disabled: o, dir: r, orientation: i = "vertical", ...a } = e,
      c = X.useRef(null),
      l = W(c, t),
      u = Iu(n),
      f = Bt(r) === "ltr",
      h = P(e.onKeyDown, (v) => {
        var A;
        if (!_u.includes(v.key)) return;
        const w = v.target,
          m = u().filter((O) => {
            var N;
            return !((N = O.ref.current) != null && N.disabled);
          }),
          g = m.findIndex((O) => O.ref.current === w),
          y = m.length;
        if (g === -1) return;
        v.preventDefault();
        let x = g;
        const C = 0,
          b = y - 1,
          S = () => {
            ((x = g + 1), x > b && (x = C));
          },
          M = () => {
            ((x = g - 1), x < C && (x = b));
          };
        switch (v.key) {
          case "Home":
            x = C;
            break;
          case "End":
            x = b;
            break;
          case "ArrowRight":
            i === "horizontal" && (f ? S() : M());
            break;
          case "ArrowDown":
            i === "vertical" && S();
            break;
          case "ArrowLeft":
            i === "horizontal" && (f ? M() : S());
            break;
          case "ArrowUp":
            i === "vertical" && M();
            break;
        }
        const E = x % y;
        (A = m[E].ref.current) == null || A.focus();
      });
    return p.jsx(Lu, {
      scope: n,
      disabled: o,
      direction: r,
      orientation: i,
      children: p.jsx(Fn.Slot, {
        scope: n,
        children: p.jsx(D.div, { ...a, "data-orientation": i, ref: l, onKeyDown: o ? void 0 : h }),
      }),
    });
  }),
  Et = "AccordionItem",
  [ku, Bn] = Gt(Et),
  di = X.forwardRef((e, t) => {
    const { __scopeAccordion: n, value: o, ...r } = e,
      i = Kt(Et, n),
      a = Nu(Et, n),
      c = $n(n),
      l = ae(),
      u = (o && a.value.includes(o)) || !1,
      d = i.disabled || e.disabled;
    return p.jsx(ku, {
      scope: n,
      open: u,
      disabled: d,
      triggerId: l,
      children: p.jsx(Pu, {
        "data-orientation": i.orientation,
        "data-state": gi(u),
        ...c,
        ...r,
        ref: t,
        disabled: d,
        open: u,
        onOpenChange: (f) => {
          f ? a.onItemOpen(o) : a.onItemClose(o);
        },
      }),
    });
  });
di.displayName = Et;
var fi = "AccordionHeader",
  pi = X.forwardRef((e, t) => {
    const { __scopeAccordion: n, ...o } = e,
      r = Kt(fe, n),
      i = Bn(fi, n);
    return p.jsx(D.h3, {
      "data-orientation": r.orientation,
      "data-state": gi(i.open),
      "data-disabled": i.disabled ? "" : void 0,
      ...o,
      ref: t,
    });
  });
pi.displayName = fi;
var xn = "AccordionTrigger",
  mi = X.forwardRef((e, t) => {
    const { __scopeAccordion: n, ...o } = e,
      r = Kt(fe, n),
      i = Bn(xn, n),
      a = Ou(xn, n),
      c = $n(n);
    return p.jsx(Fn.ItemSlot, {
      scope: n,
      children: p.jsx(Mu, {
        "aria-disabled": (i.open && !a.collapsible) || void 0,
        "data-orientation": r.orientation,
        id: i.triggerId,
        ...c,
        ...o,
        ref: t,
      }),
    });
  });
mi.displayName = xn;
var hi = "AccordionContent",
  vi = X.forwardRef((e, t) => {
    const { __scopeAccordion: n, ...o } = e,
      r = Kt(fe, n),
      i = Bn(hi, n),
      a = $n(n);
    return p.jsx(Au, {
      role: "region",
      "aria-labelledby": i.triggerId,
      "data-orientation": r.orientation,
      ...a,
      ...o,
      ref: t,
      style: {
        "--radix-accordion-content-height": "var(--radix-collapsible-content-height)",
        "--radix-accordion-content-width": "var(--radix-collapsible-content-width)",
        ...e.style,
      },
    });
  });
vi.displayName = hi;
function gi(e) {
  return e ? "open" : "closed";
}
var $f = ai,
  Bf = di,
  Wf = pi,
  Vf = mi,
  Hf = vi,
  an = "rovingFocusGroup.onEntryFocus",
  Fu = { bubbles: !1, cancelable: !0 },
  rt = "RovingFocusGroup",
  [wn, xi, $u] = _t(rt),
  [Bu, wi] = xe(rt, [$u]),
  [Wu, Vu] = Bu(rt),
  yi = s.forwardRef((e, t) =>
    p.jsx(wn.Provider, {
      scope: e.__scopeRovingFocusGroup,
      children: p.jsx(wn.Slot, { scope: e.__scopeRovingFocusGroup, children: p.jsx(Hu, { ...e, ref: t }) }),
    }),
  );
yi.displayName = rt;
var Hu = s.forwardRef((e, t) => {
    const {
        __scopeRovingFocusGroup: n,
        orientation: o,
        loop: r = !1,
        dir: i,
        currentTabStopId: a,
        defaultCurrentTabStopId: c,
        onCurrentTabStopIdChange: l,
        onEntryFocus: u,
        preventScrollOnEntryFocus: d = !1,
        ...f
      } = e,
      h = s.useRef(null),
      v = W(t, h),
      w = Bt(i),
      [m, g] = Pe({ prop: a, defaultProp: c ?? null, onChange: l, caller: rt }),
      [y, x] = s.useState(!1),
      C = ce(u),
      b = xi(n),
      S = s.useRef(!1),
      [M, E] = s.useState(0);
    return (
      s.useEffect(() => {
        const A = h.current;
        if (A) return (A.addEventListener(an, C), () => A.removeEventListener(an, C));
      }, [C]),
      p.jsx(Wu, {
        scope: n,
        orientation: o,
        dir: w,
        loop: r,
        currentTabStopId: m,
        onItemFocus: s.useCallback((A) => g(A), [g]),
        onItemShiftTab: s.useCallback(() => x(!0), []),
        onFocusableItemAdd: s.useCallback(() => E((A) => A + 1), []),
        onFocusableItemRemove: s.useCallback(() => E((A) => A - 1), []),
        children: p.jsx(D.div, {
          tabIndex: y || M === 0 ? -1 : 0,
          "data-orientation": o,
          ...f,
          ref: v,
          style: { outline: "none", ...e.style },
          onMouseDown: P(e.onMouseDown, () => {
            S.current = !0;
          }),
          onFocus: P(e.onFocus, (A) => {
            const O = !S.current;
            if (A.target === A.currentTarget && O && !y) {
              const N = new CustomEvent(an, Fu);
              if ((A.currentTarget.dispatchEvent(N), !N.defaultPrevented)) {
                const F = b().filter((T) => T.focusable),
                  $ = F.find((T) => T.active),
                  L = F.find((T) => T.id === m),
                  G = [$, L, ...F].filter(Boolean).map((T) => T.ref.current);
                Si(G, d);
              }
            }
            S.current = !1;
          }),
          onBlur: P(e.onBlur, () => x(!1)),
        }),
      })
    );
  }),
  Ci = "RovingFocusGroupItem",
  bi = s.forwardRef((e, t) => {
    const { __scopeRovingFocusGroup: n, focusable: o = !0, active: r = !1, tabStopId: i, children: a, ...c } = e,
      l = ae(),
      u = i || l,
      d = Vu(Ci, n),
      f = d.currentTabStopId === u,
      h = xi(n),
      { onFocusableItemAdd: v, onFocusableItemRemove: w, currentTabStopId: m } = d;
    return (
      s.useEffect(() => {
        if (o) return (v(), () => w());
      }, [o, v, w]),
      p.jsx(wn.ItemSlot, {
        scope: n,
        id: u,
        focusable: o,
        active: r,
        children: p.jsx(D.span, {
          tabIndex: f ? 0 : -1,
          "data-orientation": d.orientation,
          ...c,
          ref: t,
          onMouseDown: P(e.onMouseDown, (g) => {
            o ? d.onItemFocus(u) : g.preventDefault();
          }),
          onFocus: P(e.onFocus, () => d.onItemFocus(u)),
          onKeyDown: P(e.onKeyDown, (g) => {
            if (g.key === "Tab" && g.shiftKey) {
              d.onItemShiftTab();
              return;
            }
            if (g.target !== g.currentTarget) return;
            const y = Ku(g, d.orientation, d.dir);
            if (y !== void 0) {
              if (g.metaKey || g.ctrlKey || g.altKey || g.shiftKey) return;
              g.preventDefault();
              let C = h()
                .filter((b) => b.focusable)
                .map((b) => b.ref.current);
              if (y === "last") C.reverse();
              else if (y === "prev" || y === "next") {
                y === "prev" && C.reverse();
                const b = C.indexOf(g.currentTarget);
                C = d.loop ? zu(C, b + 1) : C.slice(b + 1);
              }
              setTimeout(() => Si(C));
            }
          }),
          children: typeof a == "function" ? a({ isCurrentTabStop: f, hasTabStop: m != null }) : a,
        }),
      })
    );
  });
bi.displayName = Ci;
var Uu = {
  ArrowLeft: "prev",
  ArrowUp: "prev",
  ArrowRight: "next",
  ArrowDown: "next",
  PageUp: "first",
  Home: "first",
  PageDown: "last",
  End: "last",
};
function Gu(e, t) {
  return t !== "rtl" ? e : e === "ArrowLeft" ? "ArrowRight" : e === "ArrowRight" ? "ArrowLeft" : e;
}
function Ku(e, t, n) {
  const o = Gu(e.key, n);
  if (
    !(t === "vertical" && ["ArrowLeft", "ArrowRight"].includes(o)) &&
    !(t === "horizontal" && ["ArrowUp", "ArrowDown"].includes(o))
  )
    return Uu[o];
}
function Si(e, t = !1) {
  const n = document.activeElement;
  for (const o of e) if (o === n || (o.focus({ preventScroll: t }), document.activeElement !== n)) return;
}
function zu(e, t) {
  return e.map((n, o) => e[(t + o) % e.length]);
}
var Yu = yi,
  Xu = bi;
function Zu(e) {
  const t = qu(e),
    n = s.forwardRef((o, r) => {
      const { children: i, ...a } = o,
        c = s.Children.toArray(i),
        l = c.find(Ju);
      if (l) {
        const u = l.props.children,
          d = c.map((f) =>
            f === l
              ? s.Children.count(u) > 1
                ? s.Children.only(null)
                : s.isValidElement(u)
                  ? u.props.children
                  : null
              : f,
          );
        return p.jsx(t, { ...a, ref: r, children: s.isValidElement(u) ? s.cloneElement(u, void 0, d) : null });
      }
      return p.jsx(t, { ...a, ref: r, children: i });
    });
  return ((n.displayName = `${e}.Slot`), n);
}
function qu(e) {
  const t = s.forwardRef((n, o) => {
    const { children: r, ...i } = n;
    if (s.isValidElement(r)) {
      const a = td(r),
        c = ed(i, r.props);
      return (r.type !== s.Fragment && (c.ref = o ? _e(o, a) : a), s.cloneElement(r, c));
    }
    return s.Children.count(r) > 1 ? s.Children.only(null) : null;
  });
  return ((t.displayName = `${e}.SlotClone`), t);
}
var Qu = Symbol("radix.slottable");
function Ju(e) {
  return s.isValidElement(e) && typeof e.type == "function" && "__radixId" in e.type && e.type.__radixId === Qu;
}
function ed(e, t) {
  const n = { ...t };
  for (const o in t) {
    const r = e[o],
      i = t[o];
    /^on[A-Z]/.test(o)
      ? r && i
        ? (n[o] = (...c) => {
            const l = i(...c);
            return (r(...c), l);
          })
        : r && (n[o] = r)
      : o === "style"
        ? (n[o] = { ...r, ...i })
        : o === "className" && (n[o] = [r, i].filter(Boolean).join(" "));
  }
  return { ...e, ...n };
}
function td(e) {
  var o, r;
  let t = (o = Object.getOwnPropertyDescriptor(e.props, "ref")) == null ? void 0 : o.get,
    n = t && "isReactWarning" in t && t.isReactWarning;
  return n
    ? e.ref
    : ((t = (r = Object.getOwnPropertyDescriptor(e, "ref")) == null ? void 0 : r.get),
      (n = t && "isReactWarning" in t && t.isReactWarning),
      n ? e.props.ref : e.props.ref || e.ref);
}
var yn = ["Enter", " "],
  nd = ["ArrowDown", "PageUp", "Home"],
  Ei = ["ArrowUp", "PageDown", "End"],
  od = [...nd, ...Ei],
  rd = { ltr: [...yn, "ArrowRight"], rtl: [...yn, "ArrowLeft"] },
  id = { ltr: ["ArrowLeft"], rtl: ["ArrowRight"] },
  it = "Menu",
  [et, sd, ad] = _t(it),
  [Le, zt] = xe(it, [ad, jt, wi]),
  Yt = jt(),
  Ri = wi(),
  [cd, ke] = Le(it),
  [ld, st] = Le(it),
  Pi = (e) => {
    const { __scopeMenu: t, open: n = !1, children: o, dir: r, onOpenChange: i, modal: a = !0 } = e,
      c = Yt(t),
      [l, u] = s.useState(null),
      d = s.useRef(!1),
      f = ce(i),
      h = Bt(r);
    return (
      s.useEffect(() => {
        const v = () => {
            ((d.current = !0),
              document.addEventListener("pointerdown", w, { capture: !0, once: !0 }),
              document.addEventListener("pointermove", w, { capture: !0, once: !0 }));
          },
          w = () => (d.current = !1);
        return (
          document.addEventListener("keydown", v, { capture: !0 }),
          () => {
            (document.removeEventListener("keydown", v, { capture: !0 }),
              document.removeEventListener("pointerdown", w, { capture: !0 }),
              document.removeEventListener("pointermove", w, { capture: !0 }));
          }
        );
      }, []),
      p.jsx(Jo, {
        ...c,
        children: p.jsx(cd, {
          scope: t,
          open: n,
          onOpenChange: f,
          content: l,
          onContentChange: u,
          children: p.jsx(ld, {
            scope: t,
            onClose: s.useCallback(() => f(!1), [f]),
            isUsingKeyboardRef: d,
            dir: h,
            modal: a,
            children: o,
          }),
        }),
      })
    );
  };
Pi.displayName = it;
var ud = "MenuAnchor",
  Wn = s.forwardRef((e, t) => {
    const { __scopeMenu: n, ...o } = e,
      r = Yt(n);
    return p.jsx(er, { ...r, ...o, ref: t });
  });
Wn.displayName = ud;
var Vn = "MenuPortal",
  [dd, Mi] = Le(Vn, { forceMount: void 0 }),
  Ai = (e) => {
    const { __scopeMenu: t, forceMount: n, children: o, container: r } = e,
      i = ke(Vn, t);
    return p.jsx(dd, {
      scope: t,
      forceMount: n,
      children: p.jsx(Ee, { present: n || i.open, children: p.jsx(It, { asChild: !0, container: r, children: o }) }),
    });
  };
Ai.displayName = Vn;
var ie = "MenuContent",
  [fd, Hn] = Le(ie),
  _i = s.forwardRef((e, t) => {
    const n = Mi(ie, e.__scopeMenu),
      { forceMount: o = n.forceMount, ...r } = e,
      i = ke(ie, e.__scopeMenu),
      a = st(ie, e.__scopeMenu);
    return p.jsx(et.Provider, {
      scope: e.__scopeMenu,
      children: p.jsx(Ee, {
        present: o || i.open,
        children: p.jsx(et.Slot, {
          scope: e.__scopeMenu,
          children: a.modal ? p.jsx(pd, { ...r, ref: t }) : p.jsx(md, { ...r, ref: t }),
        }),
      }),
    });
  }),
  pd = s.forwardRef((e, t) => {
    const n = ke(ie, e.__scopeMenu),
      o = s.useRef(null),
      r = W(t, o);
    return (
      s.useEffect(() => {
        const i = o.current;
        if (i) return In(i);
      }, []),
      p.jsx(Un, {
        ...e,
        ref: r,
        trapFocus: n.open,
        disableOutsidePointerEvents: n.open,
        disableOutsideScroll: !0,
        onFocusOutside: P(e.onFocusOutside, (i) => i.preventDefault(), { checkForDefaultPrevented: !1 }),
        onDismiss: () => n.onOpenChange(!1),
      })
    );
  }),
  md = s.forwardRef((e, t) => {
    const n = ke(ie, e.__scopeMenu);
    return p.jsx(Un, {
      ...e,
      ref: t,
      trapFocus: !1,
      disableOutsidePointerEvents: !1,
      disableOutsideScroll: !1,
      onDismiss: () => n.onOpenChange(!1),
    });
  }),
  hd = Zu("MenuContent.ScrollLock"),
  Un = s.forwardRef((e, t) => {
    const {
        __scopeMenu: n,
        loop: o = !1,
        trapFocus: r,
        onOpenAutoFocus: i,
        onCloseAutoFocus: a,
        disableOutsidePointerEvents: c,
        onEntryFocus: l,
        onEscapeKeyDown: u,
        onPointerDownOutside: d,
        onFocusOutside: f,
        onInteractOutside: h,
        onDismiss: v,
        disableOutsideScroll: w,
        ...m
      } = e,
      g = ke(ie, n),
      y = st(ie, n),
      x = Yt(n),
      C = Ri(n),
      b = sd(n),
      [S, M] = s.useState(null),
      E = s.useRef(null),
      A = W(t, E, g.onContentChange),
      O = s.useRef(0),
      N = s.useRef(""),
      F = s.useRef(0),
      $ = s.useRef(null),
      L = s.useRef("right"),
      j = s.useRef(0),
      G = w ? Ft : s.Fragment,
      T = w ? { as: hd, allowPinchZoom: !0 } : void 0,
      k = (R) => {
        var I, V;
        const K = N.current + R,
          Y = b().filter((z) => !z.disabled),
          J = document.activeElement,
          ye = (I = Y.find((z) => z.ref.current === J)) == null ? void 0 : I.textValue,
          re = Y.map((z) => z.textValue),
          Ce = Md(re, K, ye),
          ee = (V = Y.find((z) => z.textValue === Ce)) == null ? void 0 : V.ref.current;
        ((function z(B) {
          ((N.current = B),
            window.clearTimeout(O.current),
            B !== "" && (O.current = window.setTimeout(() => z(""), 1e3)));
        })(K),
          ee && setTimeout(() => ee.focus()));
      };
    (s.useEffect(() => () => window.clearTimeout(O.current), []), _n());
    const _ = s.useCallback((R) => {
      var Y, J;
      return (
        L.current === ((Y = $.current) == null ? void 0 : Y.side) && _d(R, (J = $.current) == null ? void 0 : J.area)
      );
    }, []);
    return p.jsx(fd, {
      scope: n,
      searchRef: N,
      onItemEnter: s.useCallback(
        (R) => {
          _(R) && R.preventDefault();
        },
        [_],
      ),
      onItemLeave: s.useCallback(
        (R) => {
          var K;
          _(R) || ((K = E.current) == null || K.focus(), M(null));
        },
        [_],
      ),
      onTriggerLeave: s.useCallback(
        (R) => {
          _(R) && R.preventDefault();
        },
        [_],
      ),
      pointerGraceTimerRef: F,
      onPointerGraceIntentChange: s.useCallback((R) => {
        $.current = R;
      }, []),
      children: p.jsx(G, {
        ...T,
        children: p.jsx(Lt, {
          asChild: !0,
          trapped: r,
          onMountAutoFocus: P(i, (R) => {
            var K;
            (R.preventDefault(), (K = E.current) == null || K.focus({ preventScroll: !0 }));
          }),
          onUnmountAutoFocus: a,
          children: p.jsx(nt, {
            asChild: !0,
            disableOutsidePointerEvents: c,
            onEscapeKeyDown: u,
            onPointerDownOutside: d,
            onFocusOutside: f,
            onInteractOutside: h,
            onDismiss: v,
            children: p.jsx(Yu, {
              asChild: !0,
              ...C,
              dir: y.dir,
              orientation: "vertical",
              loop: o,
              currentTabStopId: S,
              onCurrentTabStopIdChange: M,
              onEntryFocus: P(l, (R) => {
                y.isUsingKeyboardRef.current || R.preventDefault();
              }),
              preventScrollOnEntryFocus: !0,
              children: p.jsx(tr, {
                role: "menu",
                "aria-orientation": "vertical",
                "data-state": Gi(g.open),
                "data-radix-menu-content": "",
                dir: y.dir,
                ...x,
                ...m,
                ref: A,
                style: { outline: "none", ...m.style },
                onKeyDown: P(m.onKeyDown, (R) => {
                  const Y = R.target.closest("[data-radix-menu-content]") === R.currentTarget,
                    J = R.ctrlKey || R.altKey || R.metaKey,
                    ye = R.key.length === 1;
                  Y && (R.key === "Tab" && R.preventDefault(), !J && ye && k(R.key));
                  const re = E.current;
                  if (R.target !== re || !od.includes(R.key)) return;
                  R.preventDefault();
                  const ee = b()
                    .filter((I) => !I.disabled)
                    .map((I) => I.ref.current);
                  (Ei.includes(R.key) && ee.reverse(), Rd(ee));
                }),
                onBlur: P(e.onBlur, (R) => {
                  R.currentTarget.contains(R.target) || (window.clearTimeout(O.current), (N.current = ""));
                }),
                onPointerMove: P(
                  e.onPointerMove,
                  tt((R) => {
                    const K = R.target,
                      Y = j.current !== R.clientX;
                    if (R.currentTarget.contains(K) && Y) {
                      const J = R.clientX > j.current ? "right" : "left";
                      ((L.current = J), (j.current = R.clientX));
                    }
                  }),
                ),
              }),
            }),
          }),
        }),
      }),
    });
  });
_i.displayName = ie;
var vd = "MenuGroup",
  Gn = s.forwardRef((e, t) => {
    const { __scopeMenu: n, ...o } = e;
    return p.jsx(D.div, { role: "group", ...o, ref: t });
  });
Gn.displayName = vd;
var gd = "MenuLabel",
  Ii = s.forwardRef((e, t) => {
    const { __scopeMenu: n, ...o } = e;
    return p.jsx(D.div, { ...o, ref: t });
  });
Ii.displayName = gd;
var Rt = "MenuItem",
  bo = "menu.itemSelect",
  Xt = s.forwardRef((e, t) => {
    const { disabled: n = !1, onSelect: o, ...r } = e,
      i = s.useRef(null),
      a = st(Rt, e.__scopeMenu),
      c = Hn(Rt, e.__scopeMenu),
      l = W(t, i),
      u = s.useRef(!1),
      d = () => {
        const f = i.current;
        if (!n && f) {
          const h = new CustomEvent(bo, { bubbles: !0, cancelable: !0 });
          (f.addEventListener(bo, (v) => (o == null ? void 0 : o(v)), { once: !0 }),
            Po(f, h),
            h.defaultPrevented ? (u.current = !1) : a.onClose());
        }
      };
    return p.jsx(Ti, {
      ...r,
      ref: l,
      disabled: n,
      onClick: P(e.onClick, d),
      onPointerDown: (f) => {
        var h;
        ((h = e.onPointerDown) == null || h.call(e, f), (u.current = !0));
      },
      onPointerUp: P(e.onPointerUp, (f) => {
        var h;
        u.current || (h = f.currentTarget) == null || h.click();
      }),
      onKeyDown: P(e.onKeyDown, (f) => {
        const h = c.searchRef.current !== "";
        n || (h && f.key === " ") || (yn.includes(f.key) && (f.currentTarget.click(), f.preventDefault()));
      }),
    });
  });
Xt.displayName = Rt;
var Ti = s.forwardRef((e, t) => {
    const { __scopeMenu: n, disabled: o = !1, textValue: r, ...i } = e,
      a = Hn(Rt, n),
      c = Ri(n),
      l = s.useRef(null),
      u = W(t, l),
      [d, f] = s.useState(!1),
      [h, v] = s.useState("");
    return (
      s.useEffect(() => {
        const w = l.current;
        w && v((w.textContent ?? "").trim());
      }, [i.children]),
      p.jsx(et.ItemSlot, {
        scope: n,
        disabled: o,
        textValue: r ?? h,
        children: p.jsx(Xu, {
          asChild: !0,
          ...c,
          focusable: !o,
          children: p.jsx(D.div, {
            role: "menuitem",
            "data-highlighted": d ? "" : void 0,
            "aria-disabled": o || void 0,
            "data-disabled": o ? "" : void 0,
            ...i,
            ref: u,
            onPointerMove: P(
              e.onPointerMove,
              tt((w) => {
                o
                  ? a.onItemLeave(w)
                  : (a.onItemEnter(w), w.defaultPrevented || w.currentTarget.focus({ preventScroll: !0 }));
              }),
            ),
            onPointerLeave: P(
              e.onPointerLeave,
              tt((w) => a.onItemLeave(w)),
            ),
            onFocus: P(e.onFocus, () => f(!0)),
            onBlur: P(e.onBlur, () => f(!1)),
          }),
        }),
      })
    );
  }),
  xd = "MenuCheckboxItem",
  Ni = s.forwardRef((e, t) => {
    const { checked: n = !1, onCheckedChange: o, ...r } = e;
    return p.jsx(ki, {
      scope: e.__scopeMenu,
      checked: n,
      children: p.jsx(Xt, {
        role: "menuitemcheckbox",
        "aria-checked": Pt(n) ? "mixed" : n,
        ...r,
        ref: t,
        "data-state": zn(n),
        onSelect: P(r.onSelect, () => (o == null ? void 0 : o(Pt(n) ? !0 : !n)), { checkForDefaultPrevented: !1 }),
      }),
    });
  });
Ni.displayName = xd;
var Oi = "MenuRadioGroup",
  [wd, yd] = Le(Oi, { value: void 0, onValueChange: () => {} }),
  Di = s.forwardRef((e, t) => {
    const { value: n, onValueChange: o, ...r } = e,
      i = ce(o);
    return p.jsx(wd, { scope: e.__scopeMenu, value: n, onValueChange: i, children: p.jsx(Gn, { ...r, ref: t }) });
  });
Di.displayName = Oi;
var ji = "MenuRadioItem",
  Li = s.forwardRef((e, t) => {
    const { value: n, ...o } = e,
      r = yd(ji, e.__scopeMenu),
      i = n === r.value;
    return p.jsx(ki, {
      scope: e.__scopeMenu,
      checked: i,
      children: p.jsx(Xt, {
        role: "menuitemradio",
        "aria-checked": i,
        ...o,
        ref: t,
        "data-state": zn(i),
        onSelect: P(
          o.onSelect,
          () => {
            var a;
            return (a = r.onValueChange) == null ? void 0 : a.call(r, n);
          },
          { checkForDefaultPrevented: !1 },
        ),
      }),
    });
  });
Li.displayName = ji;
var Kn = "MenuItemIndicator",
  [ki, Cd] = Le(Kn, { checked: !1 }),
  Fi = s.forwardRef((e, t) => {
    const { __scopeMenu: n, forceMount: o, ...r } = e,
      i = Cd(Kn, n);
    return p.jsx(Ee, {
      present: o || Pt(i.checked) || i.checked === !0,
      children: p.jsx(D.span, { ...r, ref: t, "data-state": zn(i.checked) }),
    });
  });
Fi.displayName = Kn;
var bd = "MenuSeparator",
  $i = s.forwardRef((e, t) => {
    const { __scopeMenu: n, ...o } = e;
    return p.jsx(D.div, { role: "separator", "aria-orientation": "horizontal", ...o, ref: t });
  });
$i.displayName = bd;
var Sd = "MenuArrow",
  Bi = s.forwardRef((e, t) => {
    const { __scopeMenu: n, ...o } = e,
      r = Yt(n);
    return p.jsx(nr, { ...r, ...o, ref: t });
  });
Bi.displayName = Sd;
var Ed = "MenuSub",
  [Uf, Wi] = Le(Ed),
  qe = "MenuSubTrigger",
  Vi = s.forwardRef((e, t) => {
    const n = ke(qe, e.__scopeMenu),
      o = st(qe, e.__scopeMenu),
      r = Wi(qe, e.__scopeMenu),
      i = Hn(qe, e.__scopeMenu),
      a = s.useRef(null),
      { pointerGraceTimerRef: c, onPointerGraceIntentChange: l } = i,
      u = { __scopeMenu: e.__scopeMenu },
      d = s.useCallback(() => {
        (a.current && window.clearTimeout(a.current), (a.current = null));
      }, []);
    return (
      s.useEffect(() => d, [d]),
      s.useEffect(() => {
        const f = c.current;
        return () => {
          (window.clearTimeout(f), l(null));
        };
      }, [c, l]),
      p.jsx(Wn, {
        asChild: !0,
        ...u,
        children: p.jsx(Ti, {
          id: r.triggerId,
          "aria-haspopup": "menu",
          "aria-expanded": n.open,
          "aria-controls": r.contentId,
          "data-state": Gi(n.open),
          ...e,
          ref: _e(t, r.onTriggerChange),
          onClick: (f) => {
            var h;
            ((h = e.onClick) == null || h.call(e, f),
              !(e.disabled || f.defaultPrevented) && (f.currentTarget.focus(), n.open || n.onOpenChange(!0)));
          },
          onPointerMove: P(
            e.onPointerMove,
            tt((f) => {
              (i.onItemEnter(f),
                !f.defaultPrevented &&
                  !e.disabled &&
                  !n.open &&
                  !a.current &&
                  (i.onPointerGraceIntentChange(null),
                  (a.current = window.setTimeout(() => {
                    (n.onOpenChange(!0), d());
                  }, 100))));
            }),
          ),
          onPointerLeave: P(
            e.onPointerLeave,
            tt((f) => {
              var v, w;
              d();
              const h = (v = n.content) == null ? void 0 : v.getBoundingClientRect();
              if (h) {
                const m = (w = n.content) == null ? void 0 : w.dataset.side,
                  g = m === "right",
                  y = g ? -5 : 5,
                  x = h[g ? "left" : "right"],
                  C = h[g ? "right" : "left"];
                (i.onPointerGraceIntentChange({
                  area: [
                    { x: f.clientX + y, y: f.clientY },
                    { x, y: h.top },
                    { x: C, y: h.top },
                    { x: C, y: h.bottom },
                    { x, y: h.bottom },
                  ],
                  side: m,
                }),
                  window.clearTimeout(c.current),
                  (c.current = window.setTimeout(() => i.onPointerGraceIntentChange(null), 300)));
              } else {
                if ((i.onTriggerLeave(f), f.defaultPrevented)) return;
                i.onPointerGraceIntentChange(null);
              }
            }),
          ),
          onKeyDown: P(e.onKeyDown, (f) => {
            var v;
            const h = i.searchRef.current !== "";
            e.disabled ||
              (h && f.key === " ") ||
              (rd[o.dir].includes(f.key) &&
                (n.onOpenChange(!0), (v = n.content) == null || v.focus(), f.preventDefault()));
          }),
        }),
      })
    );
  });
Vi.displayName = qe;
var Hi = "MenuSubContent",
  Ui = s.forwardRef((e, t) => {
    const n = Mi(ie, e.__scopeMenu),
      { forceMount: o = n.forceMount, ...r } = e,
      i = ke(ie, e.__scopeMenu),
      a = st(ie, e.__scopeMenu),
      c = Wi(Hi, e.__scopeMenu),
      l = s.useRef(null),
      u = W(t, l);
    return p.jsx(et.Provider, {
      scope: e.__scopeMenu,
      children: p.jsx(Ee, {
        present: o || i.open,
        children: p.jsx(et.Slot, {
          scope: e.__scopeMenu,
          children: p.jsx(Un, {
            id: c.contentId,
            "aria-labelledby": c.triggerId,
            ...r,
            ref: u,
            align: "start",
            side: a.dir === "rtl" ? "left" : "right",
            disableOutsidePointerEvents: !1,
            disableOutsideScroll: !1,
            trapFocus: !1,
            onOpenAutoFocus: (d) => {
              var f;
              (a.isUsingKeyboardRef.current && ((f = l.current) == null || f.focus()), d.preventDefault());
            },
            onCloseAutoFocus: (d) => d.preventDefault(),
            onFocusOutside: P(e.onFocusOutside, (d) => {
              d.target !== c.trigger && i.onOpenChange(!1);
            }),
            onEscapeKeyDown: P(e.onEscapeKeyDown, (d) => {
              (a.onClose(), d.preventDefault());
            }),
            onKeyDown: P(e.onKeyDown, (d) => {
              var v;
              const f = d.currentTarget.contains(d.target),
                h = id[a.dir].includes(d.key);
              f && h && (i.onOpenChange(!1), (v = c.trigger) == null || v.focus(), d.preventDefault());
            }),
          }),
        }),
      }),
    });
  });
Ui.displayName = Hi;
function Gi(e) {
  return e ? "open" : "closed";
}
function Pt(e) {
  return e === "indeterminate";
}
function zn(e) {
  return Pt(e) ? "indeterminate" : e ? "checked" : "unchecked";
}
function Rd(e) {
  const t = document.activeElement;
  for (const n of e) if (n === t || (n.focus(), document.activeElement !== t)) return;
}
function Pd(e, t) {
  return e.map((n, o) => e[(t + o) % e.length]);
}
function Md(e, t, n) {
  const r = t.length > 1 && Array.from(t).every((u) => u === t[0]) ? t[0] : t,
    i = n ? e.indexOf(n) : -1;
  let a = Pd(e, Math.max(i, 0));
  r.length === 1 && (a = a.filter((u) => u !== n));
  const l = a.find((u) => u.toLowerCase().startsWith(r.toLowerCase()));
  return l !== n ? l : void 0;
}
function Ad(e, t) {
  const { x: n, y: o } = e;
  let r = !1;
  for (let i = 0, a = t.length - 1; i < t.length; a = i++) {
    const c = t[i],
      l = t[a],
      u = c.x,
      d = c.y,
      f = l.x,
      h = l.y;
    d > o != h > o && n < ((f - u) * (o - d)) / (h - d) + u && (r = !r);
  }
  return r;
}
function _d(e, t) {
  if (!t) return !1;
  const n = { x: e.clientX, y: e.clientY };
  return Ad(n, t);
}
function tt(e) {
  return (t) => (t.pointerType === "mouse" ? e(t) : void 0);
}
var Ki = Pi,
  zi = Wn,
  Yi = Ai,
  Xi = _i,
  Zi = Gn,
  qi = Ii,
  Qi = Xt,
  Ji = Ni,
  es = Di,
  ts = Li,
  ns = Fi,
  os = $i,
  rs = Bi,
  is = Vi,
  ss = Ui,
  Zt = "DropdownMenu",
  [Id] = xe(Zt, [zt]),
  q = zt(),
  [Td, as] = Id(Zt),
  cs = (e) => {
    const { __scopeDropdownMenu: t, children: n, dir: o, open: r, defaultOpen: i, onOpenChange: a, modal: c = !0 } = e,
      l = q(t),
      u = s.useRef(null),
      [d, f] = Pe({ prop: r, defaultProp: i ?? !1, onChange: a, caller: Zt });
    return p.jsx(Td, {
      scope: t,
      triggerId: ae(),
      triggerRef: u,
      contentId: ae(),
      open: d,
      onOpenChange: f,
      onOpenToggle: s.useCallback(() => f((h) => !h), [f]),
      modal: c,
      children: p.jsx(Ki, { ...l, open: d, onOpenChange: f, dir: o, modal: c, children: n }),
    });
  };
cs.displayName = Zt;
var ls = "DropdownMenuTrigger",
  us = s.forwardRef((e, t) => {
    const { __scopeDropdownMenu: n, disabled: o = !1, ...r } = e,
      i = as(ls, n),
      a = q(n);
    return p.jsx(zi, {
      asChild: !0,
      ...a,
      children: p.jsx(D.button, {
        type: "button",
        id: i.triggerId,
        "aria-haspopup": "menu",
        "aria-expanded": i.open,
        "aria-controls": i.open ? i.contentId : void 0,
        "data-state": i.open ? "open" : "closed",
        "data-disabled": o ? "" : void 0,
        disabled: o,
        ...r,
        ref: _e(t, i.triggerRef),
        onPointerDown: P(e.onPointerDown, (c) => {
          !o && c.button === 0 && c.ctrlKey === !1 && (i.onOpenToggle(), i.open || c.preventDefault());
        }),
        onKeyDown: P(e.onKeyDown, (c) => {
          o ||
            (["Enter", " "].includes(c.key) && i.onOpenToggle(),
            c.key === "ArrowDown" && i.onOpenChange(!0),
            ["Enter", " ", "ArrowDown"].includes(c.key) && c.preventDefault());
        }),
      }),
    });
  });
us.displayName = ls;
var Nd = "DropdownMenuPortal",
  ds = (e) => {
    const { __scopeDropdownMenu: t, ...n } = e,
      o = q(t);
    return p.jsx(Yi, { ...o, ...n });
  };
ds.displayName = Nd;
var fs = "DropdownMenuContent",
  ps = s.forwardRef((e, t) => {
    const { __scopeDropdownMenu: n, ...o } = e,
      r = as(fs, n),
      i = q(n),
      a = s.useRef(!1);
    return p.jsx(Xi, {
      id: r.contentId,
      "aria-labelledby": r.triggerId,
      ...i,
      ...o,
      ref: t,
      onCloseAutoFocus: P(e.onCloseAutoFocus, (c) => {
        var l;
        (a.current || (l = r.triggerRef.current) == null || l.focus(), (a.current = !1), c.preventDefault());
      }),
      onInteractOutside: P(e.onInteractOutside, (c) => {
        const l = c.detail.originalEvent,
          u = l.button === 0 && l.ctrlKey === !0,
          d = l.button === 2 || u;
        (!r.modal || d) && (a.current = !0);
      }),
      style: {
        ...e.style,
        "--radix-dropdown-menu-content-transform-origin": "var(--radix-popper-transform-origin)",
        "--radix-dropdown-menu-content-available-width": "var(--radix-popper-available-width)",
        "--radix-dropdown-menu-content-available-height": "var(--radix-popper-available-height)",
        "--radix-dropdown-menu-trigger-width": "var(--radix-popper-anchor-width)",
        "--radix-dropdown-menu-trigger-height": "var(--radix-popper-anchor-height)",
      },
    });
  });
ps.displayName = fs;
var Od = "DropdownMenuGroup",
  Dd = s.forwardRef((e, t) => {
    const { __scopeDropdownMenu: n, ...o } = e,
      r = q(n);
    return p.jsx(Zi, { ...r, ...o, ref: t });
  });
Dd.displayName = Od;
var jd = "DropdownMenuLabel",
  ms = s.forwardRef((e, t) => {
    const { __scopeDropdownMenu: n, ...o } = e,
      r = q(n);
    return p.jsx(qi, { ...r, ...o, ref: t });
  });
ms.displayName = jd;
var Ld = "DropdownMenuItem",
  hs = s.forwardRef((e, t) => {
    const { __scopeDropdownMenu: n, ...o } = e,
      r = q(n);
    return p.jsx(Qi, { ...r, ...o, ref: t });
  });
hs.displayName = Ld;
var kd = "DropdownMenuCheckboxItem",
  vs = s.forwardRef((e, t) => {
    const { __scopeDropdownMenu: n, ...o } = e,
      r = q(n);
    return p.jsx(Ji, { ...r, ...o, ref: t });
  });
vs.displayName = kd;
var Fd = "DropdownMenuRadioGroup",
  $d = s.forwardRef((e, t) => {
    const { __scopeDropdownMenu: n, ...o } = e,
      r = q(n);
    return p.jsx(es, { ...r, ...o, ref: t });
  });
$d.displayName = Fd;
var Bd = "DropdownMenuRadioItem",
  gs = s.forwardRef((e, t) => {
    const { __scopeDropdownMenu: n, ...o } = e,
      r = q(n);
    return p.jsx(ts, { ...r, ...o, ref: t });
  });
gs.displayName = Bd;
var Wd = "DropdownMenuItemIndicator",
  xs = s.forwardRef((e, t) => {
    const { __scopeDropdownMenu: n, ...o } = e,
      r = q(n);
    return p.jsx(ns, { ...r, ...o, ref: t });
  });
xs.displayName = Wd;
var Vd = "DropdownMenuSeparator",
  ws = s.forwardRef((e, t) => {
    const { __scopeDropdownMenu: n, ...o } = e,
      r = q(n);
    return p.jsx(os, { ...r, ...o, ref: t });
  });
ws.displayName = Vd;
var Hd = "DropdownMenuArrow",
  Ud = s.forwardRef((e, t) => {
    const { __scopeDropdownMenu: n, ...o } = e,
      r = q(n);
    return p.jsx(rs, { ...r, ...o, ref: t });
  });
Ud.displayName = Hd;
var Gd = "DropdownMenuSubTrigger",
  ys = s.forwardRef((e, t) => {
    const { __scopeDropdownMenu: n, ...o } = e,
      r = q(n);
    return p.jsx(is, { ...r, ...o, ref: t });
  });
ys.displayName = Gd;
var Kd = "DropdownMenuSubContent",
  Cs = s.forwardRef((e, t) => {
    const { __scopeDropdownMenu: n, ...o } = e,
      r = q(n);
    return p.jsx(ss, {
      ...r,
      ...o,
      ref: t,
      style: {
        ...e.style,
        "--radix-dropdown-menu-content-transform-origin": "var(--radix-popper-transform-origin)",
        "--radix-dropdown-menu-content-available-width": "var(--radix-popper-available-width)",
        "--radix-dropdown-menu-content-available-height": "var(--radix-popper-available-height)",
        "--radix-dropdown-menu-trigger-width": "var(--radix-popper-anchor-width)",
        "--radix-dropdown-menu-trigger-height": "var(--radix-popper-anchor-height)",
      },
    });
  });
Cs.displayName = Kd;
var Gf = cs,
  Kf = us,
  zf = ds,
  Yf = ps,
  Xf = ms,
  Zf = hs,
  qf = vs,
  Qf = gs,
  Jf = xs,
  ep = ws,
  tp = ys,
  np = Cs,
  Yn = "ContextMenu",
  [zd] = xe(Yn, [zt]),
  Q = zt(),
  [Yd, bs] = zd(Yn),
  Ss = (e) => {
    const { __scopeContextMenu: t, children: n, onOpenChange: o, dir: r, modal: i = !0 } = e,
      [a, c] = s.useState(!1),
      l = Q(t),
      u = ce(o),
      d = s.useCallback(
        (f) => {
          (c(f), u(f));
        },
        [u],
      );
    return p.jsx(Yd, {
      scope: t,
      open: a,
      onOpenChange: d,
      modal: i,
      children: p.jsx(Ki, { ...l, dir: r, open: a, onOpenChange: d, modal: i, children: n }),
    });
  };
Ss.displayName = Yn;
var Es = "ContextMenuTrigger",
  Rs = s.forwardRef((e, t) => {
    const { __scopeContextMenu: n, disabled: o = !1, ...r } = e,
      i = bs(Es, n),
      a = Q(n),
      c = s.useRef({ x: 0, y: 0 }),
      l = s.useRef({ getBoundingClientRect: () => DOMRect.fromRect({ width: 0, height: 0, ...c.current }) }),
      u = s.useRef(0),
      d = s.useCallback(() => window.clearTimeout(u.current), []),
      f = (h) => {
        ((c.current = { x: h.clientX, y: h.clientY }), i.onOpenChange(!0));
      };
    return (
      s.useEffect(() => d, [d]),
      s.useEffect(() => void (o && d()), [o, d]),
      p.jsxs(p.Fragment, {
        children: [
          p.jsx(zi, { ...a, virtualRef: l }),
          p.jsx(D.span, {
            "data-state": i.open ? "open" : "closed",
            "data-disabled": o ? "" : void 0,
            ...r,
            ref: t,
            style: { WebkitTouchCallout: "none", ...e.style },
            onContextMenu: o
              ? e.onContextMenu
              : P(e.onContextMenu, (h) => {
                  (d(), f(h), h.preventDefault());
                }),
            onPointerDown: o
              ? e.onPointerDown
              : P(
                  e.onPointerDown,
                  mt((h) => {
                    (d(), (u.current = window.setTimeout(() => f(h), 700)));
                  }),
                ),
            onPointerMove: o ? e.onPointerMove : P(e.onPointerMove, mt(d)),
            onPointerCancel: o ? e.onPointerCancel : P(e.onPointerCancel, mt(d)),
            onPointerUp: o ? e.onPointerUp : P(e.onPointerUp, mt(d)),
          }),
        ],
      })
    );
  });
Rs.displayName = Es;
var Xd = "ContextMenuPortal",
  Ps = (e) => {
    const { __scopeContextMenu: t, ...n } = e,
      o = Q(t);
    return p.jsx(Yi, { ...o, ...n });
  };
Ps.displayName = Xd;
var Ms = "ContextMenuContent",
  As = s.forwardRef((e, t) => {
    const { __scopeContextMenu: n, ...o } = e,
      r = bs(Ms, n),
      i = Q(n),
      a = s.useRef(!1);
    return p.jsx(Xi, {
      ...i,
      ...o,
      ref: t,
      side: "right",
      sideOffset: 2,
      align: "start",
      onCloseAutoFocus: (c) => {
        var l;
        ((l = e.onCloseAutoFocus) == null || l.call(e, c),
          !c.defaultPrevented && a.current && c.preventDefault(),
          (a.current = !1));
      },
      onInteractOutside: (c) => {
        var l;
        ((l = e.onInteractOutside) == null || l.call(e, c), !c.defaultPrevented && !r.modal && (a.current = !0));
      },
      style: {
        ...e.style,
        "--radix-context-menu-content-transform-origin": "var(--radix-popper-transform-origin)",
        "--radix-context-menu-content-available-width": "var(--radix-popper-available-width)",
        "--radix-context-menu-content-available-height": "var(--radix-popper-available-height)",
        "--radix-context-menu-trigger-width": "var(--radix-popper-anchor-width)",
        "--radix-context-menu-trigger-height": "var(--radix-popper-anchor-height)",
      },
    });
  });
As.displayName = Ms;
var Zd = "ContextMenuGroup",
  qd = s.forwardRef((e, t) => {
    const { __scopeContextMenu: n, ...o } = e,
      r = Q(n);
    return p.jsx(Zi, { ...r, ...o, ref: t });
  });
qd.displayName = Zd;
var Qd = "ContextMenuLabel",
  _s = s.forwardRef((e, t) => {
    const { __scopeContextMenu: n, ...o } = e,
      r = Q(n);
    return p.jsx(qi, { ...r, ...o, ref: t });
  });
_s.displayName = Qd;
var Jd = "ContextMenuItem",
  Is = s.forwardRef((e, t) => {
    const { __scopeContextMenu: n, ...o } = e,
      r = Q(n);
    return p.jsx(Qi, { ...r, ...o, ref: t });
  });
Is.displayName = Jd;
var ef = "ContextMenuCheckboxItem",
  Ts = s.forwardRef((e, t) => {
    const { __scopeContextMenu: n, ...o } = e,
      r = Q(n);
    return p.jsx(Ji, { ...r, ...o, ref: t });
  });
Ts.displayName = ef;
var tf = "ContextMenuRadioGroup",
  nf = s.forwardRef((e, t) => {
    const { __scopeContextMenu: n, ...o } = e,
      r = Q(n);
    return p.jsx(es, { ...r, ...o, ref: t });
  });
nf.displayName = tf;
var of = "ContextMenuRadioItem",
  Ns = s.forwardRef((e, t) => {
    const { __scopeContextMenu: n, ...o } = e,
      r = Q(n);
    return p.jsx(ts, { ...r, ...o, ref: t });
  });
Ns.displayName = of;
var rf = "ContextMenuItemIndicator",
  Os = s.forwardRef((e, t) => {
    const { __scopeContextMenu: n, ...o } = e,
      r = Q(n);
    return p.jsx(ns, { ...r, ...o, ref: t });
  });
Os.displayName = rf;
var sf = "ContextMenuSeparator",
  Ds = s.forwardRef((e, t) => {
    const { __scopeContextMenu: n, ...o } = e,
      r = Q(n);
    return p.jsx(os, { ...r, ...o, ref: t });
  });
Ds.displayName = sf;
var af = "ContextMenuArrow",
  cf = s.forwardRef((e, t) => {
    const { __scopeContextMenu: n, ...o } = e,
      r = Q(n);
    return p.jsx(rs, { ...r, ...o, ref: t });
  });
cf.displayName = af;
var lf = "ContextMenuSubTrigger",
  js = s.forwardRef((e, t) => {
    const { __scopeContextMenu: n, ...o } = e,
      r = Q(n);
    return p.jsx(is, { ...r, ...o, ref: t });
  });
js.displayName = lf;
var uf = "ContextMenuSubContent",
  Ls = s.forwardRef((e, t) => {
    const { __scopeContextMenu: n, ...o } = e,
      r = Q(n);
    return p.jsx(ss, {
      ...r,
      ...o,
      ref: t,
      style: {
        ...e.style,
        "--radix-context-menu-content-transform-origin": "var(--radix-popper-transform-origin)",
        "--radix-context-menu-content-available-width": "var(--radix-popper-available-width)",
        "--radix-context-menu-content-available-height": "var(--radix-popper-available-height)",
        "--radix-context-menu-trigger-width": "var(--radix-popper-anchor-width)",
        "--radix-context-menu-trigger-height": "var(--radix-popper-anchor-height)",
      },
    });
  });
Ls.displayName = uf;
function mt(e) {
  return (t) => (t.pointerType !== "mouse" ? e(t) : void 0);
}
var op = Ss,
  rp = Rs,
  ip = Ps,
  sp = As,
  ap = _s,
  cp = Is,
  lp = Ts,
  up = Ns,
  dp = Os,
  fp = Ds,
  pp = js,
  mp = Ls;
export {
  tu as $,
  er as A,
  pf as B,
  tr as C,
  nt as D,
  rp as E,
  ip as F,
  sp as G,
  Wf as H,
  Bf as I,
  cp as J,
  pp as K,
  mp as L,
  lp as M,
  dp as N,
  yf as O,
  D as P,
  up as Q,
  ff as R,
  fp as S,
  bf as T,
  ap as U,
  To as V,
  xf as W,
  wi as X,
  Bt as Y,
  Yu as Z,
  Xu as _,
  _t as a,
  Dc as a0,
  Co as a1,
  Gf as a2,
  Kf as a3,
  zf as a4,
  Yf as a5,
  Xf as a6,
  ep as a7,
  Zf as a8,
  tp as a9,
  np as aa,
  qf as ab,
  Jf as ac,
  Qf as ad,
  Rf as ae,
  Mf as af,
  Pf as ag,
  Af as ah,
  _f as ai,
  If as aj,
  Tf as ak,
  Of as al,
  jf as am,
  Df as an,
  Lf as ao,
  kf as ap,
  Nf as aq,
  Ff as ar,
  Pu as as,
  ii as at,
  si as au,
  hf as av,
  vf as aw,
  Pe as b,
  xe as c,
  Ee as d,
  P as e,
  ce as f,
  It as g,
  Z as h,
  Po as i,
  p as j,
  jt as k,
  mf as l,
  ae as m,
  Jo as n,
  nr as o,
  _e as p,
  gf as q,
  wf as r,
  Cf as s,
  Ef as t,
  W as u,
  Sf as v,
  $f as w,
  Vf as x,
  Hf as y,
  op as z,
};
