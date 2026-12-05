import { j as p } from "./vendor-ui-BH4o8ZjN.js";
import { d as Nt, g as Yr, r as H } from "./vendor-react-DDFP909V.js";
import {
  c as Mt,
  t as Ot,
  u as Q,
  C as _t,
  l as Bt,
  m as Ht,
  p as $t,
  f as K,
  X as Gr,
  b as Ut,
  q as sl,
  z as It,
  A as we,
  E as Se,
  G as Ce,
  v as ol,
  D as yt,
  g as kt,
  h as bt,
  i as wt,
  j as St,
  a as Qe,
  F as al,
} from "./index-BvL1uxkl.js";
import { T as Jr } from "./textarea-B2mGJUgk.js";
import { S as ul, a as cl } from "./scroll-area-Bcq9mSwl.js";
import { S as ge } from "./separator-B1vVGEja.js";
import { B as Pt } from "./badge-Bqerwj3l.js";
import { A as hl, a as pl, b as fl, c as ml, d as dl, e as gl, f as xl, g as yl } from "./alert-dialog-rExhcf2T.js";
import { I as xn, C as kl, a as bl, b as wl } from "./collapsible-FmDu7JgD.js";
import { C as yn } from "./calendar-D_566OT3.js";
import { S as Xr } from "./share-2-DQSWtP_s.js";
import { S as Kr } from "./save-CA-abW_1.js";
import { L as nt } from "./loader-circle-D77LyyXZ.js";
import { L as Me } from "./label-Cvz-UdO1.js";
import { S as kn } from "./sparkles-CuCd_Sy0.js";
import { C as Qr } from "./copy-CNq0qv6p.js";
import { T as Zr } from "./trending-up-Cae2oXl4.js";
import { E as Sl } from "./external-link-Bkg8AG88.js";
import { S as Ze } from "./switch-C-NudicW.js";
import { B as Ct } from "./bot-Bgq4UoIX.js";
import { T as Cl } from "./trash-2-Dd9LmORD.js";
import { A as vl, m as Kn } from "./vendor-animations-Bl0yB18n.js";
import { C as jl } from "./chevron-down-D7YHioDF.js";
import { H as El } from "./heart-Y2rC4_gs.js";
import { U as Tl } from "./user-BBCfHR9p.js";
import { C as Il } from "./check-wcA01S1z.js";
import "./vendor-utils-BCmzG2VI.js";
/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */ const Al = Mt("List", [
  ["path", { d: "M3 12h.01", key: "nlz23k" }],
  ["path", { d: "M3 18h.01", key: "1tta3j" }],
  ["path", { d: "M3 6h.01", key: "1rqtza" }],
  ["path", { d: "M8 12h13", key: "1za7za" }],
  ["path", { d: "M8 18h13", key: "1lx6n3" }],
  ["path", { d: "M8 6h13", key: "ik3vkj" }],
]);
/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */ const ei = Mt("RotateCcw", [
  ["path", { d: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8", key: "1357e3" }],
  ["path", { d: "M3 3v5h5", key: "1xhq8a" }],
]);
/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */ const Dl = Mt("ThumbsDown", [
  ["path", { d: "M17 14V2", key: "8ymqnk" }],
  [
    "path",
    {
      d: "M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z",
      key: "m61m77",
    },
  ],
]);
/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */ const Nl = Mt("ThumbsUp", [
  ["path", { d: "M7 10v12", key: "1qc93n" }],
  [
    "path",
    {
      d: "M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z",
      key: "emmmcr",
    },
  ],
]);
function Pl(e, n) {
  const t = {};
  return (e[e.length - 1] === "" ? [...e, ""] : e)
    .join((t.padRight ? " " : "") + "," + (t.padLeft === !1 ? "" : " "))
    .trim();
}
const zl = /^[$_\p{ID_Start}][$_\u{200C}\u{200D}\p{ID_Continue}]*$/u,
  Ll = /^[$_\p{ID_Start}][-$_\u{200C}\u{200D}\p{ID_Continue}]*$/u,
  Rl = {};
function Qn(e, n) {
  return (Rl.jsx ? Ll : zl).test(e);
}
const Fl = /[ \t\n\f\r]/g;
function Ml(e) {
  return typeof e == "object" ? (e.type === "text" ? Zn(e.value) : !1) : Zn(e);
}
function Zn(e) {
  return e.replace(Fl, "") === "";
}
class at {
  constructor(n, t, r) {
    ((this.normal = t), (this.property = n), r && (this.space = r));
  }
}
at.prototype.normal = {};
at.prototype.property = {};
at.prototype.space = void 0;
function ti(e, n) {
  const t = {},
    r = {};
  for (const i of e) (Object.assign(t, i.property), Object.assign(r, i.normal));
  return new at(t, r, n);
}
function bn(e) {
  return e.toLowerCase();
}
class ae {
  constructor(n, t) {
    ((this.attribute = t), (this.property = n));
  }
}
ae.prototype.attribute = "";
ae.prototype.booleanish = !1;
ae.prototype.boolean = !1;
ae.prototype.commaOrSpaceSeparated = !1;
ae.prototype.commaSeparated = !1;
ae.prototype.defined = !1;
ae.prototype.mustUseProperty = !1;
ae.prototype.number = !1;
ae.prototype.overloadedBoolean = !1;
ae.prototype.property = "";
ae.prototype.spaceSeparated = !1;
ae.prototype.space = void 0;
let Ol = 0;
const _ = Be(),
  ee = Be(),
  wn = Be(),
  T = Be(),
  X = Be(),
  Ve = Be(),
  pe = Be();
function Be() {
  return 2 ** ++Ol;
}
const Sn = Object.freeze(
    Object.defineProperty(
      {
        __proto__: null,
        boolean: _,
        booleanish: ee,
        commaOrSpaceSeparated: pe,
        commaSeparated: Ve,
        number: T,
        overloadedBoolean: wn,
        spaceSeparated: X,
      },
      Symbol.toStringTag,
      { value: "Module" },
    ),
  ),
  tn = Object.keys(Sn);
class Pn extends ae {
  constructor(n, t, r, i) {
    let s = -1;
    if ((super(n, t), er(this, "space", i), typeof r == "number"))
      for (; ++s < tn.length;) {
        const l = tn[s];
        er(this, tn[s], (r & Sn[l]) === Sn[l]);
      }
  }
}
Pn.prototype.defined = !0;
function er(e, n, t) {
  t && (e[n] = t);
}
function Ye(e) {
  const n = {},
    t = {};
  for (const [r, i] of Object.entries(e.properties)) {
    const s = new Pn(r, e.transform(e.attributes || {}, r), i, e.space);
    (e.mustUseProperty && e.mustUseProperty.includes(r) && (s.mustUseProperty = !0),
      (n[r] = s),
      (t[bn(r)] = r),
      (t[bn(s.attribute)] = r));
  }
  return new at(n, t, e.space);
}
const ni = Ye({
  properties: {
    ariaActiveDescendant: null,
    ariaAtomic: ee,
    ariaAutoComplete: null,
    ariaBusy: ee,
    ariaChecked: ee,
    ariaColCount: T,
    ariaColIndex: T,
    ariaColSpan: T,
    ariaControls: X,
    ariaCurrent: null,
    ariaDescribedBy: X,
    ariaDetails: null,
    ariaDisabled: ee,
    ariaDropEffect: X,
    ariaErrorMessage: null,
    ariaExpanded: ee,
    ariaFlowTo: X,
    ariaGrabbed: ee,
    ariaHasPopup: null,
    ariaHidden: ee,
    ariaInvalid: null,
    ariaKeyShortcuts: null,
    ariaLabel: null,
    ariaLabelledBy: X,
    ariaLevel: T,
    ariaLive: null,
    ariaModal: ee,
    ariaMultiLine: ee,
    ariaMultiSelectable: ee,
    ariaOrientation: null,
    ariaOwns: X,
    ariaPlaceholder: null,
    ariaPosInSet: T,
    ariaPressed: ee,
    ariaReadOnly: ee,
    ariaRelevant: null,
    ariaRequired: ee,
    ariaRoleDescription: X,
    ariaRowCount: T,
    ariaRowIndex: T,
    ariaRowSpan: T,
    ariaSelected: ee,
    ariaSetSize: T,
    ariaSort: null,
    ariaValueMax: T,
    ariaValueMin: T,
    ariaValueNow: T,
    ariaValueText: null,
    role: null,
  },
  transform(e, n) {
    return n === "role" ? n : "aria-" + n.slice(4).toLowerCase();
  },
});
function ri(e, n) {
  return n in e ? e[n] : n;
}
function ii(e, n) {
  return ri(e, n.toLowerCase());
}
const _l = Ye({
    attributes: { acceptcharset: "accept-charset", classname: "class", htmlfor: "for", httpequiv: "http-equiv" },
    mustUseProperty: ["checked", "multiple", "muted", "selected"],
    properties: {
      abbr: null,
      accept: Ve,
      acceptCharset: X,
      accessKey: X,
      action: null,
      allow: null,
      allowFullScreen: _,
      allowPaymentRequest: _,
      allowUserMedia: _,
      alt: null,
      as: null,
      async: _,
      autoCapitalize: null,
      autoComplete: X,
      autoFocus: _,
      autoPlay: _,
      blocking: X,
      capture: null,
      charSet: null,
      checked: _,
      cite: null,
      className: X,
      cols: T,
      colSpan: null,
      content: null,
      contentEditable: ee,
      controls: _,
      controlsList: X,
      coords: T | Ve,
      crossOrigin: null,
      data: null,
      dateTime: null,
      decoding: null,
      default: _,
      defer: _,
      dir: null,
      dirName: null,
      disabled: _,
      download: wn,
      draggable: ee,
      encType: null,
      enterKeyHint: null,
      fetchPriority: null,
      form: null,
      formAction: null,
      formEncType: null,
      formMethod: null,
      formNoValidate: _,
      formTarget: null,
      headers: X,
      height: T,
      hidden: wn,
      high: T,
      href: null,
      hrefLang: null,
      htmlFor: X,
      httpEquiv: X,
      id: null,
      imageSizes: null,
      imageSrcSet: null,
      inert: _,
      inputMode: null,
      integrity: null,
      is: null,
      isMap: _,
      itemId: null,
      itemProp: X,
      itemRef: X,
      itemScope: _,
      itemType: X,
      kind: null,
      label: null,
      lang: null,
      language: null,
      list: null,
      loading: null,
      loop: _,
      low: T,
      manifest: null,
      max: null,
      maxLength: T,
      media: null,
      method: null,
      min: null,
      minLength: T,
      multiple: _,
      muted: _,
      name: null,
      nonce: null,
      noModule: _,
      noValidate: _,
      onAbort: null,
      onAfterPrint: null,
      onAuxClick: null,
      onBeforeMatch: null,
      onBeforePrint: null,
      onBeforeToggle: null,
      onBeforeUnload: null,
      onBlur: null,
      onCancel: null,
      onCanPlay: null,
      onCanPlayThrough: null,
      onChange: null,
      onClick: null,
      onClose: null,
      onContextLost: null,
      onContextMenu: null,
      onContextRestored: null,
      onCopy: null,
      onCueChange: null,
      onCut: null,
      onDblClick: null,
      onDrag: null,
      onDragEnd: null,
      onDragEnter: null,
      onDragExit: null,
      onDragLeave: null,
      onDragOver: null,
      onDragStart: null,
      onDrop: null,
      onDurationChange: null,
      onEmptied: null,
      onEnded: null,
      onError: null,
      onFocus: null,
      onFormData: null,
      onHashChange: null,
      onInput: null,
      onInvalid: null,
      onKeyDown: null,
      onKeyPress: null,
      onKeyUp: null,
      onLanguageChange: null,
      onLoad: null,
      onLoadedData: null,
      onLoadedMetadata: null,
      onLoadEnd: null,
      onLoadStart: null,
      onMessage: null,
      onMessageError: null,
      onMouseDown: null,
      onMouseEnter: null,
      onMouseLeave: null,
      onMouseMove: null,
      onMouseOut: null,
      onMouseOver: null,
      onMouseUp: null,
      onOffline: null,
      onOnline: null,
      onPageHide: null,
      onPageShow: null,
      onPaste: null,
      onPause: null,
      onPlay: null,
      onPlaying: null,
      onPopState: null,
      onProgress: null,
      onRateChange: null,
      onRejectionHandled: null,
      onReset: null,
      onResize: null,
      onScroll: null,
      onScrollEnd: null,
      onSecurityPolicyViolation: null,
      onSeeked: null,
      onSeeking: null,
      onSelect: null,
      onSlotChange: null,
      onStalled: null,
      onStorage: null,
      onSubmit: null,
      onSuspend: null,
      onTimeUpdate: null,
      onToggle: null,
      onUnhandledRejection: null,
      onUnload: null,
      onVolumeChange: null,
      onWaiting: null,
      onWheel: null,
      open: _,
      optimum: T,
      pattern: null,
      ping: X,
      placeholder: null,
      playsInline: _,
      popover: null,
      popoverTarget: null,
      popoverTargetAction: null,
      poster: null,
      preload: null,
      readOnly: _,
      referrerPolicy: null,
      rel: X,
      required: _,
      reversed: _,
      rows: T,
      rowSpan: T,
      sandbox: X,
      scope: null,
      scoped: _,
      seamless: _,
      selected: _,
      shadowRootClonable: _,
      shadowRootDelegatesFocus: _,
      shadowRootMode: null,
      shape: null,
      size: T,
      sizes: null,
      slot: null,
      span: T,
      spellCheck: ee,
      src: null,
      srcDoc: null,
      srcLang: null,
      srcSet: null,
      start: T,
      step: null,
      style: null,
      tabIndex: T,
      target: null,
      title: null,
      translate: null,
      type: null,
      typeMustMatch: _,
      useMap: null,
      value: ee,
      width: T,
      wrap: null,
      writingSuggestions: null,
      align: null,
      aLink: null,
      archive: X,
      axis: null,
      background: null,
      bgColor: null,
      border: T,
      borderColor: null,
      bottomMargin: T,
      cellPadding: null,
      cellSpacing: null,
      char: null,
      charOff: null,
      classId: null,
      clear: null,
      code: null,
      codeBase: null,
      codeType: null,
      color: null,
      compact: _,
      declare: _,
      event: null,
      face: null,
      frame: null,
      frameBorder: null,
      hSpace: T,
      leftMargin: T,
      link: null,
      longDesc: null,
      lowSrc: null,
      marginHeight: T,
      marginWidth: T,
      noResize: _,
      noHref: _,
      noShade: _,
      noWrap: _,
      object: null,
      profile: null,
      prompt: null,
      rev: null,
      rightMargin: T,
      rules: null,
      scheme: null,
      scrolling: ee,
      standby: null,
      summary: null,
      text: null,
      topMargin: T,
      valueType: null,
      version: null,
      vAlign: null,
      vLink: null,
      vSpace: T,
      allowTransparency: null,
      autoCorrect: null,
      autoSave: null,
      disablePictureInPicture: _,
      disableRemotePlayback: _,
      prefix: null,
      property: null,
      results: T,
      security: null,
      unselectable: null,
    },
    space: "html",
    transform: ii,
  }),
  Bl = Ye({
    attributes: {
      accentHeight: "accent-height",
      alignmentBaseline: "alignment-baseline",
      arabicForm: "arabic-form",
      baselineShift: "baseline-shift",
      capHeight: "cap-height",
      className: "class",
      clipPath: "clip-path",
      clipRule: "clip-rule",
      colorInterpolation: "color-interpolation",
      colorInterpolationFilters: "color-interpolation-filters",
      colorProfile: "color-profile",
      colorRendering: "color-rendering",
      crossOrigin: "crossorigin",
      dataType: "datatype",
      dominantBaseline: "dominant-baseline",
      enableBackground: "enable-background",
      fillOpacity: "fill-opacity",
      fillRule: "fill-rule",
      floodColor: "flood-color",
      floodOpacity: "flood-opacity",
      fontFamily: "font-family",
      fontSize: "font-size",
      fontSizeAdjust: "font-size-adjust",
      fontStretch: "font-stretch",
      fontStyle: "font-style",
      fontVariant: "font-variant",
      fontWeight: "font-weight",
      glyphName: "glyph-name",
      glyphOrientationHorizontal: "glyph-orientation-horizontal",
      glyphOrientationVertical: "glyph-orientation-vertical",
      hrefLang: "hreflang",
      horizAdvX: "horiz-adv-x",
      horizOriginX: "horiz-origin-x",
      horizOriginY: "horiz-origin-y",
      imageRendering: "image-rendering",
      letterSpacing: "letter-spacing",
      lightingColor: "lighting-color",
      markerEnd: "marker-end",
      markerMid: "marker-mid",
      markerStart: "marker-start",
      navDown: "nav-down",
      navDownLeft: "nav-down-left",
      navDownRight: "nav-down-right",
      navLeft: "nav-left",
      navNext: "nav-next",
      navPrev: "nav-prev",
      navRight: "nav-right",
      navUp: "nav-up",
      navUpLeft: "nav-up-left",
      navUpRight: "nav-up-right",
      onAbort: "onabort",
      onActivate: "onactivate",
      onAfterPrint: "onafterprint",
      onBeforePrint: "onbeforeprint",
      onBegin: "onbegin",
      onCancel: "oncancel",
      onCanPlay: "oncanplay",
      onCanPlayThrough: "oncanplaythrough",
      onChange: "onchange",
      onClick: "onclick",
      onClose: "onclose",
      onCopy: "oncopy",
      onCueChange: "oncuechange",
      onCut: "oncut",
      onDblClick: "ondblclick",
      onDrag: "ondrag",
      onDragEnd: "ondragend",
      onDragEnter: "ondragenter",
      onDragExit: "ondragexit",
      onDragLeave: "ondragleave",
      onDragOver: "ondragover",
      onDragStart: "ondragstart",
      onDrop: "ondrop",
      onDurationChange: "ondurationchange",
      onEmptied: "onemptied",
      onEnd: "onend",
      onEnded: "onended",
      onError: "onerror",
      onFocus: "onfocus",
      onFocusIn: "onfocusin",
      onFocusOut: "onfocusout",
      onHashChange: "onhashchange",
      onInput: "oninput",
      onInvalid: "oninvalid",
      onKeyDown: "onkeydown",
      onKeyPress: "onkeypress",
      onKeyUp: "onkeyup",
      onLoad: "onload",
      onLoadedData: "onloadeddata",
      onLoadedMetadata: "onloadedmetadata",
      onLoadStart: "onloadstart",
      onMessage: "onmessage",
      onMouseDown: "onmousedown",
      onMouseEnter: "onmouseenter",
      onMouseLeave: "onmouseleave",
      onMouseMove: "onmousemove",
      onMouseOut: "onmouseout",
      onMouseOver: "onmouseover",
      onMouseUp: "onmouseup",
      onMouseWheel: "onmousewheel",
      onOffline: "onoffline",
      onOnline: "ononline",
      onPageHide: "onpagehide",
      onPageShow: "onpageshow",
      onPaste: "onpaste",
      onPause: "onpause",
      onPlay: "onplay",
      onPlaying: "onplaying",
      onPopState: "onpopstate",
      onProgress: "onprogress",
      onRateChange: "onratechange",
      onRepeat: "onrepeat",
      onReset: "onreset",
      onResize: "onresize",
      onScroll: "onscroll",
      onSeeked: "onseeked",
      onSeeking: "onseeking",
      onSelect: "onselect",
      onShow: "onshow",
      onStalled: "onstalled",
      onStorage: "onstorage",
      onSubmit: "onsubmit",
      onSuspend: "onsuspend",
      onTimeUpdate: "ontimeupdate",
      onToggle: "ontoggle",
      onUnload: "onunload",
      onVolumeChange: "onvolumechange",
      onWaiting: "onwaiting",
      onZoom: "onzoom",
      overlinePosition: "overline-position",
      overlineThickness: "overline-thickness",
      paintOrder: "paint-order",
      panose1: "panose-1",
      pointerEvents: "pointer-events",
      referrerPolicy: "referrerpolicy",
      renderingIntent: "rendering-intent",
      shapeRendering: "shape-rendering",
      stopColor: "stop-color",
      stopOpacity: "stop-opacity",
      strikethroughPosition: "strikethrough-position",
      strikethroughThickness: "strikethrough-thickness",
      strokeDashArray: "stroke-dasharray",
      strokeDashOffset: "stroke-dashoffset",
      strokeLineCap: "stroke-linecap",
      strokeLineJoin: "stroke-linejoin",
      strokeMiterLimit: "stroke-miterlimit",
      strokeOpacity: "stroke-opacity",
      strokeWidth: "stroke-width",
      tabIndex: "tabindex",
      textAnchor: "text-anchor",
      textDecoration: "text-decoration",
      textRendering: "text-rendering",
      transformOrigin: "transform-origin",
      typeOf: "typeof",
      underlinePosition: "underline-position",
      underlineThickness: "underline-thickness",
      unicodeBidi: "unicode-bidi",
      unicodeRange: "unicode-range",
      unitsPerEm: "units-per-em",
      vAlphabetic: "v-alphabetic",
      vHanging: "v-hanging",
      vIdeographic: "v-ideographic",
      vMathematical: "v-mathematical",
      vectorEffect: "vector-effect",
      vertAdvY: "vert-adv-y",
      vertOriginX: "vert-origin-x",
      vertOriginY: "vert-origin-y",
      wordSpacing: "word-spacing",
      writingMode: "writing-mode",
      xHeight: "x-height",
      playbackOrder: "playbackorder",
      timelineBegin: "timelinebegin",
    },
    properties: {
      about: pe,
      accentHeight: T,
      accumulate: null,
      additive: null,
      alignmentBaseline: null,
      alphabetic: T,
      amplitude: T,
      arabicForm: null,
      ascent: T,
      attributeName: null,
      attributeType: null,
      azimuth: T,
      bandwidth: null,
      baselineShift: null,
      baseFrequency: null,
      baseProfile: null,
      bbox: null,
      begin: null,
      bias: T,
      by: null,
      calcMode: null,
      capHeight: T,
      className: X,
      clip: null,
      clipPath: null,
      clipPathUnits: null,
      clipRule: null,
      color: null,
      colorInterpolation: null,
      colorInterpolationFilters: null,
      colorProfile: null,
      colorRendering: null,
      content: null,
      contentScriptType: null,
      contentStyleType: null,
      crossOrigin: null,
      cursor: null,
      cx: null,
      cy: null,
      d: null,
      dataType: null,
      defaultAction: null,
      descent: T,
      diffuseConstant: T,
      direction: null,
      display: null,
      dur: null,
      divisor: T,
      dominantBaseline: null,
      download: _,
      dx: null,
      dy: null,
      edgeMode: null,
      editable: null,
      elevation: T,
      enableBackground: null,
      end: null,
      event: null,
      exponent: T,
      externalResourcesRequired: null,
      fill: null,
      fillOpacity: T,
      fillRule: null,
      filter: null,
      filterRes: null,
      filterUnits: null,
      floodColor: null,
      floodOpacity: null,
      focusable: null,
      focusHighlight: null,
      fontFamily: null,
      fontSize: null,
      fontSizeAdjust: null,
      fontStretch: null,
      fontStyle: null,
      fontVariant: null,
      fontWeight: null,
      format: null,
      fr: null,
      from: null,
      fx: null,
      fy: null,
      g1: Ve,
      g2: Ve,
      glyphName: Ve,
      glyphOrientationHorizontal: null,
      glyphOrientationVertical: null,
      glyphRef: null,
      gradientTransform: null,
      gradientUnits: null,
      handler: null,
      hanging: T,
      hatchContentUnits: null,
      hatchUnits: null,
      height: null,
      href: null,
      hrefLang: null,
      horizAdvX: T,
      horizOriginX: T,
      horizOriginY: T,
      id: null,
      ideographic: T,
      imageRendering: null,
      initialVisibility: null,
      in: null,
      in2: null,
      intercept: T,
      k: T,
      k1: T,
      k2: T,
      k3: T,
      k4: T,
      kernelMatrix: pe,
      kernelUnitLength: null,
      keyPoints: null,
      keySplines: null,
      keyTimes: null,
      kerning: null,
      lang: null,
      lengthAdjust: null,
      letterSpacing: null,
      lightingColor: null,
      limitingConeAngle: T,
      local: null,
      markerEnd: null,
      markerMid: null,
      markerStart: null,
      markerHeight: null,
      markerUnits: null,
      markerWidth: null,
      mask: null,
      maskContentUnits: null,
      maskUnits: null,
      mathematical: null,
      max: null,
      media: null,
      mediaCharacterEncoding: null,
      mediaContentEncodings: null,
      mediaSize: T,
      mediaTime: null,
      method: null,
      min: null,
      mode: null,
      name: null,
      navDown: null,
      navDownLeft: null,
      navDownRight: null,
      navLeft: null,
      navNext: null,
      navPrev: null,
      navRight: null,
      navUp: null,
      navUpLeft: null,
      navUpRight: null,
      numOctaves: null,
      observer: null,
      offset: null,
      onAbort: null,
      onActivate: null,
      onAfterPrint: null,
      onBeforePrint: null,
      onBegin: null,
      onCancel: null,
      onCanPlay: null,
      onCanPlayThrough: null,
      onChange: null,
      onClick: null,
      onClose: null,
      onCopy: null,
      onCueChange: null,
      onCut: null,
      onDblClick: null,
      onDrag: null,
      onDragEnd: null,
      onDragEnter: null,
      onDragExit: null,
      onDragLeave: null,
      onDragOver: null,
      onDragStart: null,
      onDrop: null,
      onDurationChange: null,
      onEmptied: null,
      onEnd: null,
      onEnded: null,
      onError: null,
      onFocus: null,
      onFocusIn: null,
      onFocusOut: null,
      onHashChange: null,
      onInput: null,
      onInvalid: null,
      onKeyDown: null,
      onKeyPress: null,
      onKeyUp: null,
      onLoad: null,
      onLoadedData: null,
      onLoadedMetadata: null,
      onLoadStart: null,
      onMessage: null,
      onMouseDown: null,
      onMouseEnter: null,
      onMouseLeave: null,
      onMouseMove: null,
      onMouseOut: null,
      onMouseOver: null,
      onMouseUp: null,
      onMouseWheel: null,
      onOffline: null,
      onOnline: null,
      onPageHide: null,
      onPageShow: null,
      onPaste: null,
      onPause: null,
      onPlay: null,
      onPlaying: null,
      onPopState: null,
      onProgress: null,
      onRateChange: null,
      onRepeat: null,
      onReset: null,
      onResize: null,
      onScroll: null,
      onSeeked: null,
      onSeeking: null,
      onSelect: null,
      onShow: null,
      onStalled: null,
      onStorage: null,
      onSubmit: null,
      onSuspend: null,
      onTimeUpdate: null,
      onToggle: null,
      onUnload: null,
      onVolumeChange: null,
      onWaiting: null,
      onZoom: null,
      opacity: null,
      operator: null,
      order: null,
      orient: null,
      orientation: null,
      origin: null,
      overflow: null,
      overlay: null,
      overlinePosition: T,
      overlineThickness: T,
      paintOrder: null,
      panose1: null,
      path: null,
      pathLength: T,
      patternContentUnits: null,
      patternTransform: null,
      patternUnits: null,
      phase: null,
      ping: X,
      pitch: null,
      playbackOrder: null,
      pointerEvents: null,
      points: null,
      pointsAtX: T,
      pointsAtY: T,
      pointsAtZ: T,
      preserveAlpha: null,
      preserveAspectRatio: null,
      primitiveUnits: null,
      propagate: null,
      property: pe,
      r: null,
      radius: null,
      referrerPolicy: null,
      refX: null,
      refY: null,
      rel: pe,
      rev: pe,
      renderingIntent: null,
      repeatCount: null,
      repeatDur: null,
      requiredExtensions: pe,
      requiredFeatures: pe,
      requiredFonts: pe,
      requiredFormats: pe,
      resource: null,
      restart: null,
      result: null,
      rotate: null,
      rx: null,
      ry: null,
      scale: null,
      seed: null,
      shapeRendering: null,
      side: null,
      slope: null,
      snapshotTime: null,
      specularConstant: T,
      specularExponent: T,
      spreadMethod: null,
      spacing: null,
      startOffset: null,
      stdDeviation: null,
      stemh: null,
      stemv: null,
      stitchTiles: null,
      stopColor: null,
      stopOpacity: null,
      strikethroughPosition: T,
      strikethroughThickness: T,
      string: null,
      stroke: null,
      strokeDashArray: pe,
      strokeDashOffset: null,
      strokeLineCap: null,
      strokeLineJoin: null,
      strokeMiterLimit: T,
      strokeOpacity: T,
      strokeWidth: null,
      style: null,
      surfaceScale: T,
      syncBehavior: null,
      syncBehaviorDefault: null,
      syncMaster: null,
      syncTolerance: null,
      syncToleranceDefault: null,
      systemLanguage: pe,
      tabIndex: T,
      tableValues: null,
      target: null,
      targetX: T,
      targetY: T,
      textAnchor: null,
      textDecoration: null,
      textRendering: null,
      textLength: null,
      timelineBegin: null,
      title: null,
      transformBehavior: null,
      type: null,
      typeOf: pe,
      to: null,
      transform: null,
      transformOrigin: null,
      u1: null,
      u2: null,
      underlinePosition: T,
      underlineThickness: T,
      unicode: null,
      unicodeBidi: null,
      unicodeRange: null,
      unitsPerEm: T,
      values: null,
      vAlphabetic: T,
      vMathematical: T,
      vectorEffect: null,
      vHanging: T,
      vIdeographic: T,
      version: null,
      vertAdvY: T,
      vertOriginX: T,
      vertOriginY: T,
      viewBox: null,
      viewTarget: null,
      visibility: null,
      width: null,
      widths: null,
      wordSpacing: null,
      writingMode: null,
      x: null,
      x1: null,
      x2: null,
      xChannelSelector: null,
      xHeight: T,
      y: null,
      y1: null,
      y2: null,
      yChannelSelector: null,
      z: null,
      zoomAndPan: null,
    },
    space: "svg",
    transform: ri,
  }),
  li = Ye({
    properties: {
      xLinkActuate: null,
      xLinkArcRole: null,
      xLinkHref: null,
      xLinkRole: null,
      xLinkShow: null,
      xLinkTitle: null,
      xLinkType: null,
    },
    space: "xlink",
    transform(e, n) {
      return "xlink:" + n.slice(5).toLowerCase();
    },
  }),
  si = Ye({
    attributes: { xmlnsxlink: "xmlns:xlink" },
    properties: { xmlnsXLink: null, xmlns: null },
    space: "xmlns",
    transform: ii,
  }),
  oi = Ye({
    properties: { xmlBase: null, xmlLang: null, xmlSpace: null },
    space: "xml",
    transform(e, n) {
      return "xml:" + n.slice(3).toLowerCase();
    },
  }),
  Hl = {
    classId: "classID",
    dataType: "datatype",
    itemId: "itemID",
    strokeDashArray: "strokeDasharray",
    strokeDashOffset: "strokeDashoffset",
    strokeLineCap: "strokeLinecap",
    strokeLineJoin: "strokeLinejoin",
    strokeMiterLimit: "strokeMiterlimit",
    typeOf: "typeof",
    xLinkActuate: "xlinkActuate",
    xLinkArcRole: "xlinkArcrole",
    xLinkHref: "xlinkHref",
    xLinkRole: "xlinkRole",
    xLinkShow: "xlinkShow",
    xLinkTitle: "xlinkTitle",
    xLinkType: "xlinkType",
    xmlnsXLink: "xmlnsXlink",
  },
  $l = /[A-Z]/g,
  tr = /-[a-z]/g,
  Ul = /^data[-\w.:]+$/i;
function ql(e, n) {
  const t = bn(n);
  let r = n,
    i = ae;
  if (t in e.normal) return e.property[e.normal[t]];
  if (t.length > 4 && t.slice(0, 4) === "data" && Ul.test(n)) {
    if (n.charAt(4) === "-") {
      const s = n.slice(5).replace(tr, Wl);
      r = "data" + s.charAt(0).toUpperCase() + s.slice(1);
    } else {
      const s = n.slice(4);
      if (!tr.test(s)) {
        let l = s.replace($l, Vl);
        (l.charAt(0) !== "-" && (l = "-" + l), (n = "data" + l));
      }
    }
    i = Pn;
  }
  return new i(r, n);
}
function Vl(e) {
  return "-" + e.toLowerCase();
}
function Wl(e) {
  return e.charAt(1).toUpperCase();
}
const Yl = ti([ni, _l, li, si, oi], "html"),
  zn = ti([ni, Bl, li, si, oi], "svg");
function Gl(e) {
  return e.join(" ").trim();
}
var Ln = {},
  nr = /\/\*[^*]*\*+([^/*][^*]*\*+)*\//g,
  Jl = /\n/g,
  Xl = /^\s*/,
  Kl = /^(\*?[-#/*\\\w]+(\[[0-9a-z_-]+\])?)\s*/,
  Ql = /^:\s*/,
  Zl = /^((?:'(?:\\'|.)*?'|"(?:\\"|.)*?"|\([^)]*?\)|[^};])+)/,
  es = /^[;\s]*/,
  ts = /^\s+|\s+$/g,
  ns = `
`,
  rr = "/",
  ir = "*",
  Oe = "",
  rs = "comment",
  is = "declaration";
function ls(e, n) {
  if (typeof e != "string") throw new TypeError("First argument must be a string");
  if (!e) return [];
  n = n || {};
  var t = 1,
    r = 1;
  function i(g) {
    var y = g.match(Jl);
    y && (t += y.length);
    var j = g.lastIndexOf(ns);
    r = ~j ? g.length - j : r + g.length;
  }
  function s() {
    var g = { line: t, column: r };
    return function (y) {
      return ((y.position = new l(g)), u(), y);
    };
  }
  function l(g) {
    ((this.start = g), (this.end = { line: t, column: r }), (this.source = n.source));
  }
  l.prototype.content = e;
  function o(g) {
    var y = new Error(n.source + ":" + t + ":" + r + ": " + g);
    if (((y.reason = g), (y.filename = n.source), (y.line = t), (y.column = r), (y.source = e), !n.silent)) throw y;
  }
  function a(g) {
    var y = g.exec(e);
    if (y) {
      var j = y[0];
      return (i(j), (e = e.slice(j.length)), y);
    }
  }
  function u() {
    a(Xl);
  }
  function h(g) {
    var y;
    for (g = g || []; (y = c());) y !== !1 && g.push(y);
    return g;
  }
  function c() {
    var g = s();
    if (!(rr != e.charAt(0) || ir != e.charAt(1))) {
      for (var y = 2; Oe != e.charAt(y) && (ir != e.charAt(y) || rr != e.charAt(y + 1));) ++y;
      if (((y += 2), Oe === e.charAt(y - 1))) return o("End of comment missing");
      var j = e.slice(2, y - 2);
      return ((r += 2), i(j), (e = e.slice(y)), (r += 2), g({ type: rs, comment: j }));
    }
  }
  function m() {
    var g = s(),
      y = a(Kl);
    if (y) {
      if ((c(), !a(Ql))) return o("property missing ':'");
      var j = a(Zl),
        w = g({ type: is, property: lr(y[0].replace(nr, Oe)), value: j ? lr(j[0].replace(nr, Oe)) : Oe });
      return (a(es), w);
    }
  }
  function f() {
    var g = [];
    h(g);
    for (var y; (y = m());) y !== !1 && (g.push(y), h(g));
    return g;
  }
  return (u(), f());
}
function lr(e) {
  return e ? e.replace(ts, Oe) : Oe;
}
var ss = ls,
  os =
    (Nt && Nt.__importDefault) ||
    function (e) {
      return e && e.__esModule ? e : { default: e };
    };
Object.defineProperty(Ln, "__esModule", { value: !0 });
Ln.default = us;
const as = os(ss);
function us(e, n) {
  let t = null;
  if (!e || typeof e != "string") return t;
  const r = (0, as.default)(e),
    i = typeof n == "function";
  return (
    r.forEach((s) => {
      if (s.type !== "declaration") return;
      const { property: l, value: o } = s;
      i ? n(l, o, s) : o && ((t = t || {}), (t[l] = o));
    }),
    t
  );
}
var qt = {};
Object.defineProperty(qt, "__esModule", { value: !0 });
qt.camelCase = void 0;
var cs = /^--[a-zA-Z0-9_-]+$/,
  hs = /-([a-z])/g,
  ps = /^[^-]+$/,
  fs = /^-(webkit|moz|ms|o|khtml)-/,
  ms = /^-(ms)-/,
  ds = function (e) {
    return !e || ps.test(e) || cs.test(e);
  },
  gs = function (e, n) {
    return n.toUpperCase();
  },
  sr = function (e, n) {
    return "".concat(n, "-");
  },
  xs = function (e, n) {
    return (
      n === void 0 && (n = {}),
      ds(e)
        ? e
        : ((e = e.toLowerCase()), n.reactCompat ? (e = e.replace(ms, sr)) : (e = e.replace(fs, sr)), e.replace(hs, gs))
    );
  };
qt.camelCase = xs;
var ys =
    (Nt && Nt.__importDefault) ||
    function (e) {
      return e && e.__esModule ? e : { default: e };
    },
  ks = ys(Ln),
  bs = qt;
function Cn(e, n) {
  var t = {};
  return (
    !e ||
      typeof e != "string" ||
      (0, ks.default)(e, function (r, i) {
        r && i && (t[(0, bs.camelCase)(r, n)] = i);
      }),
    t
  );
}
Cn.default = Cn;
var ws = Cn;
const Ss = Yr(ws),
  ai = ui("end"),
  Rn = ui("start");
function ui(e) {
  return n;
  function n(t) {
    const r = (t && t.position && t.position[e]) || {};
    if (typeof r.line == "number" && r.line > 0 && typeof r.column == "number" && r.column > 0)
      return {
        line: r.line,
        column: r.column,
        offset: typeof r.offset == "number" && r.offset > -1 ? r.offset : void 0,
      };
  }
}
function Cs(e) {
  const n = Rn(e),
    t = ai(e);
  if (n && t) return { start: n, end: t };
}
function rt(e) {
  return !e || typeof e != "object"
    ? ""
    : "position" in e || "type" in e
      ? or(e.position)
      : "start" in e || "end" in e
        ? or(e)
        : "line" in e || "column" in e
          ? vn(e)
          : "";
}
function vn(e) {
  return ar(e && e.line) + ":" + ar(e && e.column);
}
function or(e) {
  return vn(e && e.start) + "-" + vn(e && e.end);
}
function ar(e) {
  return e && typeof e == "number" ? e : 1;
}
class ie extends Error {
  constructor(n, t, r) {
    (super(), typeof t == "string" && ((r = t), (t = void 0)));
    let i = "",
      s = {},
      l = !1;
    if (
      (t &&
        ("line" in t && "column" in t
          ? (s = { place: t })
          : "start" in t && "end" in t
            ? (s = { place: t })
            : "type" in t
              ? (s = { ancestors: [t], place: t.position })
              : (s = { ...t })),
      typeof n == "string" ? (i = n) : !s.cause && n && ((l = !0), (i = n.message), (s.cause = n)),
      !s.ruleId && !s.source && typeof r == "string")
    ) {
      const a = r.indexOf(":");
      a === -1 ? (s.ruleId = r) : ((s.source = r.slice(0, a)), (s.ruleId = r.slice(a + 1)));
    }
    if (!s.place && s.ancestors && s.ancestors) {
      const a = s.ancestors[s.ancestors.length - 1];
      a && (s.place = a.position);
    }
    const o = s.place && "start" in s.place ? s.place.start : s.place;
    ((this.ancestors = s.ancestors || void 0),
      (this.cause = s.cause || void 0),
      (this.column = o ? o.column : void 0),
      (this.fatal = void 0),
      (this.file = ""),
      (this.message = i),
      (this.line = o ? o.line : void 0),
      (this.name = rt(s.place) || "1:1"),
      (this.place = s.place || void 0),
      (this.reason = this.message),
      (this.ruleId = s.ruleId || void 0),
      (this.source = s.source || void 0),
      (this.stack = l && s.cause && typeof s.cause.stack == "string" ? s.cause.stack : ""),
      (this.actual = void 0),
      (this.expected = void 0),
      (this.note = void 0),
      (this.url = void 0));
  }
}
ie.prototype.file = "";
ie.prototype.name = "";
ie.prototype.reason = "";
ie.prototype.message = "";
ie.prototype.stack = "";
ie.prototype.column = void 0;
ie.prototype.line = void 0;
ie.prototype.ancestors = void 0;
ie.prototype.cause = void 0;
ie.prototype.fatal = void 0;
ie.prototype.place = void 0;
ie.prototype.ruleId = void 0;
ie.prototype.source = void 0;
const Fn = {}.hasOwnProperty,
  vs = new Map(),
  js = /[A-Z]/g,
  Es = new Set(["table", "tbody", "thead", "tfoot", "tr"]),
  Ts = new Set(["td", "th"]),
  ci = "https://github.com/syntax-tree/hast-util-to-jsx-runtime";
function Is(e, n) {
  if (!n || n.Fragment === void 0) throw new TypeError("Expected `Fragment` in options");
  const t = n.filePath || void 0;
  let r;
  if (n.development) {
    if (typeof n.jsxDEV != "function") throw new TypeError("Expected `jsxDEV` in options when `development: true`");
    r = Fs(t, n.jsxDEV);
  } else {
    if (typeof n.jsx != "function") throw new TypeError("Expected `jsx` in production options");
    if (typeof n.jsxs != "function") throw new TypeError("Expected `jsxs` in production options");
    r = Rs(t, n.jsx, n.jsxs);
  }
  const i = {
      Fragment: n.Fragment,
      ancestors: [],
      components: n.components || {},
      create: r,
      elementAttributeNameCase: n.elementAttributeNameCase || "react",
      evaluater: n.createEvaluater ? n.createEvaluater() : void 0,
      filePath: t,
      ignoreInvalidStyle: n.ignoreInvalidStyle || !1,
      passKeys: n.passKeys !== !1,
      passNode: n.passNode || !1,
      schema: n.space === "svg" ? zn : Yl,
      stylePropertyNameCase: n.stylePropertyNameCase || "dom",
      tableCellAlignToStyle: n.tableCellAlignToStyle !== !1,
    },
    s = hi(i, e, void 0);
  return s && typeof s != "string" ? s : i.create(e, i.Fragment, { children: s || void 0 }, void 0);
}
function hi(e, n, t) {
  if (n.type === "element") return As(e, n, t);
  if (n.type === "mdxFlowExpression" || n.type === "mdxTextExpression") return Ds(e, n);
  if (n.type === "mdxJsxFlowElement" || n.type === "mdxJsxTextElement") return Ps(e, n, t);
  if (n.type === "mdxjsEsm") return Ns(e, n);
  if (n.type === "root") return zs(e, n, t);
  if (n.type === "text") return Ls(e, n);
}
function As(e, n, t) {
  const r = e.schema;
  let i = r;
  (n.tagName.toLowerCase() === "svg" && r.space === "html" && ((i = zn), (e.schema = i)), e.ancestors.push(n));
  const s = fi(e, n.tagName, !1),
    l = Ms(e, n);
  let o = On(e, n);
  return (
    Es.has(n.tagName) &&
      (o = o.filter(function (a) {
        return typeof a == "string" ? !Ml(a) : !0;
      })),
    pi(e, l, s, n),
    Mn(l, o),
    e.ancestors.pop(),
    (e.schema = r),
    e.create(n, s, l, t)
  );
}
function Ds(e, n) {
  if (n.data && n.data.estree && e.evaluater) {
    const r = n.data.estree.body[0];
    return (r.type, e.evaluater.evaluateExpression(r.expression));
  }
  st(e, n.position);
}
function Ns(e, n) {
  if (n.data && n.data.estree && e.evaluater) return e.evaluater.evaluateProgram(n.data.estree);
  st(e, n.position);
}
function Ps(e, n, t) {
  const r = e.schema;
  let i = r;
  (n.name === "svg" && r.space === "html" && ((i = zn), (e.schema = i)), e.ancestors.push(n));
  const s = n.name === null ? e.Fragment : fi(e, n.name, !0),
    l = Os(e, n),
    o = On(e, n);
  return (pi(e, l, s, n), Mn(l, o), e.ancestors.pop(), (e.schema = r), e.create(n, s, l, t));
}
function zs(e, n, t) {
  const r = {};
  return (Mn(r, On(e, n)), e.create(n, e.Fragment, r, t));
}
function Ls(e, n) {
  return n.value;
}
function pi(e, n, t, r) {
  typeof t != "string" && t !== e.Fragment && e.passNode && (n.node = r);
}
function Mn(e, n) {
  if (n.length > 0) {
    const t = n.length > 1 ? n : n[0];
    t && (e.children = t);
  }
}
function Rs(e, n, t) {
  return r;
  function r(i, s, l, o) {
    const u = Array.isArray(l.children) ? t : n;
    return o ? u(s, l, o) : u(s, l);
  }
}
function Fs(e, n) {
  return t;
  function t(r, i, s, l) {
    const o = Array.isArray(s.children),
      a = Rn(r);
    return n(
      i,
      s,
      l,
      o,
      { columnNumber: a ? a.column - 1 : void 0, fileName: e, lineNumber: a ? a.line : void 0 },
      void 0,
    );
  }
}
function Ms(e, n) {
  const t = {};
  let r, i;
  for (i in n.properties)
    if (i !== "children" && Fn.call(n.properties, i)) {
      const s = _s(e, i, n.properties[i]);
      if (s) {
        const [l, o] = s;
        e.tableCellAlignToStyle && l === "align" && typeof o == "string" && Ts.has(n.tagName) ? (r = o) : (t[l] = o);
      }
    }
  if (r) {
    const s = t.style || (t.style = {});
    s[e.stylePropertyNameCase === "css" ? "text-align" : "textAlign"] = r;
  }
  return t;
}
function Os(e, n) {
  const t = {};
  for (const r of n.attributes)
    if (r.type === "mdxJsxExpressionAttribute")
      if (r.data && r.data.estree && e.evaluater) {
        const s = r.data.estree.body[0];
        s.type;
        const l = s.expression;
        l.type;
        const o = l.properties[0];
        (o.type, Object.assign(t, e.evaluater.evaluateExpression(o.argument)));
      } else st(e, n.position);
    else {
      const i = r.name;
      let s;
      if (r.value && typeof r.value == "object")
        if (r.value.data && r.value.data.estree && e.evaluater) {
          const o = r.value.data.estree.body[0];
          (o.type, (s = e.evaluater.evaluateExpression(o.expression)));
        } else st(e, n.position);
      else s = r.value === null ? !0 : r.value;
      t[i] = s;
    }
  return t;
}
function On(e, n) {
  const t = [];
  let r = -1;
  const i = e.passKeys ? new Map() : vs;
  for (; ++r < n.children.length;) {
    const s = n.children[r];
    let l;
    if (e.passKeys) {
      const a =
        s.type === "element"
          ? s.tagName
          : s.type === "mdxJsxFlowElement" || s.type === "mdxJsxTextElement"
            ? s.name
            : void 0;
      if (a) {
        const u = i.get(a) || 0;
        ((l = a + "-" + u), i.set(a, u + 1));
      }
    }
    const o = hi(e, s, l);
    o !== void 0 && t.push(o);
  }
  return t;
}
function _s(e, n, t) {
  const r = ql(e.schema, n);
  if (!(t == null || (typeof t == "number" && Number.isNaN(t)))) {
    if ((Array.isArray(t) && (t = r.commaSeparated ? Pl(t) : Gl(t)), r.property === "style")) {
      let i = typeof t == "object" ? t : Bs(e, String(t));
      return (e.stylePropertyNameCase === "css" && (i = Hs(i)), ["style", i]);
    }
    return [e.elementAttributeNameCase === "react" && r.space ? Hl[r.property] || r.property : r.attribute, t];
  }
}
function Bs(e, n) {
  try {
    return Ss(n, { reactCompat: !0 });
  } catch (t) {
    if (e.ignoreInvalidStyle) return {};
    const r = t,
      i = new ie("Cannot parse `style` attribute", {
        ancestors: e.ancestors,
        cause: r,
        ruleId: "style",
        source: "hast-util-to-jsx-runtime",
      });
    throw ((i.file = e.filePath || void 0), (i.url = ci + "#cannot-parse-style-attribute"), i);
  }
}
function fi(e, n, t) {
  let r;
  if (!t) r = { type: "Literal", value: n };
  else if (n.includes(".")) {
    const i = n.split(".");
    let s = -1,
      l;
    for (; ++s < i.length;) {
      const o = Qn(i[s]) ? { type: "Identifier", name: i[s] } : { type: "Literal", value: i[s] };
      l = l
        ? { type: "MemberExpression", object: l, property: o, computed: !!(s && o.type === "Literal"), optional: !1 }
        : o;
    }
    r = l;
  } else r = Qn(n) && !/^[a-z]/.test(n) ? { type: "Identifier", name: n } : { type: "Literal", value: n };
  if (r.type === "Literal") {
    const i = r.value;
    return Fn.call(e.components, i) ? e.components[i] : i;
  }
  if (e.evaluater) return e.evaluater.evaluateExpression(r);
  st(e);
}
function st(e, n) {
  const t = new ie("Cannot handle MDX estrees without `createEvaluater`", {
    ancestors: e.ancestors,
    place: n,
    ruleId: "mdx-estree",
    source: "hast-util-to-jsx-runtime",
  });
  throw ((t.file = e.filePath || void 0), (t.url = ci + "#cannot-handle-mdx-estrees-without-createevaluater"), t);
}
function Hs(e) {
  const n = {};
  let t;
  for (t in e) Fn.call(e, t) && (n[$s(t)] = e[t]);
  return n;
}
function $s(e) {
  let n = e.replace(js, Us);
  return (n.slice(0, 3) === "ms-" && (n = "-" + n), n);
}
function Us(e) {
  return "-" + e.toLowerCase();
}
const nn = {
    action: ["form"],
    cite: ["blockquote", "del", "ins", "q"],
    data: ["object"],
    formAction: ["button", "input"],
    href: ["a", "area", "base", "link"],
    icon: ["menuitem"],
    itemId: null,
    manifest: ["html"],
    ping: ["a", "area"],
    poster: ["video"],
    src: ["audio", "embed", "iframe", "img", "input", "script", "source", "track", "video"],
  },
  qs = {};
function _n(e, n) {
  const t = qs,
    r = typeof t.includeImageAlt == "boolean" ? t.includeImageAlt : !0,
    i = typeof t.includeHtml == "boolean" ? t.includeHtml : !0;
  return mi(e, r, i);
}
function mi(e, n, t) {
  if (Vs(e)) {
    if ("value" in e) return e.type === "html" && !t ? "" : e.value;
    if (n && "alt" in e && e.alt) return e.alt;
    if ("children" in e) return ur(e.children, n, t);
  }
  return Array.isArray(e) ? ur(e, n, t) : "";
}
function ur(e, n, t) {
  const r = [];
  let i = -1;
  for (; ++i < e.length;) r[i] = mi(e[i], n, t);
  return r.join("");
}
function Vs(e) {
  return !!(e && typeof e == "object");
}
const cr = document.createElement("i");
function Bn(e) {
  const n = "&" + e + ";";
  cr.innerHTML = n;
  const t = cr.textContent;
  return (t.charCodeAt(t.length - 1) === 59 && e !== "semi") || t === n ? !1 : t;
}
function fe(e, n, t, r) {
  const i = e.length;
  let s = 0,
    l;
  if ((n < 0 ? (n = -n > i ? 0 : i + n) : (n = n > i ? i : n), (t = t > 0 ? t : 0), r.length < 1e4))
    ((l = Array.from(r)), l.unshift(n, t), e.splice(...l));
  else
    for (t && e.splice(n, t); s < r.length;)
      ((l = r.slice(s, s + 1e4)), l.unshift(n, 0), e.splice(...l), (s += 1e4), (n += 1e4));
}
function de(e, n) {
  return e.length > 0 ? (fe(e, e.length, 0, n), e) : n;
}
const hr = {}.hasOwnProperty;
function di(e) {
  const n = {};
  let t = -1;
  for (; ++t < e.length;) Ws(n, e[t]);
  return n;
}
function Ws(e, n) {
  let t;
  for (t in n) {
    const i = (hr.call(e, t) ? e[t] : void 0) || (e[t] = {}),
      s = n[t];
    let l;
    if (s)
      for (l in s) {
        hr.call(i, l) || (i[l] = []);
        const o = s[l];
        Ys(i[l], Array.isArray(o) ? o : o ? [o] : []);
      }
  }
}
function Ys(e, n) {
  let t = -1;
  const r = [];
  for (; ++t < n.length;) (n[t].add === "after" ? e : r).push(n[t]);
  fe(e, 0, 0, r);
}
function gi(e, n) {
  const t = Number.parseInt(e, n);
  return t < 9 ||
    t === 11 ||
    (t > 13 && t < 32) ||
    (t > 126 && t < 160) ||
    (t > 55295 && t < 57344) ||
    (t > 64975 && t < 65008) ||
    (t & 65535) === 65535 ||
    (t & 65535) === 65534 ||
    t > 1114111
    ? "�"
    : String.fromCodePoint(t);
}
function ye(e) {
  return e
    .replace(/[\t\n\r ]+/g, " ")
    .replace(/^ | $/g, "")
    .toLowerCase()
    .toUpperCase();
}
const le = Le(/[A-Za-z]/),
  re = Le(/[\dA-Za-z]/),
  Gs = Le(/[#-'*+\--9=?A-Z^-~]/);
function zt(e) {
  return e !== null && (e < 32 || e === 127);
}
const jn = Le(/\d/),
  Js = Le(/[\dA-Fa-f]/),
  Xs = Le(/[!-/:-@[-`{-~]/);
function L(e) {
  return e !== null && e < -2;
}
function G(e) {
  return e !== null && (e < 0 || e === 32);
}
function $(e) {
  return e === -2 || e === -1 || e === 32;
}
const Vt = Le(new RegExp("\\p{P}|\\p{S}", "u")),
  _e = Le(/\s/);
function Le(e) {
  return n;
  function n(t) {
    return t !== null && t > -1 && e.test(String.fromCharCode(t));
  }
}
function Ge(e) {
  const n = [];
  let t = -1,
    r = 0,
    i = 0;
  for (; ++t < e.length;) {
    const s = e.charCodeAt(t);
    let l = "";
    if (s === 37 && re(e.charCodeAt(t + 1)) && re(e.charCodeAt(t + 2))) i = 2;
    else if (s < 128) /[!#$&-;=?-Z_a-z~]/.test(String.fromCharCode(s)) || (l = String.fromCharCode(s));
    else if (s > 55295 && s < 57344) {
      const o = e.charCodeAt(t + 1);
      s < 56320 && o > 56319 && o < 57344 ? ((l = String.fromCharCode(s, o)), (i = 1)) : (l = "�");
    } else l = String.fromCharCode(s);
    (l && (n.push(e.slice(r, t), encodeURIComponent(l)), (r = t + i + 1), (l = "")), i && ((t += i), (i = 0)));
  }
  return n.join("") + e.slice(r);
}
function V(e, n, t, r) {
  const i = r ? r - 1 : Number.POSITIVE_INFINITY;
  let s = 0;
  return l;
  function l(a) {
    return $(a) ? (e.enter(t), o(a)) : n(a);
  }
  function o(a) {
    return $(a) && s++ < i ? (e.consume(a), o) : (e.exit(t), n(a));
  }
}
const Ks = { tokenize: Qs };
function Qs(e) {
  const n = e.attempt(this.parser.constructs.contentInitial, r, i);
  let t;
  return n;
  function r(o) {
    if (o === null) {
      e.consume(o);
      return;
    }
    return (e.enter("lineEnding"), e.consume(o), e.exit("lineEnding"), V(e, n, "linePrefix"));
  }
  function i(o) {
    return (e.enter("paragraph"), s(o));
  }
  function s(o) {
    const a = e.enter("chunkText", { contentType: "text", previous: t });
    return (t && (t.next = a), (t = a), l(o));
  }
  function l(o) {
    if (o === null) {
      (e.exit("chunkText"), e.exit("paragraph"), e.consume(o));
      return;
    }
    return L(o) ? (e.consume(o), e.exit("chunkText"), s) : (e.consume(o), l);
  }
}
const Zs = { tokenize: eo },
  pr = { tokenize: to };
function eo(e) {
  const n = this,
    t = [];
  let r = 0,
    i,
    s,
    l;
  return o;
  function o(E) {
    if (r < t.length) {
      const z = t[r];
      return ((n.containerState = z[1]), e.attempt(z[0].continuation, a, u)(E));
    }
    return u(E);
  }
  function a(E) {
    if ((r++, n.containerState._closeFlow)) {
      ((n.containerState._closeFlow = void 0), i && v());
      const z = n.events.length;
      let F = z,
        C;
      for (; F--;)
        if (n.events[F][0] === "exit" && n.events[F][1].type === "chunkFlow") {
          C = n.events[F][1].end;
          break;
        }
      w(r);
      let R = z;
      for (; R < n.events.length;) ((n.events[R][1].end = { ...C }), R++);
      return (fe(n.events, F + 1, 0, n.events.slice(z)), (n.events.length = R), u(E));
    }
    return o(E);
  }
  function u(E) {
    if (r === t.length) {
      if (!i) return m(E);
      if (i.currentConstruct && i.currentConstruct.concrete) return g(E);
      n.interrupt = !!(i.currentConstruct && !i._gfmTableDynamicInterruptHack);
    }
    return ((n.containerState = {}), e.check(pr, h, c)(E));
  }
  function h(E) {
    return (i && v(), w(r), m(E));
  }
  function c(E) {
    return ((n.parser.lazy[n.now().line] = r !== t.length), (l = n.now().offset), g(E));
  }
  function m(E) {
    return ((n.containerState = {}), e.attempt(pr, f, g)(E));
  }
  function f(E) {
    return (r++, t.push([n.currentConstruct, n.containerState]), m(E));
  }
  function g(E) {
    if (E === null) {
      (i && v(), w(0), e.consume(E));
      return;
    }
    return (
      (i = i || n.parser.flow(n.now())),
      e.enter("chunkFlow", { _tokenizer: i, contentType: "flow", previous: s }),
      y(E)
    );
  }
  function y(E) {
    if (E === null) {
      (j(e.exit("chunkFlow"), !0), w(0), e.consume(E));
      return;
    }
    return L(E) ? (e.consume(E), j(e.exit("chunkFlow")), (r = 0), (n.interrupt = void 0), o) : (e.consume(E), y);
  }
  function j(E, z) {
    const F = n.sliceStream(E);
    if (
      (z && F.push(null),
      (E.previous = s),
      s && (s.next = E),
      (s = E),
      i.defineSkip(E.start),
      i.write(F),
      n.parser.lazy[E.start.line])
    ) {
      let C = i.events.length;
      for (; C--;)
        if (i.events[C][1].start.offset < l && (!i.events[C][1].end || i.events[C][1].end.offset > l)) return;
      const R = n.events.length;
      let W = R,
        M,
        k;
      for (; W--;)
        if (n.events[W][0] === "exit" && n.events[W][1].type === "chunkFlow") {
          if (M) {
            k = n.events[W][1].end;
            break;
          }
          M = !0;
        }
      for (w(r), C = R; C < n.events.length;) ((n.events[C][1].end = { ...k }), C++);
      (fe(n.events, W + 1, 0, n.events.slice(R)), (n.events.length = C));
    }
  }
  function w(E) {
    let z = t.length;
    for (; z-- > E;) {
      const F = t[z];
      ((n.containerState = F[1]), F[0].exit.call(n, e));
    }
    t.length = E;
  }
  function v() {
    (i.write([null]), (s = void 0), (i = void 0), (n.containerState._closeFlow = void 0));
  }
}
function to(e, n, t) {
  return V(
    e,
    e.attempt(this.parser.constructs.document, n, t),
    "linePrefix",
    this.parser.constructs.disable.null.includes("codeIndented") ? void 0 : 4,
  );
}
function We(e) {
  if (e === null || G(e) || _e(e)) return 1;
  if (Vt(e)) return 2;
}
function Wt(e, n, t) {
  const r = [];
  let i = -1;
  for (; ++i < e.length;) {
    const s = e[i].resolveAll;
    s && !r.includes(s) && ((n = s(n, t)), r.push(s));
  }
  return n;
}
const En = { name: "attention", resolveAll: no, tokenize: ro };
function no(e, n) {
  let t = -1,
    r,
    i,
    s,
    l,
    o,
    a,
    u,
    h;
  for (; ++t < e.length;)
    if (e[t][0] === "enter" && e[t][1].type === "attentionSequence" && e[t][1]._close) {
      for (r = t; r--;)
        if (
          e[r][0] === "exit" &&
          e[r][1].type === "attentionSequence" &&
          e[r][1]._open &&
          n.sliceSerialize(e[r][1]).charCodeAt(0) === n.sliceSerialize(e[t][1]).charCodeAt(0)
        ) {
          if (
            (e[r][1]._close || e[t][1]._open) &&
            (e[t][1].end.offset - e[t][1].start.offset) % 3 &&
            !((e[r][1].end.offset - e[r][1].start.offset + e[t][1].end.offset - e[t][1].start.offset) % 3)
          )
            continue;
          a = e[r][1].end.offset - e[r][1].start.offset > 1 && e[t][1].end.offset - e[t][1].start.offset > 1 ? 2 : 1;
          const c = { ...e[r][1].end },
            m = { ...e[t][1].start };
          (fr(c, -a),
            fr(m, a),
            (l = { type: a > 1 ? "strongSequence" : "emphasisSequence", start: c, end: { ...e[r][1].end } }),
            (o = { type: a > 1 ? "strongSequence" : "emphasisSequence", start: { ...e[t][1].start }, end: m }),
            (s = { type: a > 1 ? "strongText" : "emphasisText", start: { ...e[r][1].end }, end: { ...e[t][1].start } }),
            (i = { type: a > 1 ? "strong" : "emphasis", start: { ...l.start }, end: { ...o.end } }),
            (e[r][1].end = { ...l.start }),
            (e[t][1].start = { ...o.end }),
            (u = []),
            e[r][1].end.offset - e[r][1].start.offset &&
              (u = de(u, [
                ["enter", e[r][1], n],
                ["exit", e[r][1], n],
              ])),
            (u = de(u, [
              ["enter", i, n],
              ["enter", l, n],
              ["exit", l, n],
              ["enter", s, n],
            ])),
            (u = de(u, Wt(n.parser.constructs.insideSpan.null, e.slice(r + 1, t), n))),
            (u = de(u, [
              ["exit", s, n],
              ["enter", o, n],
              ["exit", o, n],
              ["exit", i, n],
            ])),
            e[t][1].end.offset - e[t][1].start.offset
              ? ((h = 2),
                (u = de(u, [
                  ["enter", e[t][1], n],
                  ["exit", e[t][1], n],
                ])))
              : (h = 0),
            fe(e, r - 1, t - r + 3, u),
            (t = r + u.length - h - 2));
          break;
        }
    }
  for (t = -1; ++t < e.length;) e[t][1].type === "attentionSequence" && (e[t][1].type = "data");
  return e;
}
function ro(e, n) {
  const t = this.parser.constructs.attentionMarkers.null,
    r = this.previous,
    i = We(r);
  let s;
  return l;
  function l(a) {
    return ((s = a), e.enter("attentionSequence"), o(a));
  }
  function o(a) {
    if (a === s) return (e.consume(a), o);
    const u = e.exit("attentionSequence"),
      h = We(a),
      c = !h || (h === 2 && i) || t.includes(a),
      m = !i || (i === 2 && h) || t.includes(r);
    return ((u._open = !!(s === 42 ? c : c && (i || !m))), (u._close = !!(s === 42 ? m : m && (h || !c))), n(a));
  }
}
function fr(e, n) {
  ((e.column += n), (e.offset += n), (e._bufferIndex += n));
}
const io = { name: "autolink", tokenize: lo };
function lo(e, n, t) {
  let r = 0;
  return i;
  function i(f) {
    return (
      e.enter("autolink"),
      e.enter("autolinkMarker"),
      e.consume(f),
      e.exit("autolinkMarker"),
      e.enter("autolinkProtocol"),
      s
    );
  }
  function s(f) {
    return le(f) ? (e.consume(f), l) : f === 64 ? t(f) : u(f);
  }
  function l(f) {
    return f === 43 || f === 45 || f === 46 || re(f) ? ((r = 1), o(f)) : u(f);
  }
  function o(f) {
    return f === 58
      ? (e.consume(f), (r = 0), a)
      : (f === 43 || f === 45 || f === 46 || re(f)) && r++ < 32
        ? (e.consume(f), o)
        : ((r = 0), u(f));
  }
  function a(f) {
    return f === 62
      ? (e.exit("autolinkProtocol"),
        e.enter("autolinkMarker"),
        e.consume(f),
        e.exit("autolinkMarker"),
        e.exit("autolink"),
        n)
      : f === null || f === 32 || f === 60 || zt(f)
        ? t(f)
        : (e.consume(f), a);
  }
  function u(f) {
    return f === 64 ? (e.consume(f), h) : Gs(f) ? (e.consume(f), u) : t(f);
  }
  function h(f) {
    return re(f) ? c(f) : t(f);
  }
  function c(f) {
    return f === 46
      ? (e.consume(f), (r = 0), h)
      : f === 62
        ? ((e.exit("autolinkProtocol").type = "autolinkEmail"),
          e.enter("autolinkMarker"),
          e.consume(f),
          e.exit("autolinkMarker"),
          e.exit("autolink"),
          n)
        : m(f);
  }
  function m(f) {
    if ((f === 45 || re(f)) && r++ < 63) {
      const g = f === 45 ? m : c;
      return (e.consume(f), g);
    }
    return t(f);
  }
}
const ut = { partial: !0, tokenize: so };
function so(e, n, t) {
  return r;
  function r(s) {
    return $(s) ? V(e, i, "linePrefix")(s) : i(s);
  }
  function i(s) {
    return s === null || L(s) ? n(s) : t(s);
  }
}
const xi = { continuation: { tokenize: ao }, exit: uo, name: "blockQuote", tokenize: oo };
function oo(e, n, t) {
  const r = this;
  return i;
  function i(l) {
    if (l === 62) {
      const o = r.containerState;
      return (
        o.open || (e.enter("blockQuote", { _container: !0 }), (o.open = !0)),
        e.enter("blockQuotePrefix"),
        e.enter("blockQuoteMarker"),
        e.consume(l),
        e.exit("blockQuoteMarker"),
        s
      );
    }
    return t(l);
  }
  function s(l) {
    return $(l)
      ? (e.enter("blockQuotePrefixWhitespace"),
        e.consume(l),
        e.exit("blockQuotePrefixWhitespace"),
        e.exit("blockQuotePrefix"),
        n)
      : (e.exit("blockQuotePrefix"), n(l));
  }
}
function ao(e, n, t) {
  const r = this;
  return i;
  function i(l) {
    return $(l)
      ? V(e, s, "linePrefix", r.parser.constructs.disable.null.includes("codeIndented") ? void 0 : 4)(l)
      : s(l);
  }
  function s(l) {
    return e.attempt(xi, n, t)(l);
  }
}
function uo(e) {
  e.exit("blockQuote");
}
const yi = { name: "characterEscape", tokenize: co };
function co(e, n, t) {
  return r;
  function r(s) {
    return (e.enter("characterEscape"), e.enter("escapeMarker"), e.consume(s), e.exit("escapeMarker"), i);
  }
  function i(s) {
    return Xs(s)
      ? (e.enter("characterEscapeValue"), e.consume(s), e.exit("characterEscapeValue"), e.exit("characterEscape"), n)
      : t(s);
  }
}
const ki = { name: "characterReference", tokenize: ho };
function ho(e, n, t) {
  const r = this;
  let i = 0,
    s,
    l;
  return o;
  function o(c) {
    return (
      e.enter("characterReference"),
      e.enter("characterReferenceMarker"),
      e.consume(c),
      e.exit("characterReferenceMarker"),
      a
    );
  }
  function a(c) {
    return c === 35
      ? (e.enter("characterReferenceMarkerNumeric"), e.consume(c), e.exit("characterReferenceMarkerNumeric"), u)
      : (e.enter("characterReferenceValue"), (s = 31), (l = re), h(c));
  }
  function u(c) {
    return c === 88 || c === 120
      ? (e.enter("characterReferenceMarkerHexadecimal"),
        e.consume(c),
        e.exit("characterReferenceMarkerHexadecimal"),
        e.enter("characterReferenceValue"),
        (s = 6),
        (l = Js),
        h)
      : (e.enter("characterReferenceValue"), (s = 7), (l = jn), h(c));
  }
  function h(c) {
    if (c === 59 && i) {
      const m = e.exit("characterReferenceValue");
      return l === re && !Bn(r.sliceSerialize(m))
        ? t(c)
        : (e.enter("characterReferenceMarker"),
          e.consume(c),
          e.exit("characterReferenceMarker"),
          e.exit("characterReference"),
          n);
    }
    return l(c) && i++ < s ? (e.consume(c), h) : t(c);
  }
}
const mr = { partial: !0, tokenize: fo },
  dr = { concrete: !0, name: "codeFenced", tokenize: po };
function po(e, n, t) {
  const r = this,
    i = { partial: !0, tokenize: F };
  let s = 0,
    l = 0,
    o;
  return a;
  function a(C) {
    return u(C);
  }
  function u(C) {
    const R = r.events[r.events.length - 1];
    return (
      (s = R && R[1].type === "linePrefix" ? R[2].sliceSerialize(R[1], !0).length : 0),
      (o = C),
      e.enter("codeFenced"),
      e.enter("codeFencedFence"),
      e.enter("codeFencedFenceSequence"),
      h(C)
    );
  }
  function h(C) {
    return C === o
      ? (l++, e.consume(C), h)
      : l < 3
        ? t(C)
        : (e.exit("codeFencedFenceSequence"), $(C) ? V(e, c, "whitespace")(C) : c(C));
  }
  function c(C) {
    return C === null || L(C)
      ? (e.exit("codeFencedFence"), r.interrupt ? n(C) : e.check(mr, y, z)(C))
      : (e.enter("codeFencedFenceInfo"), e.enter("chunkString", { contentType: "string" }), m(C));
  }
  function m(C) {
    return C === null || L(C)
      ? (e.exit("chunkString"), e.exit("codeFencedFenceInfo"), c(C))
      : $(C)
        ? (e.exit("chunkString"), e.exit("codeFencedFenceInfo"), V(e, f, "whitespace")(C))
        : C === 96 && C === o
          ? t(C)
          : (e.consume(C), m);
  }
  function f(C) {
    return C === null || L(C)
      ? c(C)
      : (e.enter("codeFencedFenceMeta"), e.enter("chunkString", { contentType: "string" }), g(C));
  }
  function g(C) {
    return C === null || L(C)
      ? (e.exit("chunkString"), e.exit("codeFencedFenceMeta"), c(C))
      : C === 96 && C === o
        ? t(C)
        : (e.consume(C), g);
  }
  function y(C) {
    return e.attempt(i, z, j)(C);
  }
  function j(C) {
    return (e.enter("lineEnding"), e.consume(C), e.exit("lineEnding"), w);
  }
  function w(C) {
    return s > 0 && $(C) ? V(e, v, "linePrefix", s + 1)(C) : v(C);
  }
  function v(C) {
    return C === null || L(C) ? e.check(mr, y, z)(C) : (e.enter("codeFlowValue"), E(C));
  }
  function E(C) {
    return C === null || L(C) ? (e.exit("codeFlowValue"), v(C)) : (e.consume(C), E);
  }
  function z(C) {
    return (e.exit("codeFenced"), n(C));
  }
  function F(C, R, W) {
    let M = 0;
    return k;
    function k(U) {
      return (C.enter("lineEnding"), C.consume(U), C.exit("lineEnding"), N);
    }
    function N(U) {
      return (
        C.enter("codeFencedFence"),
        $(U) ? V(C, P, "linePrefix", r.parser.constructs.disable.null.includes("codeIndented") ? void 0 : 4)(U) : P(U)
      );
    }
    function P(U) {
      return U === o ? (C.enter("codeFencedFenceSequence"), Y(U)) : W(U);
    }
    function Y(U) {
      return U === o
        ? (M++, C.consume(U), Y)
        : M >= l
          ? (C.exit("codeFencedFenceSequence"), $(U) ? V(C, J, "whitespace")(U) : J(U))
          : W(U);
    }
    function J(U) {
      return U === null || L(U) ? (C.exit("codeFencedFence"), R(U)) : W(U);
    }
  }
}
function fo(e, n, t) {
  const r = this;
  return i;
  function i(l) {
    return l === null ? t(l) : (e.enter("lineEnding"), e.consume(l), e.exit("lineEnding"), s);
  }
  function s(l) {
    return r.parser.lazy[r.now().line] ? t(l) : n(l);
  }
}
const rn = { name: "codeIndented", tokenize: go },
  mo = { partial: !0, tokenize: xo };
function go(e, n, t) {
  const r = this;
  return i;
  function i(u) {
    return (e.enter("codeIndented"), V(e, s, "linePrefix", 5)(u));
  }
  function s(u) {
    const h = r.events[r.events.length - 1];
    return h && h[1].type === "linePrefix" && h[2].sliceSerialize(h[1], !0).length >= 4 ? l(u) : t(u);
  }
  function l(u) {
    return u === null ? a(u) : L(u) ? e.attempt(mo, l, a)(u) : (e.enter("codeFlowValue"), o(u));
  }
  function o(u) {
    return u === null || L(u) ? (e.exit("codeFlowValue"), l(u)) : (e.consume(u), o);
  }
  function a(u) {
    return (e.exit("codeIndented"), n(u));
  }
}
function xo(e, n, t) {
  const r = this;
  return i;
  function i(l) {
    return r.parser.lazy[r.now().line]
      ? t(l)
      : L(l)
        ? (e.enter("lineEnding"), e.consume(l), e.exit("lineEnding"), i)
        : V(e, s, "linePrefix", 5)(l);
  }
  function s(l) {
    const o = r.events[r.events.length - 1];
    return o && o[1].type === "linePrefix" && o[2].sliceSerialize(o[1], !0).length >= 4 ? n(l) : L(l) ? i(l) : t(l);
  }
}
const yo = { name: "codeText", previous: bo, resolve: ko, tokenize: wo };
function ko(e) {
  let n = e.length - 4,
    t = 3,
    r,
    i;
  if (
    (e[t][1].type === "lineEnding" || e[t][1].type === "space") &&
    (e[n][1].type === "lineEnding" || e[n][1].type === "space")
  ) {
    for (r = t; ++r < n;)
      if (e[r][1].type === "codeTextData") {
        ((e[t][1].type = "codeTextPadding"), (e[n][1].type = "codeTextPadding"), (t += 2), (n -= 2));
        break;
      }
  }
  for (r = t - 1, n++; ++r <= n;)
    i === void 0
      ? r !== n && e[r][1].type !== "lineEnding" && (i = r)
      : (r === n || e[r][1].type === "lineEnding") &&
        ((e[i][1].type = "codeTextData"),
        r !== i + 2 && ((e[i][1].end = e[r - 1][1].end), e.splice(i + 2, r - i - 2), (n -= r - i - 2), (r = i + 2)),
        (i = void 0));
  return e;
}
function bo(e) {
  return e !== 96 || this.events[this.events.length - 1][1].type === "characterEscape";
}
function wo(e, n, t) {
  let r = 0,
    i,
    s;
  return l;
  function l(c) {
    return (e.enter("codeText"), e.enter("codeTextSequence"), o(c));
  }
  function o(c) {
    return c === 96 ? (e.consume(c), r++, o) : (e.exit("codeTextSequence"), a(c));
  }
  function a(c) {
    return c === null
      ? t(c)
      : c === 32
        ? (e.enter("space"), e.consume(c), e.exit("space"), a)
        : c === 96
          ? ((s = e.enter("codeTextSequence")), (i = 0), h(c))
          : L(c)
            ? (e.enter("lineEnding"), e.consume(c), e.exit("lineEnding"), a)
            : (e.enter("codeTextData"), u(c));
  }
  function u(c) {
    return c === null || c === 32 || c === 96 || L(c) ? (e.exit("codeTextData"), a(c)) : (e.consume(c), u);
  }
  function h(c) {
    return c === 96
      ? (e.consume(c), i++, h)
      : i === r
        ? (e.exit("codeTextSequence"), e.exit("codeText"), n(c))
        : ((s.type = "codeTextData"), u(c));
  }
}
class So {
  constructor(n) {
    ((this.left = n ? [...n] : []), (this.right = []));
  }
  get(n) {
    if (n < 0 || n >= this.left.length + this.right.length)
      throw new RangeError(
        "Cannot access index `" + n + "` in a splice buffer of size `" + (this.left.length + this.right.length) + "`",
      );
    return n < this.left.length ? this.left[n] : this.right[this.right.length - n + this.left.length - 1];
  }
  get length() {
    return this.left.length + this.right.length;
  }
  shift() {
    return (this.setCursor(0), this.right.pop());
  }
  slice(n, t) {
    const r = t ?? Number.POSITIVE_INFINITY;
    return r < this.left.length
      ? this.left.slice(n, r)
      : n > this.left.length
        ? this.right.slice(this.right.length - r + this.left.length, this.right.length - n + this.left.length).reverse()
        : this.left.slice(n).concat(this.right.slice(this.right.length - r + this.left.length).reverse());
  }
  splice(n, t, r) {
    const i = t || 0;
    this.setCursor(Math.trunc(n));
    const s = this.right.splice(this.right.length - i, Number.POSITIVE_INFINITY);
    return (r && et(this.left, r), s.reverse());
  }
  pop() {
    return (this.setCursor(Number.POSITIVE_INFINITY), this.left.pop());
  }
  push(n) {
    (this.setCursor(Number.POSITIVE_INFINITY), this.left.push(n));
  }
  pushMany(n) {
    (this.setCursor(Number.POSITIVE_INFINITY), et(this.left, n));
  }
  unshift(n) {
    (this.setCursor(0), this.right.push(n));
  }
  unshiftMany(n) {
    (this.setCursor(0), et(this.right, n.reverse()));
  }
  setCursor(n) {
    if (!(
      n === this.left.length ||
      (n > this.left.length && this.right.length === 0) ||
      (n < 0 && this.left.length === 0)
    ))
      if (n < this.left.length) {
        const t = this.left.splice(n, Number.POSITIVE_INFINITY);
        et(this.right, t.reverse());
      } else {
        const t = this.right.splice(this.left.length + this.right.length - n, Number.POSITIVE_INFINITY);
        et(this.left, t.reverse());
      }
  }
}
function et(e, n) {
  let t = 0;
  if (n.length < 1e4) e.push(...n);
  else for (; t < n.length;) (e.push(...n.slice(t, t + 1e4)), (t += 1e4));
}
function bi(e) {
  const n = {};
  let t = -1,
    r,
    i,
    s,
    l,
    o,
    a,
    u;
  const h = new So(e);
  for (; ++t < h.length;) {
    for (; t in n;) t = n[t];
    if (
      ((r = h.get(t)),
      t &&
        r[1].type === "chunkFlow" &&
        h.get(t - 1)[1].type === "listItemPrefix" &&
        ((a = r[1]._tokenizer.events),
        (s = 0),
        s < a.length && a[s][1].type === "lineEndingBlank" && (s += 2),
        s < a.length && a[s][1].type === "content"))
    )
      for (; ++s < a.length && a[s][1].type !== "content";)
        a[s][1].type === "chunkText" && ((a[s][1]._isInFirstContentOfListItem = !0), s++);
    if (r[0] === "enter") r[1].contentType && (Object.assign(n, Co(h, t)), (t = n[t]), (u = !0));
    else if (r[1]._container) {
      for (s = t, i = void 0; s--;)
        if (((l = h.get(s)), l[1].type === "lineEnding" || l[1].type === "lineEndingBlank"))
          l[0] === "enter" && (i && (h.get(i)[1].type = "lineEndingBlank"), (l[1].type = "lineEnding"), (i = s));
        else if (!(l[1].type === "linePrefix" || l[1].type === "listItemIndent")) break;
      i && ((r[1].end = { ...h.get(i)[1].start }), (o = h.slice(i, t)), o.unshift(r), h.splice(i, t - i + 1, o));
    }
  }
  return (fe(e, 0, Number.POSITIVE_INFINITY, h.slice(0)), !u);
}
function Co(e, n) {
  const t = e.get(n)[1],
    r = e.get(n)[2];
  let i = n - 1;
  const s = [];
  let l = t._tokenizer;
  l || ((l = r.parser[t.contentType](t.start)), t._contentTypeTextTrailing && (l._contentTypeTextTrailing = !0));
  const o = l.events,
    a = [],
    u = {};
  let h,
    c,
    m = -1,
    f = t,
    g = 0,
    y = 0;
  const j = [y];
  for (; f;) {
    for (; e.get(++i)[1] !== f;);
    (s.push(i),
      f._tokenizer ||
        ((h = r.sliceStream(f)),
        f.next || h.push(null),
        c && l.defineSkip(f.start),
        f._isInFirstContentOfListItem && (l._gfmTasklistFirstContentOfListItem = !0),
        l.write(h),
        f._isInFirstContentOfListItem && (l._gfmTasklistFirstContentOfListItem = void 0)),
      (c = f),
      (f = f.next));
  }
  for (f = t; ++m < o.length;)
    o[m][0] === "exit" &&
      o[m - 1][0] === "enter" &&
      o[m][1].type === o[m - 1][1].type &&
      o[m][1].start.line !== o[m][1].end.line &&
      ((y = m + 1), j.push(y), (f._tokenizer = void 0), (f.previous = void 0), (f = f.next));
  for (l.events = [], f ? ((f._tokenizer = void 0), (f.previous = void 0)) : j.pop(), m = j.length; m--;) {
    const w = o.slice(j[m], j[m + 1]),
      v = s.pop();
    (a.push([v, v + w.length - 1]), e.splice(v, 2, w));
  }
  for (a.reverse(), m = -1; ++m < a.length;) ((u[g + a[m][0]] = g + a[m][1]), (g += a[m][1] - a[m][0] - 1));
  return u;
}
const vo = { resolve: Eo, tokenize: To },
  jo = { partial: !0, tokenize: Io };
function Eo(e) {
  return (bi(e), e);
}
function To(e, n) {
  let t;
  return r;
  function r(o) {
    return (e.enter("content"), (t = e.enter("chunkContent", { contentType: "content" })), i(o));
  }
  function i(o) {
    return o === null ? s(o) : L(o) ? e.check(jo, l, s)(o) : (e.consume(o), i);
  }
  function s(o) {
    return (e.exit("chunkContent"), e.exit("content"), n(o));
  }
  function l(o) {
    return (
      e.consume(o),
      e.exit("chunkContent"),
      (t.next = e.enter("chunkContent", { contentType: "content", previous: t })),
      (t = t.next),
      i
    );
  }
}
function Io(e, n, t) {
  const r = this;
  return i;
  function i(l) {
    return (e.exit("chunkContent"), e.enter("lineEnding"), e.consume(l), e.exit("lineEnding"), V(e, s, "linePrefix"));
  }
  function s(l) {
    if (l === null || L(l)) return t(l);
    const o = r.events[r.events.length - 1];
    return !r.parser.constructs.disable.null.includes("codeIndented") &&
      o &&
      o[1].type === "linePrefix" &&
      o[2].sliceSerialize(o[1], !0).length >= 4
      ? n(l)
      : e.interrupt(r.parser.constructs.flow, t, n)(l);
  }
}
function wi(e, n, t, r, i, s, l, o, a) {
  const u = a || Number.POSITIVE_INFINITY;
  let h = 0;
  return c;
  function c(w) {
    return w === 60
      ? (e.enter(r), e.enter(i), e.enter(s), e.consume(w), e.exit(s), m)
      : w === null || w === 32 || w === 41 || zt(w)
        ? t(w)
        : (e.enter(r), e.enter(l), e.enter(o), e.enter("chunkString", { contentType: "string" }), y(w));
  }
  function m(w) {
    return w === 62
      ? (e.enter(s), e.consume(w), e.exit(s), e.exit(i), e.exit(r), n)
      : (e.enter(o), e.enter("chunkString", { contentType: "string" }), f(w));
  }
  function f(w) {
    return w === 62
      ? (e.exit("chunkString"), e.exit(o), m(w))
      : w === null || w === 60 || L(w)
        ? t(w)
        : (e.consume(w), w === 92 ? g : f);
  }
  function g(w) {
    return w === 60 || w === 62 || w === 92 ? (e.consume(w), f) : f(w);
  }
  function y(w) {
    return !h && (w === null || w === 41 || G(w))
      ? (e.exit("chunkString"), e.exit(o), e.exit(l), e.exit(r), n(w))
      : h < u && w === 40
        ? (e.consume(w), h++, y)
        : w === 41
          ? (e.consume(w), h--, y)
          : w === null || w === 32 || w === 40 || zt(w)
            ? t(w)
            : (e.consume(w), w === 92 ? j : y);
  }
  function j(w) {
    return w === 40 || w === 41 || w === 92 ? (e.consume(w), y) : y(w);
  }
}
function Si(e, n, t, r, i, s) {
  const l = this;
  let o = 0,
    a;
  return u;
  function u(f) {
    return (e.enter(r), e.enter(i), e.consume(f), e.exit(i), e.enter(s), h);
  }
  function h(f) {
    return o > 999 ||
      f === null ||
      f === 91 ||
      (f === 93 && !a) ||
      (f === 94 && !o && "_hiddenFootnoteSupport" in l.parser.constructs)
      ? t(f)
      : f === 93
        ? (e.exit(s), e.enter(i), e.consume(f), e.exit(i), e.exit(r), n)
        : L(f)
          ? (e.enter("lineEnding"), e.consume(f), e.exit("lineEnding"), h)
          : (e.enter("chunkString", { contentType: "string" }), c(f));
  }
  function c(f) {
    return f === null || f === 91 || f === 93 || L(f) || o++ > 999
      ? (e.exit("chunkString"), h(f))
      : (e.consume(f), a || (a = !$(f)), f === 92 ? m : c);
  }
  function m(f) {
    return f === 91 || f === 92 || f === 93 ? (e.consume(f), o++, c) : c(f);
  }
}
function Ci(e, n, t, r, i, s) {
  let l;
  return o;
  function o(m) {
    return m === 34 || m === 39 || m === 40
      ? (e.enter(r), e.enter(i), e.consume(m), e.exit(i), (l = m === 40 ? 41 : m), a)
      : t(m);
  }
  function a(m) {
    return m === l ? (e.enter(i), e.consume(m), e.exit(i), e.exit(r), n) : (e.enter(s), u(m));
  }
  function u(m) {
    return m === l
      ? (e.exit(s), a(l))
      : m === null
        ? t(m)
        : L(m)
          ? (e.enter("lineEnding"), e.consume(m), e.exit("lineEnding"), V(e, u, "linePrefix"))
          : (e.enter("chunkString", { contentType: "string" }), h(m));
  }
  function h(m) {
    return m === l || m === null || L(m) ? (e.exit("chunkString"), u(m)) : (e.consume(m), m === 92 ? c : h);
  }
  function c(m) {
    return m === l || m === 92 ? (e.consume(m), h) : h(m);
  }
}
function it(e, n) {
  let t;
  return r;
  function r(i) {
    return L(i)
      ? (e.enter("lineEnding"), e.consume(i), e.exit("lineEnding"), (t = !0), r)
      : $(i)
        ? V(e, r, t ? "linePrefix" : "lineSuffix")(i)
        : n(i);
  }
}
const Ao = { name: "definition", tokenize: No },
  Do = { partial: !0, tokenize: Po };
function No(e, n, t) {
  const r = this;
  let i;
  return s;
  function s(f) {
    return (e.enter("definition"), l(f));
  }
  function l(f) {
    return Si.call(r, e, o, t, "definitionLabel", "definitionLabelMarker", "definitionLabelString")(f);
  }
  function o(f) {
    return (
      (i = ye(r.sliceSerialize(r.events[r.events.length - 1][1]).slice(1, -1))),
      f === 58 ? (e.enter("definitionMarker"), e.consume(f), e.exit("definitionMarker"), a) : t(f)
    );
  }
  function a(f) {
    return G(f) ? it(e, u)(f) : u(f);
  }
  function u(f) {
    return wi(
      e,
      h,
      t,
      "definitionDestination",
      "definitionDestinationLiteral",
      "definitionDestinationLiteralMarker",
      "definitionDestinationRaw",
      "definitionDestinationString",
    )(f);
  }
  function h(f) {
    return e.attempt(Do, c, c)(f);
  }
  function c(f) {
    return $(f) ? V(e, m, "whitespace")(f) : m(f);
  }
  function m(f) {
    return f === null || L(f) ? (e.exit("definition"), r.parser.defined.push(i), n(f)) : t(f);
  }
}
function Po(e, n, t) {
  return r;
  function r(o) {
    return G(o) ? it(e, i)(o) : t(o);
  }
  function i(o) {
    return Ci(e, s, t, "definitionTitle", "definitionTitleMarker", "definitionTitleString")(o);
  }
  function s(o) {
    return $(o) ? V(e, l, "whitespace")(o) : l(o);
  }
  function l(o) {
    return o === null || L(o) ? n(o) : t(o);
  }
}
const zo = { name: "hardBreakEscape", tokenize: Lo };
function Lo(e, n, t) {
  return r;
  function r(s) {
    return (e.enter("hardBreakEscape"), e.consume(s), i);
  }
  function i(s) {
    return L(s) ? (e.exit("hardBreakEscape"), n(s)) : t(s);
  }
}
const Ro = { name: "headingAtx", resolve: Fo, tokenize: Mo };
function Fo(e, n) {
  let t = e.length - 2,
    r = 3,
    i,
    s;
  return (
    e[r][1].type === "whitespace" && (r += 2),
    t - 2 > r && e[t][1].type === "whitespace" && (t -= 2),
    e[t][1].type === "atxHeadingSequence" &&
      (r === t - 1 || (t - 4 > r && e[t - 2][1].type === "whitespace")) &&
      (t -= r + 1 === t ? 2 : 4),
    t > r &&
      ((i = { type: "atxHeadingText", start: e[r][1].start, end: e[t][1].end }),
      (s = { type: "chunkText", start: e[r][1].start, end: e[t][1].end, contentType: "text" }),
      fe(e, r, t - r + 1, [
        ["enter", i, n],
        ["enter", s, n],
        ["exit", s, n],
        ["exit", i, n],
      ])),
    e
  );
}
function Mo(e, n, t) {
  let r = 0;
  return i;
  function i(h) {
    return (e.enter("atxHeading"), s(h));
  }
  function s(h) {
    return (e.enter("atxHeadingSequence"), l(h));
  }
  function l(h) {
    return h === 35 && r++ < 6 ? (e.consume(h), l) : h === null || G(h) ? (e.exit("atxHeadingSequence"), o(h)) : t(h);
  }
  function o(h) {
    return h === 35
      ? (e.enter("atxHeadingSequence"), a(h))
      : h === null || L(h)
        ? (e.exit("atxHeading"), n(h))
        : $(h)
          ? V(e, o, "whitespace")(h)
          : (e.enter("atxHeadingText"), u(h));
  }
  function a(h) {
    return h === 35 ? (e.consume(h), a) : (e.exit("atxHeadingSequence"), o(h));
  }
  function u(h) {
    return h === null || h === 35 || G(h) ? (e.exit("atxHeadingText"), o(h)) : (e.consume(h), u);
  }
}
const Oo = [
    "address",
    "article",
    "aside",
    "base",
    "basefont",
    "blockquote",
    "body",
    "caption",
    "center",
    "col",
    "colgroup",
    "dd",
    "details",
    "dialog",
    "dir",
    "div",
    "dl",
    "dt",
    "fieldset",
    "figcaption",
    "figure",
    "footer",
    "form",
    "frame",
    "frameset",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "head",
    "header",
    "hr",
    "html",
    "iframe",
    "legend",
    "li",
    "link",
    "main",
    "menu",
    "menuitem",
    "nav",
    "noframes",
    "ol",
    "optgroup",
    "option",
    "p",
    "param",
    "search",
    "section",
    "summary",
    "table",
    "tbody",
    "td",
    "tfoot",
    "th",
    "thead",
    "title",
    "tr",
    "track",
    "ul",
  ],
  gr = ["pre", "script", "style", "textarea"],
  _o = { concrete: !0, name: "htmlFlow", resolveTo: $o, tokenize: Uo },
  Bo = { partial: !0, tokenize: Vo },
  Ho = { partial: !0, tokenize: qo };
function $o(e) {
  let n = e.length;
  for (; n-- && !(e[n][0] === "enter" && e[n][1].type === "htmlFlow"););
  return (
    n > 1 &&
      e[n - 2][1].type === "linePrefix" &&
      ((e[n][1].start = e[n - 2][1].start), (e[n + 1][1].start = e[n - 2][1].start), e.splice(n - 2, 2)),
    e
  );
}
function Uo(e, n, t) {
  const r = this;
  let i, s, l, o, a;
  return u;
  function u(x) {
    return h(x);
  }
  function h(x) {
    return (e.enter("htmlFlow"), e.enter("htmlFlowData"), e.consume(x), c);
  }
  function c(x) {
    return x === 33
      ? (e.consume(x), m)
      : x === 47
        ? (e.consume(x), (s = !0), y)
        : x === 63
          ? (e.consume(x), (i = 3), r.interrupt ? n : d)
          : le(x)
            ? (e.consume(x), (l = String.fromCharCode(x)), j)
            : t(x);
  }
  function m(x) {
    return x === 45
      ? (e.consume(x), (i = 2), f)
      : x === 91
        ? (e.consume(x), (i = 5), (o = 0), g)
        : le(x)
          ? (e.consume(x), (i = 4), r.interrupt ? n : d)
          : t(x);
  }
  function f(x) {
    return x === 45 ? (e.consume(x), r.interrupt ? n : d) : t(x);
  }
  function g(x) {
    const ce = "CDATA[";
    return x === ce.charCodeAt(o++) ? (e.consume(x), o === ce.length ? (r.interrupt ? n : P) : g) : t(x);
  }
  function y(x) {
    return le(x) ? (e.consume(x), (l = String.fromCharCode(x)), j) : t(x);
  }
  function j(x) {
    if (x === null || x === 47 || x === 62 || G(x)) {
      const ce = x === 47,
        ke = l.toLowerCase();
      return !ce && !s && gr.includes(ke)
        ? ((i = 1), r.interrupt ? n(x) : P(x))
        : Oo.includes(l.toLowerCase())
          ? ((i = 6), ce ? (e.consume(x), w) : r.interrupt ? n(x) : P(x))
          : ((i = 7), r.interrupt && !r.parser.lazy[r.now().line] ? t(x) : s ? v(x) : E(x));
    }
    return x === 45 || re(x) ? (e.consume(x), (l += String.fromCharCode(x)), j) : t(x);
  }
  function w(x) {
    return x === 62 ? (e.consume(x), r.interrupt ? n : P) : t(x);
  }
  function v(x) {
    return $(x) ? (e.consume(x), v) : k(x);
  }
  function E(x) {
    return x === 47
      ? (e.consume(x), k)
      : x === 58 || x === 95 || le(x)
        ? (e.consume(x), z)
        : $(x)
          ? (e.consume(x), E)
          : k(x);
  }
  function z(x) {
    return x === 45 || x === 46 || x === 58 || x === 95 || re(x) ? (e.consume(x), z) : F(x);
  }
  function F(x) {
    return x === 61 ? (e.consume(x), C) : $(x) ? (e.consume(x), F) : E(x);
  }
  function C(x) {
    return x === null || x === 60 || x === 61 || x === 62 || x === 96
      ? t(x)
      : x === 34 || x === 39
        ? (e.consume(x), (a = x), R)
        : $(x)
          ? (e.consume(x), C)
          : W(x);
  }
  function R(x) {
    return x === a ? (e.consume(x), (a = null), M) : x === null || L(x) ? t(x) : (e.consume(x), R);
  }
  function W(x) {
    return x === null || x === 34 || x === 39 || x === 47 || x === 60 || x === 61 || x === 62 || x === 96 || G(x)
      ? F(x)
      : (e.consume(x), W);
  }
  function M(x) {
    return x === 47 || x === 62 || $(x) ? E(x) : t(x);
  }
  function k(x) {
    return x === 62 ? (e.consume(x), N) : t(x);
  }
  function N(x) {
    return x === null || L(x) ? P(x) : $(x) ? (e.consume(x), N) : t(x);
  }
  function P(x) {
    return x === 45 && i === 2
      ? (e.consume(x), O)
      : x === 60 && i === 1
        ? (e.consume(x), Z)
        : x === 62 && i === 4
          ? (e.consume(x), ue)
          : x === 63 && i === 3
            ? (e.consume(x), d)
            : x === 93 && i === 5
              ? (e.consume(x), me)
              : L(x) && (i === 6 || i === 7)
                ? (e.exit("htmlFlowData"), e.check(Bo, xe, Y)(x))
                : x === null || L(x)
                  ? (e.exit("htmlFlowData"), Y(x))
                  : (e.consume(x), P);
  }
  function Y(x) {
    return e.check(Ho, J, xe)(x);
  }
  function J(x) {
    return (e.enter("lineEnding"), e.consume(x), e.exit("lineEnding"), U);
  }
  function U(x) {
    return x === null || L(x) ? Y(x) : (e.enter("htmlFlowData"), P(x));
  }
  function O(x) {
    return x === 45 ? (e.consume(x), d) : P(x);
  }
  function Z(x) {
    return x === 47 ? (e.consume(x), (l = ""), ne) : P(x);
  }
  function ne(x) {
    if (x === 62) {
      const ce = l.toLowerCase();
      return gr.includes(ce) ? (e.consume(x), ue) : P(x);
    }
    return le(x) && l.length < 8 ? (e.consume(x), (l += String.fromCharCode(x)), ne) : P(x);
  }
  function me(x) {
    return x === 93 ? (e.consume(x), d) : P(x);
  }
  function d(x) {
    return x === 62 ? (e.consume(x), ue) : x === 45 && i === 2 ? (e.consume(x), d) : P(x);
  }
  function ue(x) {
    return x === null || L(x) ? (e.exit("htmlFlowData"), xe(x)) : (e.consume(x), ue);
  }
  function xe(x) {
    return (e.exit("htmlFlow"), n(x));
  }
}
function qo(e, n, t) {
  const r = this;
  return i;
  function i(l) {
    return L(l) ? (e.enter("lineEnding"), e.consume(l), e.exit("lineEnding"), s) : t(l);
  }
  function s(l) {
    return r.parser.lazy[r.now().line] ? t(l) : n(l);
  }
}
function Vo(e, n, t) {
  return r;
  function r(i) {
    return (e.enter("lineEnding"), e.consume(i), e.exit("lineEnding"), e.attempt(ut, n, t));
  }
}
const Wo = { name: "htmlText", tokenize: Yo };
function Yo(e, n, t) {
  const r = this;
  let i, s, l;
  return o;
  function o(d) {
    return (e.enter("htmlText"), e.enter("htmlTextData"), e.consume(d), a);
  }
  function a(d) {
    return d === 33
      ? (e.consume(d), u)
      : d === 47
        ? (e.consume(d), F)
        : d === 63
          ? (e.consume(d), E)
          : le(d)
            ? (e.consume(d), W)
            : t(d);
  }
  function u(d) {
    return d === 45 ? (e.consume(d), h) : d === 91 ? (e.consume(d), (s = 0), g) : le(d) ? (e.consume(d), v) : t(d);
  }
  function h(d) {
    return d === 45 ? (e.consume(d), f) : t(d);
  }
  function c(d) {
    return d === null ? t(d) : d === 45 ? (e.consume(d), m) : L(d) ? ((l = c), Z(d)) : (e.consume(d), c);
  }
  function m(d) {
    return d === 45 ? (e.consume(d), f) : c(d);
  }
  function f(d) {
    return d === 62 ? O(d) : d === 45 ? m(d) : c(d);
  }
  function g(d) {
    const ue = "CDATA[";
    return d === ue.charCodeAt(s++) ? (e.consume(d), s === ue.length ? y : g) : t(d);
  }
  function y(d) {
    return d === null ? t(d) : d === 93 ? (e.consume(d), j) : L(d) ? ((l = y), Z(d)) : (e.consume(d), y);
  }
  function j(d) {
    return d === 93 ? (e.consume(d), w) : y(d);
  }
  function w(d) {
    return d === 62 ? O(d) : d === 93 ? (e.consume(d), w) : y(d);
  }
  function v(d) {
    return d === null || d === 62 ? O(d) : L(d) ? ((l = v), Z(d)) : (e.consume(d), v);
  }
  function E(d) {
    return d === null ? t(d) : d === 63 ? (e.consume(d), z) : L(d) ? ((l = E), Z(d)) : (e.consume(d), E);
  }
  function z(d) {
    return d === 62 ? O(d) : E(d);
  }
  function F(d) {
    return le(d) ? (e.consume(d), C) : t(d);
  }
  function C(d) {
    return d === 45 || re(d) ? (e.consume(d), C) : R(d);
  }
  function R(d) {
    return L(d) ? ((l = R), Z(d)) : $(d) ? (e.consume(d), R) : O(d);
  }
  function W(d) {
    return d === 45 || re(d) ? (e.consume(d), W) : d === 47 || d === 62 || G(d) ? M(d) : t(d);
  }
  function M(d) {
    return d === 47
      ? (e.consume(d), O)
      : d === 58 || d === 95 || le(d)
        ? (e.consume(d), k)
        : L(d)
          ? ((l = M), Z(d))
          : $(d)
            ? (e.consume(d), M)
            : O(d);
  }
  function k(d) {
    return d === 45 || d === 46 || d === 58 || d === 95 || re(d) ? (e.consume(d), k) : N(d);
  }
  function N(d) {
    return d === 61 ? (e.consume(d), P) : L(d) ? ((l = N), Z(d)) : $(d) ? (e.consume(d), N) : M(d);
  }
  function P(d) {
    return d === null || d === 60 || d === 61 || d === 62 || d === 96
      ? t(d)
      : d === 34 || d === 39
        ? (e.consume(d), (i = d), Y)
        : L(d)
          ? ((l = P), Z(d))
          : $(d)
            ? (e.consume(d), P)
            : (e.consume(d), J);
  }
  function Y(d) {
    return d === i ? (e.consume(d), (i = void 0), U) : d === null ? t(d) : L(d) ? ((l = Y), Z(d)) : (e.consume(d), Y);
  }
  function J(d) {
    return d === null || d === 34 || d === 39 || d === 60 || d === 61 || d === 96
      ? t(d)
      : d === 47 || d === 62 || G(d)
        ? M(d)
        : (e.consume(d), J);
  }
  function U(d) {
    return d === 47 || d === 62 || G(d) ? M(d) : t(d);
  }
  function O(d) {
    return d === 62 ? (e.consume(d), e.exit("htmlTextData"), e.exit("htmlText"), n) : t(d);
  }
  function Z(d) {
    return (e.exit("htmlTextData"), e.enter("lineEnding"), e.consume(d), e.exit("lineEnding"), ne);
  }
  function ne(d) {
    return $(d)
      ? V(e, me, "linePrefix", r.parser.constructs.disable.null.includes("codeIndented") ? void 0 : 4)(d)
      : me(d);
  }
  function me(d) {
    return (e.enter("htmlTextData"), l(d));
  }
}
const Hn = { name: "labelEnd", resolveAll: Ko, resolveTo: Qo, tokenize: Zo },
  Go = { tokenize: ea },
  Jo = { tokenize: ta },
  Xo = { tokenize: na };
function Ko(e) {
  let n = -1;
  const t = [];
  for (; ++n < e.length;) {
    const r = e[n][1];
    if ((t.push(e[n]), r.type === "labelImage" || r.type === "labelLink" || r.type === "labelEnd")) {
      const i = r.type === "labelImage" ? 4 : 2;
      ((r.type = "data"), (n += i));
    }
  }
  return (e.length !== t.length && fe(e, 0, e.length, t), e);
}
function Qo(e, n) {
  let t = e.length,
    r = 0,
    i,
    s,
    l,
    o;
  for (; t--;)
    if (((i = e[t][1]), s)) {
      if (i.type === "link" || (i.type === "labelLink" && i._inactive)) break;
      e[t][0] === "enter" && i.type === "labelLink" && (i._inactive = !0);
    } else if (l) {
      if (
        e[t][0] === "enter" &&
        (i.type === "labelImage" || i.type === "labelLink") &&
        !i._balanced &&
        ((s = t), i.type !== "labelLink")
      ) {
        r = 2;
        break;
      }
    } else i.type === "labelEnd" && (l = t);
  const a = {
      type: e[s][1].type === "labelLink" ? "link" : "image",
      start: { ...e[s][1].start },
      end: { ...e[e.length - 1][1].end },
    },
    u = { type: "label", start: { ...e[s][1].start }, end: { ...e[l][1].end } },
    h = { type: "labelText", start: { ...e[s + r + 2][1].end }, end: { ...e[l - 2][1].start } };
  return (
    (o = [
      ["enter", a, n],
      ["enter", u, n],
    ]),
    (o = de(o, e.slice(s + 1, s + r + 3))),
    (o = de(o, [["enter", h, n]])),
    (o = de(o, Wt(n.parser.constructs.insideSpan.null, e.slice(s + r + 4, l - 3), n))),
    (o = de(o, [["exit", h, n], e[l - 2], e[l - 1], ["exit", u, n]])),
    (o = de(o, e.slice(l + 1))),
    (o = de(o, [["exit", a, n]])),
    fe(e, s, e.length, o),
    e
  );
}
function Zo(e, n, t) {
  const r = this;
  let i = r.events.length,
    s,
    l;
  for (; i--;)
    if ((r.events[i][1].type === "labelImage" || r.events[i][1].type === "labelLink") && !r.events[i][1]._balanced) {
      s = r.events[i][1];
      break;
    }
  return o;
  function o(m) {
    return s
      ? s._inactive
        ? c(m)
        : ((l = r.parser.defined.includes(ye(r.sliceSerialize({ start: s.end, end: r.now() })))),
          e.enter("labelEnd"),
          e.enter("labelMarker"),
          e.consume(m),
          e.exit("labelMarker"),
          e.exit("labelEnd"),
          a)
      : t(m);
  }
  function a(m) {
    return m === 40 ? e.attempt(Go, h, l ? h : c)(m) : m === 91 ? e.attempt(Jo, h, l ? u : c)(m) : l ? h(m) : c(m);
  }
  function u(m) {
    return e.attempt(Xo, h, c)(m);
  }
  function h(m) {
    return n(m);
  }
  function c(m) {
    return ((s._balanced = !0), t(m));
  }
}
function ea(e, n, t) {
  return r;
  function r(c) {
    return (e.enter("resource"), e.enter("resourceMarker"), e.consume(c), e.exit("resourceMarker"), i);
  }
  function i(c) {
    return G(c) ? it(e, s)(c) : s(c);
  }
  function s(c) {
    return c === 41
      ? h(c)
      : wi(
          e,
          l,
          o,
          "resourceDestination",
          "resourceDestinationLiteral",
          "resourceDestinationLiteralMarker",
          "resourceDestinationRaw",
          "resourceDestinationString",
          32,
        )(c);
  }
  function l(c) {
    return G(c) ? it(e, a)(c) : h(c);
  }
  function o(c) {
    return t(c);
  }
  function a(c) {
    return c === 34 || c === 39 || c === 40
      ? Ci(e, u, t, "resourceTitle", "resourceTitleMarker", "resourceTitleString")(c)
      : h(c);
  }
  function u(c) {
    return G(c) ? it(e, h)(c) : h(c);
  }
  function h(c) {
    return c === 41 ? (e.enter("resourceMarker"), e.consume(c), e.exit("resourceMarker"), e.exit("resource"), n) : t(c);
  }
}
function ta(e, n, t) {
  const r = this;
  return i;
  function i(o) {
    return Si.call(r, e, s, l, "reference", "referenceMarker", "referenceString")(o);
  }
  function s(o) {
    return r.parser.defined.includes(ye(r.sliceSerialize(r.events[r.events.length - 1][1]).slice(1, -1))) ? n(o) : t(o);
  }
  function l(o) {
    return t(o);
  }
}
function na(e, n, t) {
  return r;
  function r(s) {
    return (e.enter("reference"), e.enter("referenceMarker"), e.consume(s), e.exit("referenceMarker"), i);
  }
  function i(s) {
    return s === 93
      ? (e.enter("referenceMarker"), e.consume(s), e.exit("referenceMarker"), e.exit("reference"), n)
      : t(s);
  }
}
const ra = { name: "labelStartImage", resolveAll: Hn.resolveAll, tokenize: ia };
function ia(e, n, t) {
  const r = this;
  return i;
  function i(o) {
    return (e.enter("labelImage"), e.enter("labelImageMarker"), e.consume(o), e.exit("labelImageMarker"), s);
  }
  function s(o) {
    return o === 91 ? (e.enter("labelMarker"), e.consume(o), e.exit("labelMarker"), e.exit("labelImage"), l) : t(o);
  }
  function l(o) {
    return o === 94 && "_hiddenFootnoteSupport" in r.parser.constructs ? t(o) : n(o);
  }
}
const la = { name: "labelStartLink", resolveAll: Hn.resolveAll, tokenize: sa };
function sa(e, n, t) {
  const r = this;
  return i;
  function i(l) {
    return (e.enter("labelLink"), e.enter("labelMarker"), e.consume(l), e.exit("labelMarker"), e.exit("labelLink"), s);
  }
  function s(l) {
    return l === 94 && "_hiddenFootnoteSupport" in r.parser.constructs ? t(l) : n(l);
  }
}
const ln = { name: "lineEnding", tokenize: oa };
function oa(e, n) {
  return t;
  function t(r) {
    return (e.enter("lineEnding"), e.consume(r), e.exit("lineEnding"), V(e, n, "linePrefix"));
  }
}
const At = { name: "thematicBreak", tokenize: aa };
function aa(e, n, t) {
  let r = 0,
    i;
  return s;
  function s(u) {
    return (e.enter("thematicBreak"), l(u));
  }
  function l(u) {
    return ((i = u), o(u));
  }
  function o(u) {
    return u === i
      ? (e.enter("thematicBreakSequence"), a(u))
      : r >= 3 && (u === null || L(u))
        ? (e.exit("thematicBreak"), n(u))
        : t(u);
  }
  function a(u) {
    return u === i ? (e.consume(u), r++, a) : (e.exit("thematicBreakSequence"), $(u) ? V(e, o, "whitespace")(u) : o(u));
  }
}
const oe = { continuation: { tokenize: pa }, exit: ma, name: "list", tokenize: ha },
  ua = { partial: !0, tokenize: da },
  ca = { partial: !0, tokenize: fa };
function ha(e, n, t) {
  const r = this,
    i = r.events[r.events.length - 1];
  let s = i && i[1].type === "linePrefix" ? i[2].sliceSerialize(i[1], !0).length : 0,
    l = 0;
  return o;
  function o(f) {
    const g = r.containerState.type || (f === 42 || f === 43 || f === 45 ? "listUnordered" : "listOrdered");
    if (g === "listUnordered" ? !r.containerState.marker || f === r.containerState.marker : jn(f)) {
      if (
        (r.containerState.type || ((r.containerState.type = g), e.enter(g, { _container: !0 })), g === "listUnordered")
      )
        return (e.enter("listItemPrefix"), f === 42 || f === 45 ? e.check(At, t, u)(f) : u(f));
      if (!r.interrupt || f === 49) return (e.enter("listItemPrefix"), e.enter("listItemValue"), a(f));
    }
    return t(f);
  }
  function a(f) {
    return jn(f) && ++l < 10
      ? (e.consume(f), a)
      : (!r.interrupt || l < 2) && (r.containerState.marker ? f === r.containerState.marker : f === 41 || f === 46)
        ? (e.exit("listItemValue"), u(f))
        : t(f);
  }
  function u(f) {
    return (
      e.enter("listItemMarker"),
      e.consume(f),
      e.exit("listItemMarker"),
      (r.containerState.marker = r.containerState.marker || f),
      e.check(ut, r.interrupt ? t : h, e.attempt(ua, m, c))
    );
  }
  function h(f) {
    return ((r.containerState.initialBlankLine = !0), s++, m(f));
  }
  function c(f) {
    return $(f) ? (e.enter("listItemPrefixWhitespace"), e.consume(f), e.exit("listItemPrefixWhitespace"), m) : t(f);
  }
  function m(f) {
    return ((r.containerState.size = s + r.sliceSerialize(e.exit("listItemPrefix"), !0).length), n(f));
  }
}
function pa(e, n, t) {
  const r = this;
  return ((r.containerState._closeFlow = void 0), e.check(ut, i, s));
  function i(o) {
    return (
      (r.containerState.furtherBlankLines = r.containerState.furtherBlankLines || r.containerState.initialBlankLine),
      V(e, n, "listItemIndent", r.containerState.size + 1)(o)
    );
  }
  function s(o) {
    return r.containerState.furtherBlankLines || !$(o)
      ? ((r.containerState.furtherBlankLines = void 0), (r.containerState.initialBlankLine = void 0), l(o))
      : ((r.containerState.furtherBlankLines = void 0),
        (r.containerState.initialBlankLine = void 0),
        e.attempt(ca, n, l)(o));
  }
  function l(o) {
    return (
      (r.containerState._closeFlow = !0),
      (r.interrupt = void 0),
      V(e, e.attempt(oe, n, t), "linePrefix", r.parser.constructs.disable.null.includes("codeIndented") ? void 0 : 4)(o)
    );
  }
}
function fa(e, n, t) {
  const r = this;
  return V(e, i, "listItemIndent", r.containerState.size + 1);
  function i(s) {
    const l = r.events[r.events.length - 1];
    return l && l[1].type === "listItemIndent" && l[2].sliceSerialize(l[1], !0).length === r.containerState.size
      ? n(s)
      : t(s);
  }
}
function ma(e) {
  e.exit(this.containerState.type);
}
function da(e, n, t) {
  const r = this;
  return V(e, i, "listItemPrefixWhitespace", r.parser.constructs.disable.null.includes("codeIndented") ? void 0 : 5);
  function i(s) {
    const l = r.events[r.events.length - 1];
    return !$(s) && l && l[1].type === "listItemPrefixWhitespace" ? n(s) : t(s);
  }
}
const xr = { name: "setextUnderline", resolveTo: ga, tokenize: xa };
function ga(e, n) {
  let t = e.length,
    r,
    i,
    s;
  for (; t--;)
    if (e[t][0] === "enter") {
      if (e[t][1].type === "content") {
        r = t;
        break;
      }
      e[t][1].type === "paragraph" && (i = t);
    } else (e[t][1].type === "content" && e.splice(t, 1), !s && e[t][1].type === "definition" && (s = t));
  const l = { type: "setextHeading", start: { ...e[r][1].start }, end: { ...e[e.length - 1][1].end } };
  return (
    (e[i][1].type = "setextHeadingText"),
    s
      ? (e.splice(i, 0, ["enter", l, n]), e.splice(s + 1, 0, ["exit", e[r][1], n]), (e[r][1].end = { ...e[s][1].end }))
      : (e[r][1] = l),
    e.push(["exit", l, n]),
    e
  );
}
function xa(e, n, t) {
  const r = this;
  let i;
  return s;
  function s(u) {
    let h = r.events.length,
      c;
    for (; h--;)
      if (
        r.events[h][1].type !== "lineEnding" &&
        r.events[h][1].type !== "linePrefix" &&
        r.events[h][1].type !== "content"
      ) {
        c = r.events[h][1].type === "paragraph";
        break;
      }
    return !r.parser.lazy[r.now().line] && (r.interrupt || c) ? (e.enter("setextHeadingLine"), (i = u), l(u)) : t(u);
  }
  function l(u) {
    return (e.enter("setextHeadingLineSequence"), o(u));
  }
  function o(u) {
    return u === i ? (e.consume(u), o) : (e.exit("setextHeadingLineSequence"), $(u) ? V(e, a, "lineSuffix")(u) : a(u));
  }
  function a(u) {
    return u === null || L(u) ? (e.exit("setextHeadingLine"), n(u)) : t(u);
  }
}
const ya = { tokenize: ka };
function ka(e) {
  const n = this,
    t = e.attempt(
      ut,
      r,
      e.attempt(
        this.parser.constructs.flowInitial,
        i,
        V(e, e.attempt(this.parser.constructs.flow, i, e.attempt(vo, i)), "linePrefix"),
      ),
    );
  return t;
  function r(s) {
    if (s === null) {
      e.consume(s);
      return;
    }
    return (e.enter("lineEndingBlank"), e.consume(s), e.exit("lineEndingBlank"), (n.currentConstruct = void 0), t);
  }
  function i(s) {
    if (s === null) {
      e.consume(s);
      return;
    }
    return (e.enter("lineEnding"), e.consume(s), e.exit("lineEnding"), (n.currentConstruct = void 0), t);
  }
}
const ba = { resolveAll: ji() },
  wa = vi("string"),
  Sa = vi("text");
function vi(e) {
  return { resolveAll: ji(e === "text" ? Ca : void 0), tokenize: n };
  function n(t) {
    const r = this,
      i = this.parser.constructs[e],
      s = t.attempt(i, l, o);
    return l;
    function l(h) {
      return u(h) ? s(h) : o(h);
    }
    function o(h) {
      if (h === null) {
        t.consume(h);
        return;
      }
      return (t.enter("data"), t.consume(h), a);
    }
    function a(h) {
      return u(h) ? (t.exit("data"), s(h)) : (t.consume(h), a);
    }
    function u(h) {
      if (h === null) return !0;
      const c = i[h];
      let m = -1;
      if (c)
        for (; ++m < c.length;) {
          const f = c[m];
          if (!f.previous || f.previous.call(r, r.previous)) return !0;
        }
      return !1;
    }
  }
}
function ji(e) {
  return n;
  function n(t, r) {
    let i = -1,
      s;
    for (; ++i <= t.length;)
      s === void 0
        ? t[i] && t[i][1].type === "data" && ((s = i), i++)
        : (!t[i] || t[i][1].type !== "data") &&
          (i !== s + 2 && ((t[s][1].end = t[i - 1][1].end), t.splice(s + 2, i - s - 2), (i = s + 2)), (s = void 0));
    return e ? e(t, r) : t;
  }
}
function Ca(e, n) {
  let t = 0;
  for (; ++t <= e.length;)
    if ((t === e.length || e[t][1].type === "lineEnding") && e[t - 1][1].type === "data") {
      const r = e[t - 1][1],
        i = n.sliceStream(r);
      let s = i.length,
        l = -1,
        o = 0,
        a;
      for (; s--;) {
        const u = i[s];
        if (typeof u == "string") {
          for (l = u.length; u.charCodeAt(l - 1) === 32;) (o++, l--);
          if (l) break;
          l = -1;
        } else if (u === -2) ((a = !0), o++);
        else if (u !== -1) {
          s++;
          break;
        }
      }
      if ((n._contentTypeTextTrailing && t === e.length && (o = 0), o)) {
        const u = {
          type: t === e.length || a || o < 2 ? "lineSuffix" : "hardBreakTrailing",
          start: {
            _bufferIndex: s ? l : r.start._bufferIndex + l,
            _index: r.start._index + s,
            line: r.end.line,
            column: r.end.column - o,
            offset: r.end.offset - o,
          },
          end: { ...r.end },
        };
        ((r.end = { ...u.start }),
          r.start.offset === r.end.offset
            ? Object.assign(r, u)
            : (e.splice(t, 0, ["enter", u, n], ["exit", u, n]), (t += 2)));
      }
      t++;
    }
  return e;
}
const va = {
    42: oe,
    43: oe,
    45: oe,
    48: oe,
    49: oe,
    50: oe,
    51: oe,
    52: oe,
    53: oe,
    54: oe,
    55: oe,
    56: oe,
    57: oe,
    62: xi,
  },
  ja = { 91: Ao },
  Ea = { [-2]: rn, [-1]: rn, 32: rn },
  Ta = { 35: Ro, 42: At, 45: [xr, At], 60: _o, 61: xr, 95: At, 96: dr, 126: dr },
  Ia = { 38: ki, 92: yi },
  Aa = {
    [-5]: ln,
    [-4]: ln,
    [-3]: ln,
    33: ra,
    38: ki,
    42: En,
    60: [io, Wo],
    91: la,
    92: [zo, yi],
    93: Hn,
    95: En,
    96: yo,
  },
  Da = { null: [En, ba] },
  Na = { null: [42, 95] },
  Pa = { null: [] },
  za = Object.freeze(
    Object.defineProperty(
      {
        __proto__: null,
        attentionMarkers: Na,
        contentInitial: ja,
        disable: Pa,
        document: va,
        flow: Ta,
        flowInitial: Ea,
        insideSpan: Da,
        string: Ia,
        text: Aa,
      },
      Symbol.toStringTag,
      { value: "Module" },
    ),
  );
function La(e, n, t) {
  let r = {
    _bufferIndex: -1,
    _index: 0,
    line: (t && t.line) || 1,
    column: (t && t.column) || 1,
    offset: (t && t.offset) || 0,
  };
  const i = {},
    s = [];
  let l = [],
    o = [];
  const a = { attempt: R(F), check: R(C), consume: v, enter: E, exit: z, interrupt: R(C, { interrupt: !0 }) },
    u = {
      code: null,
      containerState: {},
      defineSkip: y,
      events: [],
      now: g,
      parser: e,
      previous: null,
      sliceSerialize: m,
      sliceStream: f,
      write: c,
    };
  let h = n.tokenize.call(u, a);
  return (n.resolveAll && s.push(n), u);
  function c(N) {
    return ((l = de(l, N)), j(), l[l.length - 1] !== null ? [] : (W(n, 0), (u.events = Wt(s, u.events, u)), u.events));
  }
  function m(N, P) {
    return Fa(f(N), P);
  }
  function f(N) {
    return Ra(l, N);
  }
  function g() {
    const { _bufferIndex: N, _index: P, line: Y, column: J, offset: U } = r;
    return { _bufferIndex: N, _index: P, line: Y, column: J, offset: U };
  }
  function y(N) {
    ((i[N.line] = N.column), k());
  }
  function j() {
    let N;
    for (; r._index < l.length;) {
      const P = l[r._index];
      if (typeof P == "string")
        for (N = r._index, r._bufferIndex < 0 && (r._bufferIndex = 0); r._index === N && r._bufferIndex < P.length;)
          w(P.charCodeAt(r._bufferIndex));
      else w(P);
    }
  }
  function w(N) {
    h = h(N);
  }
  function v(N) {
    (L(N) ? (r.line++, (r.column = 1), (r.offset += N === -3 ? 2 : 1), k()) : N !== -1 && (r.column++, r.offset++),
      r._bufferIndex < 0
        ? r._index++
        : (r._bufferIndex++, r._bufferIndex === l[r._index].length && ((r._bufferIndex = -1), r._index++)),
      (u.previous = N));
  }
  function E(N, P) {
    const Y = P || {};
    return ((Y.type = N), (Y.start = g()), u.events.push(["enter", Y, u]), o.push(Y), Y);
  }
  function z(N) {
    const P = o.pop();
    return ((P.end = g()), u.events.push(["exit", P, u]), P);
  }
  function F(N, P) {
    W(N, P.from);
  }
  function C(N, P) {
    P.restore();
  }
  function R(N, P) {
    return Y;
    function Y(J, U, O) {
      let Z, ne, me, d;
      return Array.isArray(J) ? xe(J) : "tokenize" in J ? xe([J]) : ue(J);
      function ue(te) {
        return Ee;
        function Ee(be) {
          const Te = be !== null && te[be],
            Ie = be !== null && te.null,
            Re = [...(Array.isArray(Te) ? Te : Te ? [Te] : []), ...(Array.isArray(Ie) ? Ie : Ie ? [Ie] : [])];
          return xe(Re)(be);
        }
      }
      function xe(te) {
        return ((Z = te), (ne = 0), te.length === 0 ? O : x(te[ne]));
      }
      function x(te) {
        return Ee;
        function Ee(be) {
          return (
            (d = M()),
            (me = te),
            te.partial || (u.currentConstruct = te),
            te.name && u.parser.constructs.disable.null.includes(te.name)
              ? ke()
              : te.tokenize.call(P ? Object.assign(Object.create(u), P) : u, a, ce, ke)(be)
          );
        }
      }
      function ce(te) {
        return (N(me, d), U);
      }
      function ke(te) {
        return (d.restore(), ++ne < Z.length ? x(Z[ne]) : O);
      }
    }
  }
  function W(N, P) {
    (N.resolveAll && !s.includes(N) && s.push(N),
      N.resolve && fe(u.events, P, u.events.length - P, N.resolve(u.events.slice(P), u)),
      N.resolveTo && (u.events = N.resolveTo(u.events, u)));
  }
  function M() {
    const N = g(),
      P = u.previous,
      Y = u.currentConstruct,
      J = u.events.length,
      U = Array.from(o);
    return { from: J, restore: O };
    function O() {
      ((r = N), (u.previous = P), (u.currentConstruct = Y), (u.events.length = J), (o = U), k());
    }
  }
  function k() {
    r.line in i && r.column < 2 && ((r.column = i[r.line]), (r.offset += i[r.line] - 1));
  }
}
function Ra(e, n) {
  const t = n.start._index,
    r = n.start._bufferIndex,
    i = n.end._index,
    s = n.end._bufferIndex;
  let l;
  if (t === i) l = [e[t].slice(r, s)];
  else {
    if (((l = e.slice(t, i)), r > -1)) {
      const o = l[0];
      typeof o == "string" ? (l[0] = o.slice(r)) : l.shift();
    }
    s > 0 && l.push(e[i].slice(0, s));
  }
  return l;
}
function Fa(e, n) {
  let t = -1;
  const r = [];
  let i;
  for (; ++t < e.length;) {
    const s = e[t];
    let l;
    if (typeof s == "string") l = s;
    else
      switch (s) {
        case -5: {
          l = "\r";
          break;
        }
        case -4: {
          l = `
`;
          break;
        }
        case -3: {
          l = `\r
`;
          break;
        }
        case -2: {
          l = n ? " " : "	";
          break;
        }
        case -1: {
          if (!n && i) continue;
          l = " ";
          break;
        }
        default:
          l = String.fromCharCode(s);
      }
    ((i = s === -2), r.push(l));
  }
  return r.join("");
}
function Ma(e) {
  const r = {
    constructs: di([za, ...((e || {}).extensions || [])]),
    content: i(Ks),
    defined: [],
    document: i(Zs),
    flow: i(ya),
    lazy: {},
    string: i(wa),
    text: i(Sa),
  };
  return r;
  function i(s) {
    return l;
    function l(o) {
      return La(r, s, o);
    }
  }
}
function Oa(e) {
  for (; !bi(e););
  return e;
}
const yr = /[\0\t\n\r]/g;
function _a() {
  let e = 1,
    n = "",
    t = !0,
    r;
  return i;
  function i(s, l, o) {
    const a = [];
    let u, h, c, m, f;
    for (
      s = n + (typeof s == "string" ? s.toString() : new TextDecoder(l || void 0).decode(s)),
        c = 0,
        n = "",
        t && (s.charCodeAt(0) === 65279 && c++, (t = void 0));
      c < s.length;
    ) {
      if (
        ((yr.lastIndex = c),
        (u = yr.exec(s)),
        (m = u && u.index !== void 0 ? u.index : s.length),
        (f = s.charCodeAt(m)),
        !u)
      ) {
        n = s.slice(c);
        break;
      }
      if (f === 10 && c === m && r) (a.push(-3), (r = void 0));
      else
        switch ((r && (a.push(-5), (r = void 0)), c < m && (a.push(s.slice(c, m)), (e += m - c)), f)) {
          case 0: {
            (a.push(65533), e++);
            break;
          }
          case 9: {
            for (h = Math.ceil(e / 4) * 4, a.push(-2); e++ < h;) a.push(-1);
            break;
          }
          case 10: {
            (a.push(-4), (e = 1));
            break;
          }
          default:
            ((r = !0), (e = 1));
        }
      c = m + 1;
    }
    return (o && (r && a.push(-5), n && a.push(n), a.push(null)), a);
  }
}
const Ba = /\\([!-/:-@[-`{-~])|&(#(?:\d{1,7}|x[\da-f]{1,6})|[\da-z]{1,31});/gi;
function Ha(e) {
  return e.replace(Ba, $a);
}
function $a(e, n, t) {
  if (n) return n;
  if (t.charCodeAt(0) === 35) {
    const i = t.charCodeAt(1),
      s = i === 120 || i === 88;
    return gi(t.slice(s ? 2 : 1), s ? 16 : 10);
  }
  return Bn(t) || e;
}
const Ei = {}.hasOwnProperty;
function Ua(e, n, t) {
  return (
    typeof n != "string" && ((t = n), (n = void 0)),
    qa(t)(
      Oa(
        Ma(t)
          .document()
          .write(_a()(e, n, !0)),
      ),
    )
  );
}
function qa(e) {
  const n = {
    transforms: [],
    canContainEols: ["emphasis", "fragment", "heading", "paragraph", "strong"],
    enter: {
      autolink: s(mt),
      autolinkProtocol: M,
      autolinkEmail: M,
      atxHeading: s(Je),
      blockQuote: s(Ie),
      characterEscape: M,
      characterReference: M,
      codeFenced: s(Re),
      codeFencedFenceInfo: l,
      codeFencedFenceMeta: l,
      codeIndented: s(Re, l),
      codeText: s(pt, l),
      codeTextData: M,
      data: M,
      codeFlowValue: M,
      definition: s(ft),
      definitionDestinationString: l,
      definitionLabelString: l,
      definitionTitleString: l,
      emphasis: s(q),
      hardBreakEscape: s(Ae),
      hardBreakTrailing: s(Ae),
      htmlFlow: s(He, l),
      htmlFlowData: M,
      htmlText: s(He, l),
      htmlTextData: M,
      image: s(Kt),
      label: l,
      link: s(mt),
      listItem: s(gt),
      listItemValue: m,
      listOrdered: s(dt, c),
      listUnordered: s(dt),
      paragraph: s(Qt),
      reference: x,
      referenceString: l,
      resourceDestinationString: l,
      resourceTitleString: l,
      setextHeading: s(Je),
      strong: s(xt),
      thematicBreak: s(en),
    },
    exit: {
      atxHeading: a(),
      atxHeadingSequence: F,
      autolink: a(),
      autolinkEmail: Te,
      autolinkProtocol: be,
      blockQuote: a(),
      characterEscapeValue: k,
      characterReferenceMarkerHexadecimal: ke,
      characterReferenceMarkerNumeric: ke,
      characterReferenceValue: te,
      characterReference: Ee,
      codeFenced: a(j),
      codeFencedFence: y,
      codeFencedFenceInfo: f,
      codeFencedFenceMeta: g,
      codeFlowValue: k,
      codeIndented: a(w),
      codeText: a(U),
      codeTextData: k,
      data: k,
      definition: a(),
      definitionDestinationString: z,
      definitionLabelString: v,
      definitionTitleString: E,
      emphasis: a(),
      hardBreakEscape: a(P),
      hardBreakTrailing: a(P),
      htmlFlow: a(Y),
      htmlFlowData: k,
      htmlText: a(J),
      htmlTextData: k,
      image: a(Z),
      label: me,
      labelText: ne,
      lineEnding: N,
      link: a(O),
      listItem: a(),
      listOrdered: a(),
      listUnordered: a(),
      paragraph: a(),
      referenceString: ce,
      resourceDestinationString: d,
      resourceTitleString: ue,
      resource: xe,
      setextHeading: a(W),
      setextHeadingLineSequence: R,
      setextHeadingText: C,
      strong: a(),
      thematicBreak: a(),
    },
  };
  Ti(n, (e || {}).mdastExtensions || []);
  const t = {};
  return r;
  function r(S) {
    let A = { type: "root", children: [] };
    const b = { stack: [A], tokenStack: [], config: n, enter: o, exit: u, buffer: l, resume: h, data: t },
      I = [];
    let D = -1;
    for (; ++D < S.length;)
      if (S[D][1].type === "listOrdered" || S[D][1].type === "listUnordered")
        if (S[D][0] === "enter") I.push(D);
        else {
          const B = I.pop();
          D = i(S, B, D);
        }
    for (D = -1; ++D < S.length;) {
      const B = n[S[D][0]];
      Ei.call(B, S[D][1].type) &&
        B[S[D][1].type].call(Object.assign({ sliceSerialize: S[D][2].sliceSerialize }, b), S[D][1]);
    }
    if (b.tokenStack.length > 0) {
      const B = b.tokenStack[b.tokenStack.length - 1];
      (B[1] || kr).call(b, void 0, B[0]);
    }
    for (
      A.position = {
        start: ze(S.length > 0 ? S[0][1].start : { line: 1, column: 1, offset: 0 }),
        end: ze(S.length > 0 ? S[S.length - 2][1].end : { line: 1, column: 1, offset: 0 }),
      },
        D = -1;
      ++D < n.transforms.length;
    )
      A = n.transforms[D](A) || A;
    return A;
  }
  function i(S, A, b) {
    let I = A - 1,
      D = -1,
      B = !1,
      se,
      De,
      Xe,
      Ke;
    for (; ++I <= b;) {
      const he = S[I];
      switch (he[1].type) {
        case "listUnordered":
        case "listOrdered":
        case "blockQuote": {
          (he[0] === "enter" ? D++ : D--, (Ke = void 0));
          break;
        }
        case "lineEndingBlank": {
          he[0] === "enter" && (se && !Ke && !D && !Xe && (Xe = I), (Ke = void 0));
          break;
        }
        case "linePrefix":
        case "listItemValue":
        case "listItemMarker":
        case "listItemPrefix":
        case "listItemPrefixWhitespace":
          break;
        default:
          Ke = void 0;
      }
      if (
        (!D && he[0] === "enter" && he[1].type === "listItemPrefix") ||
        (D === -1 && he[0] === "exit" && (he[1].type === "listUnordered" || he[1].type === "listOrdered"))
      ) {
        if (se) {
          let $e = I;
          for (De = void 0; $e--;) {
            const Ne = S[$e];
            if (Ne[1].type === "lineEnding" || Ne[1].type === "lineEndingBlank") {
              if (Ne[0] === "exit") continue;
              (De && ((S[De][1].type = "lineEndingBlank"), (B = !0)), (Ne[1].type = "lineEnding"), (De = $e));
            } else if (!(
              Ne[1].type === "linePrefix" ||
              Ne[1].type === "blockQuotePrefix" ||
              Ne[1].type === "blockQuotePrefixWhitespace" ||
              Ne[1].type === "blockQuoteMarker" ||
              Ne[1].type === "listItemIndent"
            ))
              break;
          }
          (Xe && (!De || Xe < De) && (se._spread = !0),
            (se.end = Object.assign({}, De ? S[De][1].start : he[1].end)),
            S.splice(De || I, 0, ["exit", se, he[2]]),
            I++,
            b++);
        }
        if (he[1].type === "listItemPrefix") {
          const $e = { type: "listItem", _spread: !1, start: Object.assign({}, he[1].start), end: void 0 };
          ((se = $e), S.splice(I, 0, ["enter", $e, he[2]]), I++, b++, (Xe = void 0), (Ke = !0));
        }
      }
    }
    return ((S[A][1]._spread = B), b);
  }
  function s(S, A) {
    return b;
    function b(I) {
      (o.call(this, S(I), I), A && A.call(this, I));
    }
  }
  function l() {
    this.stack.push({ type: "fragment", children: [] });
  }
  function o(S, A, b) {
    (this.stack[this.stack.length - 1].children.push(S),
      this.stack.push(S),
      this.tokenStack.push([A, b || void 0]),
      (S.position = { start: ze(A.start), end: void 0 }));
  }
  function a(S) {
    return A;
    function A(b) {
      (S && S.call(this, b), u.call(this, b));
    }
  }
  function u(S, A) {
    const b = this.stack.pop(),
      I = this.tokenStack.pop();
    if (I) I[0].type !== S.type && (A ? A.call(this, S, I[0]) : (I[1] || kr).call(this, S, I[0]));
    else throw new Error("Cannot close `" + S.type + "` (" + rt({ start: S.start, end: S.end }) + "): it’s not open");
    b.position.end = ze(S.end);
  }
  function h() {
    return _n(this.stack.pop());
  }
  function c() {
    this.data.expectingFirstListItemValue = !0;
  }
  function m(S) {
    if (this.data.expectingFirstListItemValue) {
      const A = this.stack[this.stack.length - 2];
      ((A.start = Number.parseInt(this.sliceSerialize(S), 10)), (this.data.expectingFirstListItemValue = void 0));
    }
  }
  function f() {
    const S = this.resume(),
      A = this.stack[this.stack.length - 1];
    A.lang = S;
  }
  function g() {
    const S = this.resume(),
      A = this.stack[this.stack.length - 1];
    A.meta = S;
  }
  function y() {
    this.data.flowCodeInside || (this.buffer(), (this.data.flowCodeInside = !0));
  }
  function j() {
    const S = this.resume(),
      A = this.stack[this.stack.length - 1];
    ((A.value = S.replace(/^(\r?\n|\r)|(\r?\n|\r)$/g, "")), (this.data.flowCodeInside = void 0));
  }
  function w() {
    const S = this.resume(),
      A = this.stack[this.stack.length - 1];
    A.value = S.replace(/(\r?\n|\r)$/g, "");
  }
  function v(S) {
    const A = this.resume(),
      b = this.stack[this.stack.length - 1];
    ((b.label = A), (b.identifier = ye(this.sliceSerialize(S)).toLowerCase()));
  }
  function E() {
    const S = this.resume(),
      A = this.stack[this.stack.length - 1];
    A.title = S;
  }
  function z() {
    const S = this.resume(),
      A = this.stack[this.stack.length - 1];
    A.url = S;
  }
  function F(S) {
    const A = this.stack[this.stack.length - 1];
    if (!A.depth) {
      const b = this.sliceSerialize(S).length;
      A.depth = b;
    }
  }
  function C() {
    this.data.setextHeadingSlurpLineEnding = !0;
  }
  function R(S) {
    const A = this.stack[this.stack.length - 1];
    A.depth = this.sliceSerialize(S).codePointAt(0) === 61 ? 1 : 2;
  }
  function W() {
    this.data.setextHeadingSlurpLineEnding = void 0;
  }
  function M(S) {
    const b = this.stack[this.stack.length - 1].children;
    let I = b[b.length - 1];
    ((!I || I.type !== "text") && ((I = Zt()), (I.position = { start: ze(S.start), end: void 0 }), b.push(I)),
      this.stack.push(I));
  }
  function k(S) {
    const A = this.stack.pop();
    ((A.value += this.sliceSerialize(S)), (A.position.end = ze(S.end)));
  }
  function N(S) {
    const A = this.stack[this.stack.length - 1];
    if (this.data.atHardBreak) {
      const b = A.children[A.children.length - 1];
      ((b.position.end = ze(S.end)), (this.data.atHardBreak = void 0));
      return;
    }
    !this.data.setextHeadingSlurpLineEnding && n.canContainEols.includes(A.type) && (M.call(this, S), k.call(this, S));
  }
  function P() {
    this.data.atHardBreak = !0;
  }
  function Y() {
    const S = this.resume(),
      A = this.stack[this.stack.length - 1];
    A.value = S;
  }
  function J() {
    const S = this.resume(),
      A = this.stack[this.stack.length - 1];
    A.value = S;
  }
  function U() {
    const S = this.resume(),
      A = this.stack[this.stack.length - 1];
    A.value = S;
  }
  function O() {
    const S = this.stack[this.stack.length - 1];
    if (this.data.inReference) {
      const A = this.data.referenceType || "shortcut";
      ((S.type += "Reference"), (S.referenceType = A), delete S.url, delete S.title);
    } else (delete S.identifier, delete S.label);
    this.data.referenceType = void 0;
  }
  function Z() {
    const S = this.stack[this.stack.length - 1];
    if (this.data.inReference) {
      const A = this.data.referenceType || "shortcut";
      ((S.type += "Reference"), (S.referenceType = A), delete S.url, delete S.title);
    } else (delete S.identifier, delete S.label);
    this.data.referenceType = void 0;
  }
  function ne(S) {
    const A = this.sliceSerialize(S),
      b = this.stack[this.stack.length - 2];
    ((b.label = Ha(A)), (b.identifier = ye(A).toLowerCase()));
  }
  function me() {
    const S = this.stack[this.stack.length - 1],
      A = this.resume(),
      b = this.stack[this.stack.length - 1];
    if (((this.data.inReference = !0), b.type === "link")) {
      const I = S.children;
      b.children = I;
    } else b.alt = A;
  }
  function d() {
    const S = this.resume(),
      A = this.stack[this.stack.length - 1];
    A.url = S;
  }
  function ue() {
    const S = this.resume(),
      A = this.stack[this.stack.length - 1];
    A.title = S;
  }
  function xe() {
    this.data.inReference = void 0;
  }
  function x() {
    this.data.referenceType = "collapsed";
  }
  function ce(S) {
    const A = this.resume(),
      b = this.stack[this.stack.length - 1];
    ((b.label = A), (b.identifier = ye(this.sliceSerialize(S)).toLowerCase()), (this.data.referenceType = "full"));
  }
  function ke(S) {
    this.data.characterReferenceType = S.type;
  }
  function te(S) {
    const A = this.sliceSerialize(S),
      b = this.data.characterReferenceType;
    let I;
    b
      ? ((I = gi(A, b === "characterReferenceMarkerNumeric" ? 10 : 16)), (this.data.characterReferenceType = void 0))
      : (I = Bn(A));
    const D = this.stack[this.stack.length - 1];
    D.value += I;
  }
  function Ee(S) {
    const A = this.stack.pop();
    A.position.end = ze(S.end);
  }
  function be(S) {
    k.call(this, S);
    const A = this.stack[this.stack.length - 1];
    A.url = this.sliceSerialize(S);
  }
  function Te(S) {
    k.call(this, S);
    const A = this.stack[this.stack.length - 1];
    A.url = "mailto:" + this.sliceSerialize(S);
  }
  function Ie() {
    return { type: "blockquote", children: [] };
  }
  function Re() {
    return { type: "code", lang: null, meta: null, value: "" };
  }
  function pt() {
    return { type: "inlineCode", value: "" };
  }
  function ft() {
    return { type: "definition", identifier: "", label: null, title: null, url: "" };
  }
  function q() {
    return { type: "emphasis", children: [] };
  }
  function Je() {
    return { type: "heading", depth: 0, children: [] };
  }
  function Ae() {
    return { type: "break" };
  }
  function He() {
    return { type: "html", value: "" };
  }
  function Kt() {
    return { type: "image", title: null, url: "", alt: null };
  }
  function mt() {
    return { type: "link", title: null, url: "", children: [] };
  }
  function dt(S) {
    return { type: "list", ordered: S.type === "listOrdered", start: null, spread: S._spread, children: [] };
  }
  function gt(S) {
    return { type: "listItem", spread: S._spread, checked: null, children: [] };
  }
  function Qt() {
    return { type: "paragraph", children: [] };
  }
  function xt() {
    return { type: "strong", children: [] };
  }
  function Zt() {
    return { type: "text", value: "" };
  }
  function en() {
    return { type: "thematicBreak" };
  }
}
function ze(e) {
  return { line: e.line, column: e.column, offset: e.offset };
}
function Ti(e, n) {
  let t = -1;
  for (; ++t < n.length;) {
    const r = n[t];
    Array.isArray(r) ? Ti(e, r) : Va(e, r);
  }
}
function Va(e, n) {
  let t;
  for (t in n)
    if (Ei.call(n, t))
      switch (t) {
        case "canContainEols": {
          const r = n[t];
          r && e[t].push(...r);
          break;
        }
        case "transforms": {
          const r = n[t];
          r && e[t].push(...r);
          break;
        }
        case "enter":
        case "exit": {
          const r = n[t];
          r && Object.assign(e[t], r);
          break;
        }
      }
}
function kr(e, n) {
  throw e
    ? new Error(
        "Cannot close `" +
          e.type +
          "` (" +
          rt({ start: e.start, end: e.end }) +
          "): a different token (`" +
          n.type +
          "`, " +
          rt({ start: n.start, end: n.end }) +
          ") is open",
      )
    : new Error(
        "Cannot close document, a token (`" + n.type + "`, " + rt({ start: n.start, end: n.end }) + ") is still open",
      );
}
function Wa(e) {
  const n = this;
  n.parser = t;
  function t(r) {
    return Ua(r, {
      ...n.data("settings"),
      ...e,
      extensions: n.data("micromarkExtensions") || [],
      mdastExtensions: n.data("fromMarkdownExtensions") || [],
    });
  }
}
function Ya(e, n) {
  const t = { type: "element", tagName: "blockquote", properties: {}, children: e.wrap(e.all(n), !0) };
  return (e.patch(n, t), e.applyData(n, t));
}
function Ga(e, n) {
  const t = { type: "element", tagName: "br", properties: {}, children: [] };
  return (
    e.patch(n, t),
    [
      e.applyData(n, t),
      {
        type: "text",
        value: `
`,
      },
    ]
  );
}
function Ja(e, n) {
  const t = n.value
      ? n.value +
        `
`
      : "",
    r = {};
  n.lang && (r.className = ["language-" + n.lang]);
  let i = { type: "element", tagName: "code", properties: r, children: [{ type: "text", value: t }] };
  return (
    n.meta && (i.data = { meta: n.meta }),
    e.patch(n, i),
    (i = e.applyData(n, i)),
    (i = { type: "element", tagName: "pre", properties: {}, children: [i] }),
    e.patch(n, i),
    i
  );
}
function Xa(e, n) {
  const t = { type: "element", tagName: "del", properties: {}, children: e.all(n) };
  return (e.patch(n, t), e.applyData(n, t));
}
function Ka(e, n) {
  const t = { type: "element", tagName: "em", properties: {}, children: e.all(n) };
  return (e.patch(n, t), e.applyData(n, t));
}
function Qa(e, n) {
  const t = typeof e.options.clobberPrefix == "string" ? e.options.clobberPrefix : "user-content-",
    r = String(n.identifier).toUpperCase(),
    i = Ge(r.toLowerCase()),
    s = e.footnoteOrder.indexOf(r);
  let l,
    o = e.footnoteCounts.get(r);
  (o === void 0 ? ((o = 0), e.footnoteOrder.push(r), (l = e.footnoteOrder.length)) : (l = s + 1),
    (o += 1),
    e.footnoteCounts.set(r, o));
  const a = {
    type: "element",
    tagName: "a",
    properties: {
      href: "#" + t + "fn-" + i,
      id: t + "fnref-" + i + (o > 1 ? "-" + o : ""),
      dataFootnoteRef: !0,
      ariaDescribedBy: ["footnote-label"],
    },
    children: [{ type: "text", value: String(l) }],
  };
  e.patch(n, a);
  const u = { type: "element", tagName: "sup", properties: {}, children: [a] };
  return (e.patch(n, u), e.applyData(n, u));
}
function Za(e, n) {
  const t = { type: "element", tagName: "h" + n.depth, properties: {}, children: e.all(n) };
  return (e.patch(n, t), e.applyData(n, t));
}
function eu(e, n) {
  if (e.options.allowDangerousHtml) {
    const t = { type: "raw", value: n.value };
    return (e.patch(n, t), e.applyData(n, t));
  }
}
function Ii(e, n) {
  const t = n.referenceType;
  let r = "]";
  if (
    (t === "collapsed" ? (r += "[]") : t === "full" && (r += "[" + (n.label || n.identifier) + "]"),
    n.type === "imageReference")
  )
    return [{ type: "text", value: "![" + n.alt + r }];
  const i = e.all(n),
    s = i[0];
  s && s.type === "text" ? (s.value = "[" + s.value) : i.unshift({ type: "text", value: "[" });
  const l = i[i.length - 1];
  return (l && l.type === "text" ? (l.value += r) : i.push({ type: "text", value: r }), i);
}
function tu(e, n) {
  const t = String(n.identifier).toUpperCase(),
    r = e.definitionById.get(t);
  if (!r) return Ii(e, n);
  const i = { src: Ge(r.url || ""), alt: n.alt };
  r.title !== null && r.title !== void 0 && (i.title = r.title);
  const s = { type: "element", tagName: "img", properties: i, children: [] };
  return (e.patch(n, s), e.applyData(n, s));
}
function nu(e, n) {
  const t = { src: Ge(n.url) };
  (n.alt !== null && n.alt !== void 0 && (t.alt = n.alt),
    n.title !== null && n.title !== void 0 && (t.title = n.title));
  const r = { type: "element", tagName: "img", properties: t, children: [] };
  return (e.patch(n, r), e.applyData(n, r));
}
function ru(e, n) {
  const t = { type: "text", value: n.value.replace(/\r?\n|\r/g, " ") };
  e.patch(n, t);
  const r = { type: "element", tagName: "code", properties: {}, children: [t] };
  return (e.patch(n, r), e.applyData(n, r));
}
function iu(e, n) {
  const t = String(n.identifier).toUpperCase(),
    r = e.definitionById.get(t);
  if (!r) return Ii(e, n);
  const i = { href: Ge(r.url || "") };
  r.title !== null && r.title !== void 0 && (i.title = r.title);
  const s = { type: "element", tagName: "a", properties: i, children: e.all(n) };
  return (e.patch(n, s), e.applyData(n, s));
}
function lu(e, n) {
  const t = { href: Ge(n.url) };
  n.title !== null && n.title !== void 0 && (t.title = n.title);
  const r = { type: "element", tagName: "a", properties: t, children: e.all(n) };
  return (e.patch(n, r), e.applyData(n, r));
}
function su(e, n, t) {
  const r = e.all(n),
    i = t ? ou(t) : Ai(n),
    s = {},
    l = [];
  if (typeof n.checked == "boolean") {
    const h = r[0];
    let c;
    (h && h.type === "element" && h.tagName === "p"
      ? (c = h)
      : ((c = { type: "element", tagName: "p", properties: {}, children: [] }), r.unshift(c)),
      c.children.length > 0 && c.children.unshift({ type: "text", value: " " }),
      c.children.unshift({
        type: "element",
        tagName: "input",
        properties: { type: "checkbox", checked: n.checked, disabled: !0 },
        children: [],
      }),
      (s.className = ["task-list-item"]));
  }
  let o = -1;
  for (; ++o < r.length;) {
    const h = r[o];
    ((i || o !== 0 || h.type !== "element" || h.tagName !== "p") &&
      l.push({
        type: "text",
        value: `
`,
      }),
      h.type === "element" && h.tagName === "p" && !i ? l.push(...h.children) : l.push(h));
  }
  const a = r[r.length - 1];
  a &&
    (i || a.type !== "element" || a.tagName !== "p") &&
    l.push({
      type: "text",
      value: `
`,
    });
  const u = { type: "element", tagName: "li", properties: s, children: l };
  return (e.patch(n, u), e.applyData(n, u));
}
function ou(e) {
  let n = !1;
  if (e.type === "list") {
    n = e.spread || !1;
    const t = e.children;
    let r = -1;
    for (; !n && ++r < t.length;) n = Ai(t[r]);
  }
  return n;
}
function Ai(e) {
  const n = e.spread;
  return n ?? e.children.length > 1;
}
function au(e, n) {
  const t = {},
    r = e.all(n);
  let i = -1;
  for (typeof n.start == "number" && n.start !== 1 && (t.start = n.start); ++i < r.length;) {
    const l = r[i];
    if (
      l.type === "element" &&
      l.tagName === "li" &&
      l.properties &&
      Array.isArray(l.properties.className) &&
      l.properties.className.includes("task-list-item")
    ) {
      t.className = ["contains-task-list"];
      break;
    }
  }
  const s = { type: "element", tagName: n.ordered ? "ol" : "ul", properties: t, children: e.wrap(r, !0) };
  return (e.patch(n, s), e.applyData(n, s));
}
function uu(e, n) {
  const t = { type: "element", tagName: "p", properties: {}, children: e.all(n) };
  return (e.patch(n, t), e.applyData(n, t));
}
function cu(e, n) {
  const t = { type: "root", children: e.wrap(e.all(n)) };
  return (e.patch(n, t), e.applyData(n, t));
}
function hu(e, n) {
  const t = { type: "element", tagName: "strong", properties: {}, children: e.all(n) };
  return (e.patch(n, t), e.applyData(n, t));
}
function pu(e, n) {
  const t = e.all(n),
    r = t.shift(),
    i = [];
  if (r) {
    const l = { type: "element", tagName: "thead", properties: {}, children: e.wrap([r], !0) };
    (e.patch(n.children[0], l), i.push(l));
  }
  if (t.length > 0) {
    const l = { type: "element", tagName: "tbody", properties: {}, children: e.wrap(t, !0) },
      o = Rn(n.children[1]),
      a = ai(n.children[n.children.length - 1]);
    (o && a && (l.position = { start: o, end: a }), i.push(l));
  }
  const s = { type: "element", tagName: "table", properties: {}, children: e.wrap(i, !0) };
  return (e.patch(n, s), e.applyData(n, s));
}
function fu(e, n, t) {
  const r = t ? t.children : void 0,
    s = (r ? r.indexOf(n) : 1) === 0 ? "th" : "td",
    l = t && t.type === "table" ? t.align : void 0,
    o = l ? l.length : n.children.length;
  let a = -1;
  const u = [];
  for (; ++a < o;) {
    const c = n.children[a],
      m = {},
      f = l ? l[a] : void 0;
    f && (m.align = f);
    let g = { type: "element", tagName: s, properties: m, children: [] };
    (c && ((g.children = e.all(c)), e.patch(c, g), (g = e.applyData(c, g))), u.push(g));
  }
  const h = { type: "element", tagName: "tr", properties: {}, children: e.wrap(u, !0) };
  return (e.patch(n, h), e.applyData(n, h));
}
function mu(e, n) {
  const t = { type: "element", tagName: "td", properties: {}, children: e.all(n) };
  return (e.patch(n, t), e.applyData(n, t));
}
const br = 9,
  wr = 32;
function du(e) {
  const n = String(e),
    t = /\r?\n|\r/g;
  let r = t.exec(n),
    i = 0;
  const s = [];
  for (; r;) (s.push(Sr(n.slice(i, r.index), i > 0, !0), r[0]), (i = r.index + r[0].length), (r = t.exec(n)));
  return (s.push(Sr(n.slice(i), i > 0, !1)), s.join(""));
}
function Sr(e, n, t) {
  let r = 0,
    i = e.length;
  if (n) {
    let s = e.codePointAt(r);
    for (; s === br || s === wr;) (r++, (s = e.codePointAt(r)));
  }
  if (t) {
    let s = e.codePointAt(i - 1);
    for (; s === br || s === wr;) (i--, (s = e.codePointAt(i - 1)));
  }
  return i > r ? e.slice(r, i) : "";
}
function gu(e, n) {
  const t = { type: "text", value: du(String(n.value)) };
  return (e.patch(n, t), e.applyData(n, t));
}
function xu(e, n) {
  const t = { type: "element", tagName: "hr", properties: {}, children: [] };
  return (e.patch(n, t), e.applyData(n, t));
}
const yu = {
  blockquote: Ya,
  break: Ga,
  code: Ja,
  delete: Xa,
  emphasis: Ka,
  footnoteReference: Qa,
  heading: Za,
  html: eu,
  imageReference: tu,
  image: nu,
  inlineCode: ru,
  linkReference: iu,
  link: lu,
  listItem: su,
  list: au,
  paragraph: uu,
  root: cu,
  strong: hu,
  table: pu,
  tableCell: mu,
  tableRow: fu,
  text: gu,
  thematicBreak: xu,
  toml: vt,
  yaml: vt,
  definition: vt,
  footnoteDefinition: vt,
};
function vt() {}
const Di = -1,
  Yt = 0,
  lt = 1,
  Lt = 2,
  $n = 3,
  Un = 4,
  qn = 5,
  Vn = 6,
  Ni = 7,
  Pi = 8,
  Cr = typeof self == "object" ? self : globalThis,
  ku = (e, n) => {
    const t = (i, s) => (e.set(s, i), i),
      r = (i) => {
        if (e.has(i)) return e.get(i);
        const [s, l] = n[i];
        switch (s) {
          case Yt:
          case Di:
            return t(l, i);
          case lt: {
            const o = t([], i);
            for (const a of l) o.push(r(a));
            return o;
          }
          case Lt: {
            const o = t({}, i);
            for (const [a, u] of l) o[r(a)] = r(u);
            return o;
          }
          case $n:
            return t(new Date(l), i);
          case Un: {
            const { source: o, flags: a } = l;
            return t(new RegExp(o, a), i);
          }
          case qn: {
            const o = t(new Map(), i);
            for (const [a, u] of l) o.set(r(a), r(u));
            return o;
          }
          case Vn: {
            const o = t(new Set(), i);
            for (const a of l) o.add(r(a));
            return o;
          }
          case Ni: {
            const { name: o, message: a } = l;
            return t(new Cr[o](a), i);
          }
          case Pi:
            return t(BigInt(l), i);
          case "BigInt":
            return t(Object(BigInt(l)), i);
          case "ArrayBuffer":
            return t(new Uint8Array(l).buffer, l);
          case "DataView": {
            const { buffer: o } = new Uint8Array(l);
            return t(new DataView(o), l);
          }
        }
        return t(new Cr[s](l), i);
      };
    return r;
  },
  vr = (e) => ku(new Map(), e)(0),
  Ue = "",
  { toString: bu } = {},
  { keys: wu } = Object,
  tt = (e) => {
    const n = typeof e;
    if (n !== "object" || !e) return [Yt, n];
    const t = bu.call(e).slice(8, -1);
    switch (t) {
      case "Array":
        return [lt, Ue];
      case "Object":
        return [Lt, Ue];
      case "Date":
        return [$n, Ue];
      case "RegExp":
        return [Un, Ue];
      case "Map":
        return [qn, Ue];
      case "Set":
        return [Vn, Ue];
      case "DataView":
        return [lt, t];
    }
    return t.includes("Array") ? [lt, t] : t.includes("Error") ? [Ni, t] : [Lt, t];
  },
  jt = ([e, n]) => e === Yt && (n === "function" || n === "symbol"),
  Su = (e, n, t, r) => {
    const i = (l, o) => {
        const a = r.push(l) - 1;
        return (t.set(o, a), a);
      },
      s = (l) => {
        if (t.has(l)) return t.get(l);
        let [o, a] = tt(l);
        switch (o) {
          case Yt: {
            let h = l;
            switch (a) {
              case "bigint":
                ((o = Pi), (h = l.toString()));
                break;
              case "function":
              case "symbol":
                if (e) throw new TypeError("unable to serialize " + a);
                h = null;
                break;
              case "undefined":
                return i([Di], l);
            }
            return i([o, h], l);
          }
          case lt: {
            if (a) {
              let m = l;
              return (
                a === "DataView" ? (m = new Uint8Array(l.buffer)) : a === "ArrayBuffer" && (m = new Uint8Array(l)),
                i([a, [...m]], l)
              );
            }
            const h = [],
              c = i([o, h], l);
            for (const m of l) h.push(s(m));
            return c;
          }
          case Lt: {
            if (a)
              switch (a) {
                case "BigInt":
                  return i([a, l.toString()], l);
                case "Boolean":
                case "Number":
                case "String":
                  return i([a, l.valueOf()], l);
              }
            if (n && "toJSON" in l) return s(l.toJSON());
            const h = [],
              c = i([o, h], l);
            for (const m of wu(l)) (e || !jt(tt(l[m]))) && h.push([s(m), s(l[m])]);
            return c;
          }
          case $n:
            return i([o, l.toISOString()], l);
          case Un: {
            const { source: h, flags: c } = l;
            return i([o, { source: h, flags: c }], l);
          }
          case qn: {
            const h = [],
              c = i([o, h], l);
            for (const [m, f] of l) (e || !(jt(tt(m)) || jt(tt(f)))) && h.push([s(m), s(f)]);
            return c;
          }
          case Vn: {
            const h = [],
              c = i([o, h], l);
            for (const m of l) (e || !jt(tt(m))) && h.push(s(m));
            return c;
          }
        }
        const { message: u } = l;
        return i([o, { name: a, message: u }], l);
      };
    return s;
  },
  jr = (e, { json: n, lossy: t } = {}) => {
    const r = [];
    return (Su(!(n || t), !!n, new Map(), r)(e), r);
  },
  Rt =
    typeof structuredClone == "function"
      ? (e, n) => (n && ("json" in n || "lossy" in n) ? vr(jr(e, n)) : structuredClone(e))
      : (e, n) => vr(jr(e, n));
function Cu(e, n) {
  const t = [{ type: "text", value: "↩" }];
  return (
    n > 1 &&
      t.push({ type: "element", tagName: "sup", properties: {}, children: [{ type: "text", value: String(n) }] }),
    t
  );
}
function vu(e, n) {
  return "Back to reference " + (e + 1) + (n > 1 ? "-" + n : "");
}
function ju(e) {
  const n = typeof e.options.clobberPrefix == "string" ? e.options.clobberPrefix : "user-content-",
    t = e.options.footnoteBackContent || Cu,
    r = e.options.footnoteBackLabel || vu,
    i = e.options.footnoteLabel || "Footnotes",
    s = e.options.footnoteLabelTagName || "h2",
    l = e.options.footnoteLabelProperties || { className: ["sr-only"] },
    o = [];
  let a = -1;
  for (; ++a < e.footnoteOrder.length;) {
    const u = e.footnoteById.get(e.footnoteOrder[a]);
    if (!u) continue;
    const h = e.all(u),
      c = String(u.identifier).toUpperCase(),
      m = Ge(c.toLowerCase());
    let f = 0;
    const g = [],
      y = e.footnoteCounts.get(c);
    for (; y !== void 0 && ++f <= y;) {
      g.length > 0 && g.push({ type: "text", value: " " });
      let v = typeof t == "string" ? t : t(a, f);
      (typeof v == "string" && (v = { type: "text", value: v }),
        g.push({
          type: "element",
          tagName: "a",
          properties: {
            href: "#" + n + "fnref-" + m + (f > 1 ? "-" + f : ""),
            dataFootnoteBackref: "",
            ariaLabel: typeof r == "string" ? r : r(a, f),
            className: ["data-footnote-backref"],
          },
          children: Array.isArray(v) ? v : [v],
        }));
    }
    const j = h[h.length - 1];
    if (j && j.type === "element" && j.tagName === "p") {
      const v = j.children[j.children.length - 1];
      (v && v.type === "text" ? (v.value += " ") : j.children.push({ type: "text", value: " " }),
        j.children.push(...g));
    } else h.push(...g);
    const w = { type: "element", tagName: "li", properties: { id: n + "fn-" + m }, children: e.wrap(h, !0) };
    (e.patch(u, w), o.push(w));
  }
  if (o.length !== 0)
    return {
      type: "element",
      tagName: "section",
      properties: { dataFootnotes: !0, className: ["footnotes"] },
      children: [
        {
          type: "element",
          tagName: s,
          properties: { ...Rt(l), id: "footnote-label" },
          children: [{ type: "text", value: i }],
        },
        {
          type: "text",
          value: `
`,
        },
        { type: "element", tagName: "ol", properties: {}, children: e.wrap(o, !0) },
        {
          type: "text",
          value: `
`,
        },
      ],
    };
}
const Gt = function (e) {
  if (e == null) return Au;
  if (typeof e == "function") return Jt(e);
  if (typeof e == "object") return Array.isArray(e) ? Eu(e) : Tu(e);
  if (typeof e == "string") return Iu(e);
  throw new Error("Expected function, string, or object as test");
};
function Eu(e) {
  const n = [];
  let t = -1;
  for (; ++t < e.length;) n[t] = Gt(e[t]);
  return Jt(r);
  function r(...i) {
    let s = -1;
    for (; ++s < n.length;) if (n[s].apply(this, i)) return !0;
    return !1;
  }
}
function Tu(e) {
  const n = e;
  return Jt(t);
  function t(r) {
    const i = r;
    let s;
    for (s in e) if (i[s] !== n[s]) return !1;
    return !0;
  }
}
function Iu(e) {
  return Jt(n);
  function n(t) {
    return t && t.type === e;
  }
}
function Jt(e) {
  return n;
  function n(t, r, i) {
    return !!(Du(t) && e.call(this, t, typeof r == "number" ? r : void 0, i || void 0));
  }
}
function Au() {
  return !0;
}
function Du(e) {
  return e !== null && typeof e == "object" && "type" in e;
}
const zi = [],
  Nu = !0,
  Tn = !1,
  Pu = "skip";
function Li(e, n, t, r) {
  let i;
  typeof n == "function" && typeof t != "function" ? ((r = t), (t = n)) : (i = n);
  const s = Gt(i),
    l = r ? -1 : 1;
  o(e, void 0, [])();
  function o(a, u, h) {
    const c = a && typeof a == "object" ? a : {};
    if (typeof c.type == "string") {
      const f = typeof c.tagName == "string" ? c.tagName : typeof c.name == "string" ? c.name : void 0;
      Object.defineProperty(m, "name", { value: "node (" + (a.type + (f ? "<" + f + ">" : "")) + ")" });
    }
    return m;
    function m() {
      let f = zi,
        g,
        y,
        j;
      if ((!n || s(a, u, h[h.length - 1] || void 0)) && ((f = zu(t(a, h))), f[0] === Tn)) return f;
      if ("children" in a && a.children) {
        const w = a;
        if (w.children && f[0] !== Pu)
          for (y = (r ? w.children.length : -1) + l, j = h.concat(w); y > -1 && y < w.children.length;) {
            const v = w.children[y];
            if (((g = o(v, y, j)()), g[0] === Tn)) return g;
            y = typeof g[1] == "number" ? g[1] : y + l;
          }
      }
      return f;
    }
  }
}
function zu(e) {
  return Array.isArray(e) ? e : typeof e == "number" ? [Nu, e] : e == null ? zi : [e];
}
function Wn(e, n, t, r) {
  let i, s, l;
  (typeof n == "function" && typeof t != "function" ? ((s = void 0), (l = n), (i = t)) : ((s = n), (l = t), (i = r)),
    Li(e, s, o, i));
  function o(a, u) {
    const h = u[u.length - 1],
      c = h ? h.children.indexOf(a) : void 0;
    return l(a, c, h);
  }
}
const In = {}.hasOwnProperty,
  Lu = {};
function Ru(e, n) {
  const t = n || Lu,
    r = new Map(),
    i = new Map(),
    s = new Map(),
    l = { ...yu, ...t.handlers },
    o = {
      all: u,
      applyData: Mu,
      definitionById: r,
      footnoteById: i,
      footnoteCounts: s,
      footnoteOrder: [],
      handlers: l,
      one: a,
      options: t,
      patch: Fu,
      wrap: _u,
    };
  return (
    Wn(e, function (h) {
      if (h.type === "definition" || h.type === "footnoteDefinition") {
        const c = h.type === "definition" ? r : i,
          m = String(h.identifier).toUpperCase();
        c.has(m) || c.set(m, h);
      }
    }),
    o
  );
  function a(h, c) {
    const m = h.type,
      f = o.handlers[m];
    if (In.call(o.handlers, m) && f) return f(o, h, c);
    if (o.options.passThrough && o.options.passThrough.includes(m)) {
      if ("children" in h) {
        const { children: y, ...j } = h,
          w = Rt(j);
        return ((w.children = o.all(h)), w);
      }
      return Rt(h);
    }
    return (o.options.unknownHandler || Ou)(o, h, c);
  }
  function u(h) {
    const c = [];
    if ("children" in h) {
      const m = h.children;
      let f = -1;
      for (; ++f < m.length;) {
        const g = o.one(m[f], h);
        if (g) {
          if (
            f &&
            m[f - 1].type === "break" &&
            (!Array.isArray(g) && g.type === "text" && (g.value = Er(g.value)),
            !Array.isArray(g) && g.type === "element")
          ) {
            const y = g.children[0];
            y && y.type === "text" && (y.value = Er(y.value));
          }
          Array.isArray(g) ? c.push(...g) : c.push(g);
        }
      }
    }
    return c;
  }
}
function Fu(e, n) {
  e.position && (n.position = Cs(e));
}
function Mu(e, n) {
  let t = n;
  if (e && e.data) {
    const r = e.data.hName,
      i = e.data.hChildren,
      s = e.data.hProperties;
    if (typeof r == "string")
      if (t.type === "element") t.tagName = r;
      else {
        const l = "children" in t ? t.children : [t];
        t = { type: "element", tagName: r, properties: {}, children: l };
      }
    (t.type === "element" && s && Object.assign(t.properties, Rt(s)),
      "children" in t && t.children && i !== null && i !== void 0 && (t.children = i));
  }
  return t;
}
function Ou(e, n) {
  const t = n.data || {},
    r =
      "value" in n && !(In.call(t, "hProperties") || In.call(t, "hChildren"))
        ? { type: "text", value: n.value }
        : { type: "element", tagName: "div", properties: {}, children: e.all(n) };
  return (e.patch(n, r), e.applyData(n, r));
}
function _u(e, n) {
  const t = [];
  let r = -1;
  for (
    n &&
    t.push({
      type: "text",
      value: `
`,
    });
    ++r < e.length;
  )
    (r &&
      t.push({
        type: "text",
        value: `
`,
      }),
      t.push(e[r]));
  return (
    n &&
      e.length > 0 &&
      t.push({
        type: "text",
        value: `
`,
      }),
    t
  );
}
function Er(e) {
  let n = 0,
    t = e.charCodeAt(n);
  for (; t === 9 || t === 32;) (n++, (t = e.charCodeAt(n)));
  return e.slice(n);
}
function Tr(e, n) {
  const t = Ru(e, n),
    r = t.one(e, void 0),
    i = ju(t),
    s = Array.isArray(r) ? { type: "root", children: r } : r || { type: "root", children: [] };
  return (
    i &&
      s.children.push(
        {
          type: "text",
          value: `
`,
        },
        i,
      ),
    s
  );
}
function Bu(e, n) {
  return e && "run" in e
    ? async function (t, r) {
        const i = Tr(t, { file: r, ...n });
        await e.run(i, r);
      }
    : function (t, r) {
        return Tr(t, { file: r, ...(e || n) });
      };
}
function Ir(e) {
  if (e) throw e;
}
var Dt = Object.prototype.hasOwnProperty,
  Ri = Object.prototype.toString,
  Ar = Object.defineProperty,
  Dr = Object.getOwnPropertyDescriptor,
  Nr = function (n) {
    return typeof Array.isArray == "function" ? Array.isArray(n) : Ri.call(n) === "[object Array]";
  },
  Pr = function (n) {
    if (!n || Ri.call(n) !== "[object Object]") return !1;
    var t = Dt.call(n, "constructor"),
      r = n.constructor && n.constructor.prototype && Dt.call(n.constructor.prototype, "isPrototypeOf");
    if (n.constructor && !t && !r) return !1;
    var i;
    for (i in n);
    return typeof i > "u" || Dt.call(n, i);
  },
  zr = function (n, t) {
    Ar && t.name === "__proto__"
      ? Ar(n, t.name, { enumerable: !0, configurable: !0, value: t.newValue, writable: !0 })
      : (n[t.name] = t.newValue);
  },
  Lr = function (n, t) {
    if (t === "__proto__")
      if (Dt.call(n, t)) {
        if (Dr) return Dr(n, t).value;
      } else return;
    return n[t];
  },
  Hu = function e() {
    var n,
      t,
      r,
      i,
      s,
      l,
      o = arguments[0],
      a = 1,
      u = arguments.length,
      h = !1;
    for (
      typeof o == "boolean" && ((h = o), (o = arguments[1] || {}), (a = 2)),
        (o == null || (typeof o != "object" && typeof o != "function")) && (o = {});
      a < u;
      ++a
    )
      if (((n = arguments[a]), n != null))
        for (t in n)
          ((r = Lr(o, t)),
            (i = Lr(n, t)),
            o !== i &&
              (h && i && (Pr(i) || (s = Nr(i)))
                ? (s ? ((s = !1), (l = r && Nr(r) ? r : [])) : (l = r && Pr(r) ? r : {}),
                  zr(o, { name: t, newValue: e(h, l, i) }))
                : typeof i < "u" && zr(o, { name: t, newValue: i })));
    return o;
  };
const sn = Yr(Hu);
function An(e) {
  if (typeof e != "object" || e === null) return !1;
  const n = Object.getPrototypeOf(e);
  return (
    (n === null || n === Object.prototype || Object.getPrototypeOf(n) === null) &&
    !(Symbol.toStringTag in e) &&
    !(Symbol.iterator in e)
  );
}
function $u() {
  const e = [],
    n = { run: t, use: r };
  return n;
  function t(...i) {
    let s = -1;
    const l = i.pop();
    if (typeof l != "function") throw new TypeError("Expected function as last argument, not " + l);
    o(null, ...i);
    function o(a, ...u) {
      const h = e[++s];
      let c = -1;
      if (a) {
        l(a);
        return;
      }
      for (; ++c < i.length;) (u[c] === null || u[c] === void 0) && (u[c] = i[c]);
      ((i = u), h ? Uu(h, o)(...u) : l(null, ...u));
    }
  }
  function r(i) {
    if (typeof i != "function") throw new TypeError("Expected `middelware` to be a function, not " + i);
    return (e.push(i), n);
  }
}
function Uu(e, n) {
  let t;
  return r;
  function r(...l) {
    const o = e.length > l.length;
    let a;
    o && l.push(i);
    try {
      a = e.apply(this, l);
    } catch (u) {
      const h = u;
      if (o && t) throw h;
      return i(h);
    }
    o || (a && a.then && typeof a.then == "function" ? a.then(s, i) : a instanceof Error ? i(a) : s(a));
  }
  function i(l, ...o) {
    t || ((t = !0), n(l, ...o));
  }
  function s(l) {
    i(null, l);
  }
}
const ve = { basename: qu, dirname: Vu, extname: Wu, join: Yu, sep: "/" };
function qu(e, n) {
  if (n !== void 0 && typeof n != "string") throw new TypeError('"ext" argument must be a string');
  ct(e);
  let t = 0,
    r = -1,
    i = e.length,
    s;
  if (n === void 0 || n.length === 0 || n.length > e.length) {
    for (; i--;)
      if (e.codePointAt(i) === 47) {
        if (s) {
          t = i + 1;
          break;
        }
      } else r < 0 && ((s = !0), (r = i + 1));
    return r < 0 ? "" : e.slice(t, r);
  }
  if (n === e) return "";
  let l = -1,
    o = n.length - 1;
  for (; i--;)
    if (e.codePointAt(i) === 47) {
      if (s) {
        t = i + 1;
        break;
      }
    } else
      (l < 0 && ((s = !0), (l = i + 1)),
        o > -1 && (e.codePointAt(i) === n.codePointAt(o--) ? o < 0 && (r = i) : ((o = -1), (r = l))));
  return (t === r ? (r = l) : r < 0 && (r = e.length), e.slice(t, r));
}
function Vu(e) {
  if ((ct(e), e.length === 0)) return ".";
  let n = -1,
    t = e.length,
    r;
  for (; --t;)
    if (e.codePointAt(t) === 47) {
      if (r) {
        n = t;
        break;
      }
    } else r || (r = !0);
  return n < 0 ? (e.codePointAt(0) === 47 ? "/" : ".") : n === 1 && e.codePointAt(0) === 47 ? "//" : e.slice(0, n);
}
function Wu(e) {
  ct(e);
  let n = e.length,
    t = -1,
    r = 0,
    i = -1,
    s = 0,
    l;
  for (; n--;) {
    const o = e.codePointAt(n);
    if (o === 47) {
      if (l) {
        r = n + 1;
        break;
      }
      continue;
    }
    (t < 0 && ((l = !0), (t = n + 1)), o === 46 ? (i < 0 ? (i = n) : s !== 1 && (s = 1)) : i > -1 && (s = -1));
  }
  return i < 0 || t < 0 || s === 0 || (s === 1 && i === t - 1 && i === r + 1) ? "" : e.slice(i, t);
}
function Yu(...e) {
  let n = -1,
    t;
  for (; ++n < e.length;) (ct(e[n]), e[n] && (t = t === void 0 ? e[n] : t + "/" + e[n]));
  return t === void 0 ? "." : Gu(t);
}
function Gu(e) {
  ct(e);
  const n = e.codePointAt(0) === 47;
  let t = Ju(e, !n);
  return (
    t.length === 0 && !n && (t = "."),
    t.length > 0 && e.codePointAt(e.length - 1) === 47 && (t += "/"),
    n ? "/" + t : t
  );
}
function Ju(e, n) {
  let t = "",
    r = 0,
    i = -1,
    s = 0,
    l = -1,
    o,
    a;
  for (; ++l <= e.length;) {
    if (l < e.length) o = e.codePointAt(l);
    else {
      if (o === 47) break;
      o = 47;
    }
    if (o === 47) {
      if (!(i === l - 1 || s === 1))
        if (i !== l - 1 && s === 2) {
          if (t.length < 2 || r !== 2 || t.codePointAt(t.length - 1) !== 46 || t.codePointAt(t.length - 2) !== 46) {
            if (t.length > 2) {
              if (((a = t.lastIndexOf("/")), a !== t.length - 1)) {
                (a < 0 ? ((t = ""), (r = 0)) : ((t = t.slice(0, a)), (r = t.length - 1 - t.lastIndexOf("/"))),
                  (i = l),
                  (s = 0));
                continue;
              }
            } else if (t.length > 0) {
              ((t = ""), (r = 0), (i = l), (s = 0));
              continue;
            }
          }
          n && ((t = t.length > 0 ? t + "/.." : ".."), (r = 2));
        } else (t.length > 0 ? (t += "/" + e.slice(i + 1, l)) : (t = e.slice(i + 1, l)), (r = l - i - 1));
      ((i = l), (s = 0));
    } else o === 46 && s > -1 ? s++ : (s = -1);
  }
  return t;
}
function ct(e) {
  if (typeof e != "string") throw new TypeError("Path must be a string. Received " + JSON.stringify(e));
}
const Xu = { cwd: Ku };
function Ku() {
  return "/";
}
function Dn(e) {
  return !!(
    e !== null &&
    typeof e == "object" &&
    "href" in e &&
    e.href &&
    "protocol" in e &&
    e.protocol &&
    e.auth === void 0
  );
}
function Qu(e) {
  if (typeof e == "string") e = new URL(e);
  else if (!Dn(e)) {
    const n = new TypeError('The "path" argument must be of type string or an instance of URL. Received `' + e + "`");
    throw ((n.code = "ERR_INVALID_ARG_TYPE"), n);
  }
  if (e.protocol !== "file:") {
    const n = new TypeError("The URL must be of scheme file");
    throw ((n.code = "ERR_INVALID_URL_SCHEME"), n);
  }
  return Zu(e);
}
function Zu(e) {
  if (e.hostname !== "") {
    const r = new TypeError('File URL host must be "localhost" or empty on darwin');
    throw ((r.code = "ERR_INVALID_FILE_URL_HOST"), r);
  }
  const n = e.pathname;
  let t = -1;
  for (; ++t < n.length;)
    if (n.codePointAt(t) === 37 && n.codePointAt(t + 1) === 50) {
      const r = n.codePointAt(t + 2);
      if (r === 70 || r === 102) {
        const i = new TypeError("File URL path must not include encoded / characters");
        throw ((i.code = "ERR_INVALID_FILE_URL_PATH"), i);
      }
    }
  return decodeURIComponent(n);
}
const on = ["history", "path", "basename", "stem", "extname", "dirname"];
class Fi {
  constructor(n) {
    let t;
    (n ? (Dn(n) ? (t = { path: n }) : typeof n == "string" || ec(n) ? (t = { value: n }) : (t = n)) : (t = {}),
      (this.cwd = "cwd" in t ? "" : Xu.cwd()),
      (this.data = {}),
      (this.history = []),
      (this.messages = []),
      this.value,
      this.map,
      this.result,
      this.stored);
    let r = -1;
    for (; ++r < on.length;) {
      const s = on[r];
      s in t && t[s] !== void 0 && t[s] !== null && (this[s] = s === "history" ? [...t[s]] : t[s]);
    }
    let i;
    for (i in t) on.includes(i) || (this[i] = t[i]);
  }
  get basename() {
    return typeof this.path == "string" ? ve.basename(this.path) : void 0;
  }
  set basename(n) {
    (un(n, "basename"), an(n, "basename"), (this.path = ve.join(this.dirname || "", n)));
  }
  get dirname() {
    return typeof this.path == "string" ? ve.dirname(this.path) : void 0;
  }
  set dirname(n) {
    (Rr(this.basename, "dirname"), (this.path = ve.join(n || "", this.basename)));
  }
  get extname() {
    return typeof this.path == "string" ? ve.extname(this.path) : void 0;
  }
  set extname(n) {
    if ((an(n, "extname"), Rr(this.dirname, "extname"), n)) {
      if (n.codePointAt(0) !== 46) throw new Error("`extname` must start with `.`");
      if (n.includes(".", 1)) throw new Error("`extname` cannot contain multiple dots");
    }
    this.path = ve.join(this.dirname, this.stem + (n || ""));
  }
  get path() {
    return this.history[this.history.length - 1];
  }
  set path(n) {
    (Dn(n) && (n = Qu(n)), un(n, "path"), this.path !== n && this.history.push(n));
  }
  get stem() {
    return typeof this.path == "string" ? ve.basename(this.path, this.extname) : void 0;
  }
  set stem(n) {
    (un(n, "stem"), an(n, "stem"), (this.path = ve.join(this.dirname || "", n + (this.extname || ""))));
  }
  fail(n, t, r) {
    const i = this.message(n, t, r);
    throw ((i.fatal = !0), i);
  }
  info(n, t, r) {
    const i = this.message(n, t, r);
    return ((i.fatal = void 0), i);
  }
  message(n, t, r) {
    const i = new ie(n, t, r);
    return (
      this.path && ((i.name = this.path + ":" + i.name), (i.file = this.path)),
      (i.fatal = !1),
      this.messages.push(i),
      i
    );
  }
  toString(n) {
    return this.value === void 0
      ? ""
      : typeof this.value == "string"
        ? this.value
        : new TextDecoder(n || void 0).decode(this.value);
  }
}
function an(e, n) {
  if (e && e.includes(ve.sep)) throw new Error("`" + n + "` cannot be a path: did not expect `" + ve.sep + "`");
}
function un(e, n) {
  if (!e) throw new Error("`" + n + "` cannot be empty");
}
function Rr(e, n) {
  if (!e) throw new Error("Setting `" + n + "` requires `path` to be set too");
}
function ec(e) {
  return !!(e && typeof e == "object" && "byteLength" in e && "byteOffset" in e);
}
const tc = function (e) {
    const r = this.constructor.prototype,
      i = r[e],
      s = function () {
        return i.apply(s, arguments);
      };
    return (Object.setPrototypeOf(s, r), s);
  },
  nc = {}.hasOwnProperty;
class Yn extends tc {
  constructor() {
    (super("copy"),
      (this.Compiler = void 0),
      (this.Parser = void 0),
      (this.attachers = []),
      (this.compiler = void 0),
      (this.freezeIndex = -1),
      (this.frozen = void 0),
      (this.namespace = {}),
      (this.parser = void 0),
      (this.transformers = $u()));
  }
  copy() {
    const n = new Yn();
    let t = -1;
    for (; ++t < this.attachers.length;) {
      const r = this.attachers[t];
      n.use(...r);
    }
    return (n.data(sn(!0, {}, this.namespace)), n);
  }
  data(n, t) {
    return typeof n == "string"
      ? arguments.length === 2
        ? (pn("data", this.frozen), (this.namespace[n] = t), this)
        : (nc.call(this.namespace, n) && this.namespace[n]) || void 0
      : n
        ? (pn("data", this.frozen), (this.namespace = n), this)
        : this.namespace;
  }
  freeze() {
    if (this.frozen) return this;
    const n = this;
    for (; ++this.freezeIndex < this.attachers.length;) {
      const [t, ...r] = this.attachers[this.freezeIndex];
      if (r[0] === !1) continue;
      r[0] === !0 && (r[0] = void 0);
      const i = t.call(n, ...r);
      typeof i == "function" && this.transformers.use(i);
    }
    return ((this.frozen = !0), (this.freezeIndex = Number.POSITIVE_INFINITY), this);
  }
  parse(n) {
    this.freeze();
    const t = Et(n),
      r = this.parser || this.Parser;
    return (cn("parse", r), r(String(t), t));
  }
  process(n, t) {
    const r = this;
    return (
      this.freeze(),
      cn("process", this.parser || this.Parser),
      hn("process", this.compiler || this.Compiler),
      t ? i(void 0, t) : new Promise(i)
    );
    function i(s, l) {
      const o = Et(n),
        a = r.parse(o);
      r.run(a, o, function (h, c, m) {
        if (h || !c || !m) return u(h);
        const f = c,
          g = r.stringify(f, m);
        (lc(g) ? (m.value = g) : (m.result = g), u(h, m));
      });
      function u(h, c) {
        h || !c ? l(h) : s ? s(c) : t(void 0, c);
      }
    }
  }
  processSync(n) {
    let t = !1,
      r;
    return (
      this.freeze(),
      cn("processSync", this.parser || this.Parser),
      hn("processSync", this.compiler || this.Compiler),
      this.process(n, i),
      Mr("processSync", "process", t),
      r
    );
    function i(s, l) {
      ((t = !0), Ir(s), (r = l));
    }
  }
  run(n, t, r) {
    (Fr(n), this.freeze());
    const i = this.transformers;
    return (!r && typeof t == "function" && ((r = t), (t = void 0)), r ? s(void 0, r) : new Promise(s));
    function s(l, o) {
      const a = Et(t);
      i.run(n, a, u);
      function u(h, c, m) {
        const f = c || n;
        h ? o(h) : l ? l(f) : r(void 0, f, m);
      }
    }
  }
  runSync(n, t) {
    let r = !1,
      i;
    return (this.run(n, t, s), Mr("runSync", "run", r), i);
    function s(l, o) {
      (Ir(l), (i = o), (r = !0));
    }
  }
  stringify(n, t) {
    this.freeze();
    const r = Et(t),
      i = this.compiler || this.Compiler;
    return (hn("stringify", i), Fr(n), i(n, r));
  }
  use(n, ...t) {
    const r = this.attachers,
      i = this.namespace;
    if ((pn("use", this.frozen), n != null))
      if (typeof n == "function") a(n, t);
      else if (typeof n == "object") Array.isArray(n) ? o(n) : l(n);
      else throw new TypeError("Expected usable value, not `" + n + "`");
    return this;
    function s(u) {
      if (typeof u == "function") a(u, []);
      else if (typeof u == "object")
        if (Array.isArray(u)) {
          const [h, ...c] = u;
          a(h, c);
        } else l(u);
      else throw new TypeError("Expected usable value, not `" + u + "`");
    }
    function l(u) {
      if (!("plugins" in u) && !("settings" in u))
        throw new Error(
          "Expected usable value but received an empty preset, which is probably a mistake: presets typically come with `plugins` and sometimes with `settings`, but this has neither",
        );
      (o(u.plugins), u.settings && (i.settings = sn(!0, i.settings, u.settings)));
    }
    function o(u) {
      let h = -1;
      if (u != null)
        if (Array.isArray(u))
          for (; ++h < u.length;) {
            const c = u[h];
            s(c);
          }
        else throw new TypeError("Expected a list of plugins, not `" + u + "`");
    }
    function a(u, h) {
      let c = -1,
        m = -1;
      for (; ++c < r.length;)
        if (r[c][0] === u) {
          m = c;
          break;
        }
      if (m === -1) r.push([u, ...h]);
      else if (h.length > 0) {
        let [f, ...g] = h;
        const y = r[m][1];
        (An(y) && An(f) && (f = sn(!0, y, f)), (r[m] = [u, f, ...g]));
      }
    }
  }
}
const rc = new Yn().freeze();
function cn(e, n) {
  if (typeof n != "function") throw new TypeError("Cannot `" + e + "` without `parser`");
}
function hn(e, n) {
  if (typeof n != "function") throw new TypeError("Cannot `" + e + "` without `compiler`");
}
function pn(e, n) {
  if (n)
    throw new Error(
      "Cannot call `" +
        e +
        "` on a frozen processor.\nCreate a new processor first, by calling it: use `processor()` instead of `processor`.",
    );
}
function Fr(e) {
  if (!An(e) || typeof e.type != "string") throw new TypeError("Expected node, got `" + e + "`");
}
function Mr(e, n, t) {
  if (!t) throw new Error("`" + e + "` finished async. Use `" + n + "` instead");
}
function Et(e) {
  return ic(e) ? e : new Fi(e);
}
function ic(e) {
  return !!(e && typeof e == "object" && "message" in e && "messages" in e);
}
function lc(e) {
  return typeof e == "string" || sc(e);
}
function sc(e) {
  return !!(e && typeof e == "object" && "byteLength" in e && "byteOffset" in e);
}
const oc = "https://github.com/remarkjs/react-markdown/blob/main/changelog.md",
  Or = [],
  _r = { allowDangerousHtml: !0 },
  ac = /^(https?|ircs?|mailto|xmpp)$/i,
  uc = [
    { from: "astPlugins", id: "remove-buggy-html-in-markdown-parser" },
    { from: "allowDangerousHtml", id: "remove-buggy-html-in-markdown-parser" },
    { from: "allowNode", id: "replace-allownode-allowedtypes-and-disallowedtypes", to: "allowElement" },
    { from: "allowedTypes", id: "replace-allownode-allowedtypes-and-disallowedtypes", to: "allowedElements" },
    { from: "className", id: "remove-classname" },
    { from: "disallowedTypes", id: "replace-allownode-allowedtypes-and-disallowedtypes", to: "disallowedElements" },
    { from: "escapeHtml", id: "remove-buggy-html-in-markdown-parser" },
    { from: "includeElementIndex", id: "#remove-includeelementindex" },
    { from: "includeNodeIndex", id: "change-includenodeindex-to-includeelementindex" },
    { from: "linkTarget", id: "remove-linktarget" },
    { from: "plugins", id: "change-plugins-to-remarkplugins", to: "remarkPlugins" },
    { from: "rawSourcePos", id: "#remove-rawsourcepos" },
    { from: "renderers", id: "change-renderers-to-components", to: "components" },
    { from: "source", id: "change-source-to-children", to: "children" },
    { from: "sourcePos", id: "#remove-sourcepos" },
    { from: "transformImageUri", id: "#add-urltransform", to: "urlTransform" },
    { from: "transformLinkUri", id: "#add-urltransform", to: "urlTransform" },
  ];
function cc(e) {
  const n = hc(e),
    t = pc(e);
  return fc(n.runSync(n.parse(t), t), e);
}
function hc(e) {
  const n = e.rehypePlugins || Or,
    t = e.remarkPlugins || Or,
    r = e.remarkRehypeOptions ? { ...e.remarkRehypeOptions, ..._r } : _r;
  return rc().use(Wa).use(t).use(Bu, r).use(n);
}
function pc(e) {
  const n = e.children || "",
    t = new Fi();
  return (typeof n == "string" && (t.value = n), t);
}
function fc(e, n) {
  const t = n.allowedElements,
    r = n.allowElement,
    i = n.components,
    s = n.disallowedElements,
    l = n.skipHtml,
    o = n.unwrapDisallowed,
    a = n.urlTransform || mc;
  for (const h of uc)
    Object.hasOwn(n, h.from) && ("" + h.from + (h.to ? "use `" + h.to + "` instead" : "remove it") + oc + h.id, void 0);
  return (
    Wn(e, u),
    Is(e, {
      Fragment: p.Fragment,
      components: i,
      ignoreInvalidStyle: !0,
      jsx: p.jsx,
      jsxs: p.jsxs,
      passKeys: !0,
      passNode: !0,
    })
  );
  function u(h, c, m) {
    if (h.type === "raw" && m && typeof c == "number")
      return (l ? m.children.splice(c, 1) : (m.children[c] = { type: "text", value: h.value }), c);
    if (h.type === "element") {
      let f;
      for (f in nn)
        if (Object.hasOwn(nn, f) && Object.hasOwn(h.properties, f)) {
          const g = h.properties[f],
            y = nn[f];
          (y === null || y.includes(h.tagName)) && (h.properties[f] = a(String(g || ""), f, h));
        }
    }
    if (h.type === "element") {
      let f = t ? !t.includes(h.tagName) : s ? s.includes(h.tagName) : !1;
      if ((!f && r && typeof c == "number" && (f = !r(h, c, m)), f && m && typeof c == "number"))
        return (o && h.children ? m.children.splice(c, 1, ...h.children) : m.children.splice(c, 1), c);
    }
  }
}
function mc(e) {
  const n = e.indexOf(":"),
    t = e.indexOf("?"),
    r = e.indexOf("#"),
    i = e.indexOf("/");
  return n === -1 || (i !== -1 && n > i) || (t !== -1 && n > t) || (r !== -1 && n > r) || ac.test(e.slice(0, n))
    ? e
    : "";
}
function Br(e, n) {
  const t = String(e);
  if (typeof n != "string") throw new TypeError("Expected character");
  let r = 0,
    i = t.indexOf(n);
  for (; i !== -1;) (r++, (i = t.indexOf(n, i + n.length)));
  return r;
}
function dc(e) {
  if (typeof e != "string") throw new TypeError("Expected a string");
  return e.replace(/[|\\{}()[\]^$+*?.]/g, "\\$&").replace(/-/g, "\\x2d");
}
function gc(e, n, t) {
  const i = Gt((t || {}).ignore || []),
    s = xc(n);
  let l = -1;
  for (; ++l < s.length;) Li(e, "text", o);
  function o(u, h) {
    let c = -1,
      m;
    for (; ++c < h.length;) {
      const f = h[c],
        g = m ? m.children : void 0;
      if (i(f, g ? g.indexOf(f) : void 0, m)) return;
      m = f;
    }
    if (m) return a(u, h);
  }
  function a(u, h) {
    const c = h[h.length - 1],
      m = s[l][0],
      f = s[l][1];
    let g = 0;
    const j = c.children.indexOf(u);
    let w = !1,
      v = [];
    m.lastIndex = 0;
    let E = m.exec(u.value);
    for (; E;) {
      const z = E.index,
        F = { index: E.index, input: E.input, stack: [...h, u] };
      let C = f(...E, F);
      if (
        (typeof C == "string" && (C = C.length > 0 ? { type: "text", value: C } : void 0),
        C === !1
          ? (m.lastIndex = z + 1)
          : (g !== z && v.push({ type: "text", value: u.value.slice(g, z) }),
            Array.isArray(C) ? v.push(...C) : C && v.push(C),
            (g = z + E[0].length),
            (w = !0)),
        !m.global)
      )
        break;
      E = m.exec(u.value);
    }
    return (
      w
        ? (g < u.value.length && v.push({ type: "text", value: u.value.slice(g) }), c.children.splice(j, 1, ...v))
        : (v = [u]),
      j + v.length
    );
  }
}
function xc(e) {
  const n = [];
  if (!Array.isArray(e)) throw new TypeError("Expected find and replace tuple or list of tuples");
  const t = !e[0] || Array.isArray(e[0]) ? e : [e];
  let r = -1;
  for (; ++r < t.length;) {
    const i = t[r];
    n.push([yc(i[0]), kc(i[1])]);
  }
  return n;
}
function yc(e) {
  return typeof e == "string" ? new RegExp(dc(e), "g") : e;
}
function kc(e) {
  return typeof e == "function"
    ? e
    : function () {
        return e;
      };
}
const fn = "phrasing",
  mn = ["autolink", "link", "image", "label"];
function bc() {
  return {
    transforms: [Tc],
    enter: { literalAutolink: Sc, literalAutolinkEmail: dn, literalAutolinkHttp: dn, literalAutolinkWww: dn },
    exit: { literalAutolink: Ec, literalAutolinkEmail: jc, literalAutolinkHttp: Cc, literalAutolinkWww: vc },
  };
}
function wc() {
  return {
    unsafe: [
      { character: "@", before: "[+\\-.\\w]", after: "[\\-.\\w]", inConstruct: fn, notInConstruct: mn },
      { character: ".", before: "[Ww]", after: "[\\-.\\w]", inConstruct: fn, notInConstruct: mn },
      { character: ":", before: "[ps]", after: "\\/", inConstruct: fn, notInConstruct: mn },
    ],
  };
}
function Sc(e) {
  this.enter({ type: "link", title: null, url: "", children: [] }, e);
}
function dn(e) {
  this.config.enter.autolinkProtocol.call(this, e);
}
function Cc(e) {
  this.config.exit.autolinkProtocol.call(this, e);
}
function vc(e) {
  this.config.exit.data.call(this, e);
  const n = this.stack[this.stack.length - 1];
  (n.type, (n.url = "http://" + this.sliceSerialize(e)));
}
function jc(e) {
  this.config.exit.autolinkEmail.call(this, e);
}
function Ec(e) {
  this.exit(e);
}
function Tc(e) {
  gc(
    e,
    [
      [/(https?:\/\/|www(?=\.))([-.\w]+)([^ \t\r\n]*)/gi, Ic],
      [new RegExp("(?<=^|\\s|\\p{P}|\\p{S})([-.\\w+]+)@([-\\w]+(?:\\.[-\\w]+)+)", "gu"), Ac],
    ],
    { ignore: ["link", "linkReference"] },
  );
}
function Ic(e, n, t, r, i) {
  let s = "";
  if (!Mi(i) || (/^w/i.test(n) && ((t = n + t), (n = ""), (s = "http://")), !Dc(t))) return !1;
  const l = Nc(t + r);
  if (!l[0]) return !1;
  const o = { type: "link", title: null, url: s + n + l[0], children: [{ type: "text", value: n + l[0] }] };
  return l[1] ? [o, { type: "text", value: l[1] }] : o;
}
function Ac(e, n, t, r) {
  return !Mi(r, !0) || /[-\d_]$/.test(t)
    ? !1
    : { type: "link", title: null, url: "mailto:" + n + "@" + t, children: [{ type: "text", value: n + "@" + t }] };
}
function Dc(e) {
  const n = e.split(".");
  return !(
    n.length < 2 ||
    (n[n.length - 1] && (/_/.test(n[n.length - 1]) || !/[a-zA-Z\d]/.test(n[n.length - 1]))) ||
    (n[n.length - 2] && (/_/.test(n[n.length - 2]) || !/[a-zA-Z\d]/.test(n[n.length - 2])))
  );
}
function Nc(e) {
  const n = /[!"&'),.:;<>?\]}]+$/.exec(e);
  if (!n) return [e, void 0];
  e = e.slice(0, n.index);
  let t = n[0],
    r = t.indexOf(")");
  const i = Br(e, "(");
  let s = Br(e, ")");
  for (; r !== -1 && i > s;) ((e += t.slice(0, r + 1)), (t = t.slice(r + 1)), (r = t.indexOf(")")), s++);
  return [e, t];
}
function Mi(e, n) {
  const t = e.input.charCodeAt(e.index - 1);
  return (e.index === 0 || _e(t) || Vt(t)) && (!n || t !== 47);
}
Oi.peek = Bc;
function Pc() {
  this.buffer();
}
function zc(e) {
  this.enter({ type: "footnoteReference", identifier: "", label: "" }, e);
}
function Lc() {
  this.buffer();
}
function Rc(e) {
  this.enter({ type: "footnoteDefinition", identifier: "", label: "", children: [] }, e);
}
function Fc(e) {
  const n = this.resume(),
    t = this.stack[this.stack.length - 1];
  (t.type, (t.identifier = ye(this.sliceSerialize(e)).toLowerCase()), (t.label = n));
}
function Mc(e) {
  this.exit(e);
}
function Oc(e) {
  const n = this.resume(),
    t = this.stack[this.stack.length - 1];
  (t.type, (t.identifier = ye(this.sliceSerialize(e)).toLowerCase()), (t.label = n));
}
function _c(e) {
  this.exit(e);
}
function Bc() {
  return "[";
}
function Oi(e, n, t, r) {
  const i = t.createTracker(r);
  let s = i.move("[^");
  const l = t.enter("footnoteReference"),
    o = t.enter("reference");
  return ((s += i.move(t.safe(t.associationId(e), { after: "]", before: s }))), o(), l(), (s += i.move("]")), s);
}
function Hc() {
  return {
    enter: {
      gfmFootnoteCallString: Pc,
      gfmFootnoteCall: zc,
      gfmFootnoteDefinitionLabelString: Lc,
      gfmFootnoteDefinition: Rc,
    },
    exit: {
      gfmFootnoteCallString: Fc,
      gfmFootnoteCall: Mc,
      gfmFootnoteDefinitionLabelString: Oc,
      gfmFootnoteDefinition: _c,
    },
  };
}
function $c(e) {
  let n = !1;
  return (
    e && e.firstLineBlank && (n = !0),
    {
      handlers: { footnoteDefinition: t, footnoteReference: Oi },
      unsafe: [{ character: "[", inConstruct: ["label", "phrasing", "reference"] }],
    }
  );
  function t(r, i, s, l) {
    const o = s.createTracker(l);
    let a = o.move("[^");
    const u = s.enter("footnoteDefinition"),
      h = s.enter("label");
    return (
      (a += o.move(s.safe(s.associationId(r), { before: a, after: "]" }))),
      h(),
      (a += o.move("]:")),
      r.children &&
        r.children.length > 0 &&
        (o.shift(4),
        (a += o.move(
          (n
            ? `
`
            : " ") + s.indentLines(s.containerFlow(r, o.current()), n ? _i : Uc),
        ))),
      u(),
      a
    );
  }
}
function Uc(e, n, t) {
  return n === 0 ? e : _i(e, n, t);
}
function _i(e, n, t) {
  return (t ? "" : "    ") + e;
}
const qc = ["autolink", "destinationLiteral", "destinationRaw", "reference", "titleQuote", "titleApostrophe"];
Bi.peek = Jc;
function Vc() {
  return { canContainEols: ["delete"], enter: { strikethrough: Yc }, exit: { strikethrough: Gc } };
}
function Wc() {
  return { unsafe: [{ character: "~", inConstruct: "phrasing", notInConstruct: qc }], handlers: { delete: Bi } };
}
function Yc(e) {
  this.enter({ type: "delete", children: [] }, e);
}
function Gc(e) {
  this.exit(e);
}
function Bi(e, n, t, r) {
  const i = t.createTracker(r),
    s = t.enter("strikethrough");
  let l = i.move("~~");
  return ((l += t.containerPhrasing(e, { ...i.current(), before: l, after: "~" })), (l += i.move("~~")), s(), l);
}
function Jc() {
  return "~";
}
function Xc(e) {
  return e.length;
}
function Kc(e, n) {
  const t = n || {},
    r = (t.align || []).concat(),
    i = t.stringLength || Xc,
    s = [],
    l = [],
    o = [],
    a = [];
  let u = 0,
    h = -1;
  for (; ++h < e.length;) {
    const y = [],
      j = [];
    let w = -1;
    for (e[h].length > u && (u = e[h].length); ++w < e[h].length;) {
      const v = Qc(e[h][w]);
      if (t.alignDelimiters !== !1) {
        const E = i(v);
        ((j[w] = E), (a[w] === void 0 || E > a[w]) && (a[w] = E));
      }
      y.push(v);
    }
    ((l[h] = y), (o[h] = j));
  }
  let c = -1;
  if (typeof r == "object" && "length" in r) for (; ++c < u;) s[c] = Hr(r[c]);
  else {
    const y = Hr(r);
    for (; ++c < u;) s[c] = y;
  }
  c = -1;
  const m = [],
    f = [];
  for (; ++c < u;) {
    const y = s[c];
    let j = "",
      w = "";
    y === 99 ? ((j = ":"), (w = ":")) : y === 108 ? (j = ":") : y === 114 && (w = ":");
    let v = t.alignDelimiters === !1 ? 1 : Math.max(1, a[c] - j.length - w.length);
    const E = j + "-".repeat(v) + w;
    (t.alignDelimiters !== !1 && ((v = j.length + v + w.length), v > a[c] && (a[c] = v), (f[c] = v)), (m[c] = E));
  }
  (l.splice(1, 0, m), o.splice(1, 0, f), (h = -1));
  const g = [];
  for (; ++h < l.length;) {
    const y = l[h],
      j = o[h];
    c = -1;
    const w = [];
    for (; ++c < u;) {
      const v = y[c] || "";
      let E = "",
        z = "";
      if (t.alignDelimiters !== !1) {
        const F = a[c] - (j[c] || 0),
          C = s[c];
        C === 114
          ? (E = " ".repeat(F))
          : C === 99
            ? F % 2
              ? ((E = " ".repeat(F / 2 + 0.5)), (z = " ".repeat(F / 2 - 0.5)))
              : ((E = " ".repeat(F / 2)), (z = E))
            : (z = " ".repeat(F));
      }
      (t.delimiterStart !== !1 && !c && w.push("|"),
        t.padding !== !1 && !(t.alignDelimiters === !1 && v === "") && (t.delimiterStart !== !1 || c) && w.push(" "),
        t.alignDelimiters !== !1 && w.push(E),
        w.push(v),
        t.alignDelimiters !== !1 && w.push(z),
        t.padding !== !1 && w.push(" "),
        (t.delimiterEnd !== !1 || c !== u - 1) && w.push("|"));
    }
    g.push(t.delimiterEnd === !1 ? w.join("").replace(/ +$/, "") : w.join(""));
  }
  return g.join(`
`);
}
function Qc(e) {
  return e == null ? "" : String(e);
}
function Hr(e) {
  const n = typeof e == "string" ? e.codePointAt(0) : 0;
  return n === 67 || n === 99 ? 99 : n === 76 || n === 108 ? 108 : n === 82 || n === 114 ? 114 : 0;
}
function Zc(e, n, t, r) {
  const i = t.enter("blockquote"),
    s = t.createTracker(r);
  (s.move("> "), s.shift(2));
  const l = t.indentLines(t.containerFlow(e, s.current()), eh);
  return (i(), l);
}
function eh(e, n, t) {
  return ">" + (t ? "" : " ") + e;
}
function th(e, n) {
  return $r(e, n.inConstruct, !0) && !$r(e, n.notInConstruct, !1);
}
function $r(e, n, t) {
  if ((typeof n == "string" && (n = [n]), !n || n.length === 0)) return t;
  let r = -1;
  for (; ++r < n.length;) if (e.includes(n[r])) return !0;
  return !1;
}
function Ur(e, n, t, r) {
  let i = -1;
  for (; ++i < t.unsafe.length;)
    if (
      t.unsafe[i].character ===
        `
` &&
      th(t.stack, t.unsafe[i])
    )
      return /[ \t]/.test(r.before) ? "" : " ";
  return `\\
`;
}
function nh(e, n) {
  const t = String(e);
  let r = t.indexOf(n),
    i = r,
    s = 0,
    l = 0;
  if (typeof n != "string") throw new TypeError("Expected substring");
  for (; r !== -1;) (r === i ? ++s > l && (l = s) : (s = 1), (i = r + n.length), (r = t.indexOf(n, i)));
  return l;
}
function rh(e, n) {
  return !!(
    n.options.fences === !1 &&
    e.value &&
    !e.lang &&
    /[^ \r\n]/.test(e.value) &&
    !/^[\t ]*(?:[\r\n]|$)|(?:^|[\r\n])[\t ]*$/.test(e.value)
  );
}
function ih(e) {
  const n = e.options.fence || "`";
  if (n !== "`" && n !== "~")
    throw new Error("Cannot serialize code with `" + n + "` for `options.fence`, expected `` ` `` or `~`");
  return n;
}
function lh(e, n, t, r) {
  const i = ih(t),
    s = e.value || "",
    l = i === "`" ? "GraveAccent" : "Tilde";
  if (rh(e, t)) {
    const c = t.enter("codeIndented"),
      m = t.indentLines(s, sh);
    return (c(), m);
  }
  const o = t.createTracker(r),
    a = i.repeat(Math.max(nh(s, i) + 1, 3)),
    u = t.enter("codeFenced");
  let h = o.move(a);
  if (e.lang) {
    const c = t.enter(`codeFencedLang${l}`);
    ((h += o.move(t.safe(e.lang, { before: h, after: " ", encode: ["`"], ...o.current() }))), c());
  }
  if (e.lang && e.meta) {
    const c = t.enter(`codeFencedMeta${l}`);
    ((h += o.move(" ")),
      (h += o.move(
        t.safe(e.meta, {
          before: h,
          after: `
`,
          encode: ["`"],
          ...o.current(),
        }),
      )),
      c());
  }
  return (
    (h += o.move(`
`)),
    s &&
      (h += o.move(
        s +
          `
`,
      )),
    (h += o.move(a)),
    u(),
    h
  );
}
function sh(e, n, t) {
  return (t ? "" : "    ") + e;
}
function Gn(e) {
  const n = e.options.quote || '"';
  if (n !== '"' && n !== "'")
    throw new Error("Cannot serialize title with `" + n + "` for `options.quote`, expected `\"`, or `'`");
  return n;
}
function oh(e, n, t, r) {
  const i = Gn(t),
    s = i === '"' ? "Quote" : "Apostrophe",
    l = t.enter("definition");
  let o = t.enter("label");
  const a = t.createTracker(r);
  let u = a.move("[");
  return (
    (u += a.move(t.safe(t.associationId(e), { before: u, after: "]", ...a.current() }))),
    (u += a.move("]: ")),
    o(),
    !e.url || /[\0- \u007F]/.test(e.url)
      ? ((o = t.enter("destinationLiteral")),
        (u += a.move("<")),
        (u += a.move(t.safe(e.url, { before: u, after: ">", ...a.current() }))),
        (u += a.move(">")))
      : ((o = t.enter("destinationRaw")),
        (u += a.move(
          t.safe(e.url, {
            before: u,
            after: e.title
              ? " "
              : `
`,
            ...a.current(),
          }),
        ))),
    o(),
    e.title &&
      ((o = t.enter(`title${s}`)),
      (u += a.move(" " + i)),
      (u += a.move(t.safe(e.title, { before: u, after: i, ...a.current() }))),
      (u += a.move(i)),
      o()),
    l(),
    u
  );
}
function ah(e) {
  const n = e.options.emphasis || "*";
  if (n !== "*" && n !== "_")
    throw new Error("Cannot serialize emphasis with `" + n + "` for `options.emphasis`, expected `*`, or `_`");
  return n;
}
function ot(e) {
  return "&#x" + e.toString(16).toUpperCase() + ";";
}
function Ft(e, n, t) {
  const r = We(e),
    i = We(n);
  return r === void 0
    ? i === void 0
      ? t === "_"
        ? { inside: !0, outside: !0 }
        : { inside: !1, outside: !1 }
      : i === 1
        ? { inside: !0, outside: !0 }
        : { inside: !1, outside: !0 }
    : r === 1
      ? i === void 0
        ? { inside: !1, outside: !1 }
        : i === 1
          ? { inside: !0, outside: !0 }
          : { inside: !1, outside: !1 }
      : i === void 0
        ? { inside: !1, outside: !1 }
        : i === 1
          ? { inside: !0, outside: !1 }
          : { inside: !1, outside: !1 };
}
Hi.peek = uh;
function Hi(e, n, t, r) {
  const i = ah(t),
    s = t.enter("emphasis"),
    l = t.createTracker(r),
    o = l.move(i);
  let a = l.move(t.containerPhrasing(e, { after: i, before: o, ...l.current() }));
  const u = a.charCodeAt(0),
    h = Ft(r.before.charCodeAt(r.before.length - 1), u, i);
  h.inside && (a = ot(u) + a.slice(1));
  const c = a.charCodeAt(a.length - 1),
    m = Ft(r.after.charCodeAt(0), c, i);
  m.inside && (a = a.slice(0, -1) + ot(c));
  const f = l.move(i);
  return (s(), (t.attentionEncodeSurroundingInfo = { after: m.outside, before: h.outside }), o + a + f);
}
function uh(e, n, t) {
  return t.options.emphasis || "*";
}
function ch(e, n) {
  let t = !1;
  return (
    Wn(e, function (r) {
      if (("value" in r && /\r?\n|\r/.test(r.value)) || r.type === "break") return ((t = !0), Tn);
    }),
    !!((!e.depth || e.depth < 3) && _n(e) && (n.options.setext || t))
  );
}
function hh(e, n, t, r) {
  const i = Math.max(Math.min(6, e.depth || 1), 1),
    s = t.createTracker(r);
  if (ch(e, t)) {
    const h = t.enter("headingSetext"),
      c = t.enter("phrasing"),
      m = t.containerPhrasing(e, {
        ...s.current(),
        before: `
`,
        after: `
`,
      });
    return (
      c(),
      h(),
      m +
        `
` +
        (i === 1 ? "=" : "-").repeat(
          m.length -
            (Math.max(
              m.lastIndexOf("\r"),
              m.lastIndexOf(`
`),
            ) +
              1),
        )
    );
  }
  const l = "#".repeat(i),
    o = t.enter("headingAtx"),
    a = t.enter("phrasing");
  s.move(l + " ");
  let u = t.containerPhrasing(e, {
    before: "# ",
    after: `
`,
    ...s.current(),
  });
  return (
    /^[\t ]/.test(u) && (u = ot(u.charCodeAt(0)) + u.slice(1)),
    (u = u ? l + " " + u : l),
    t.options.closeAtx && (u += " " + l),
    a(),
    o(),
    u
  );
}
$i.peek = ph;
function $i(e) {
  return e.value || "";
}
function ph() {
  return "<";
}
Ui.peek = fh;
function Ui(e, n, t, r) {
  const i = Gn(t),
    s = i === '"' ? "Quote" : "Apostrophe",
    l = t.enter("image");
  let o = t.enter("label");
  const a = t.createTracker(r);
  let u = a.move("![");
  return (
    (u += a.move(t.safe(e.alt, { before: u, after: "]", ...a.current() }))),
    (u += a.move("](")),
    o(),
    (!e.url && e.title) || /[\0- \u007F]/.test(e.url)
      ? ((o = t.enter("destinationLiteral")),
        (u += a.move("<")),
        (u += a.move(t.safe(e.url, { before: u, after: ">", ...a.current() }))),
        (u += a.move(">")))
      : ((o = t.enter("destinationRaw")),
        (u += a.move(t.safe(e.url, { before: u, after: e.title ? " " : ")", ...a.current() })))),
    o(),
    e.title &&
      ((o = t.enter(`title${s}`)),
      (u += a.move(" " + i)),
      (u += a.move(t.safe(e.title, { before: u, after: i, ...a.current() }))),
      (u += a.move(i)),
      o()),
    (u += a.move(")")),
    l(),
    u
  );
}
function fh() {
  return "!";
}
qi.peek = mh;
function qi(e, n, t, r) {
  const i = e.referenceType,
    s = t.enter("imageReference");
  let l = t.enter("label");
  const o = t.createTracker(r);
  let a = o.move("![");
  const u = t.safe(e.alt, { before: a, after: "]", ...o.current() });
  ((a += o.move(u + "][")), l());
  const h = t.stack;
  ((t.stack = []), (l = t.enter("reference")));
  const c = t.safe(t.associationId(e), { before: a, after: "]", ...o.current() });
  return (
    l(),
    (t.stack = h),
    s(),
    i === "full" || !u || u !== c
      ? (a += o.move(c + "]"))
      : i === "shortcut"
        ? (a = a.slice(0, -1))
        : (a += o.move("]")),
    a
  );
}
function mh() {
  return "!";
}
Vi.peek = dh;
function Vi(e, n, t) {
  let r = e.value || "",
    i = "`",
    s = -1;
  for (; new RegExp("(^|[^`])" + i + "([^`]|$)").test(r);) i += "`";
  for (
    /[^ \r\n]/.test(r) && ((/^[ \r\n]/.test(r) && /[ \r\n]$/.test(r)) || /^`|`$/.test(r)) && (r = " " + r + " ");
    ++s < t.unsafe.length;
  ) {
    const l = t.unsafe[s],
      o = t.compilePattern(l);
    let a;
    if (l.atBreak)
      for (; (a = o.exec(r));) {
        let u = a.index;
        (r.charCodeAt(u) === 10 && r.charCodeAt(u - 1) === 13 && u--, (r = r.slice(0, u) + " " + r.slice(a.index + 1)));
      }
  }
  return i + r + i;
}
function dh() {
  return "`";
}
function Wi(e, n) {
  const t = _n(e);
  return !!(
    !n.options.resourceLink &&
    e.url &&
    !e.title &&
    e.children &&
    e.children.length === 1 &&
    e.children[0].type === "text" &&
    (t === e.url || "mailto:" + t === e.url) &&
    /^[a-z][a-z+.-]+:/i.test(e.url) &&
    !/[\0- <>\u007F]/.test(e.url)
  );
}
Yi.peek = gh;
function Yi(e, n, t, r) {
  const i = Gn(t),
    s = i === '"' ? "Quote" : "Apostrophe",
    l = t.createTracker(r);
  let o, a;
  if (Wi(e, t)) {
    const h = t.stack;
    ((t.stack = []), (o = t.enter("autolink")));
    let c = l.move("<");
    return (
      (c += l.move(t.containerPhrasing(e, { before: c, after: ">", ...l.current() }))),
      (c += l.move(">")),
      o(),
      (t.stack = h),
      c
    );
  }
  ((o = t.enter("link")), (a = t.enter("label")));
  let u = l.move("[");
  return (
    (u += l.move(t.containerPhrasing(e, { before: u, after: "](", ...l.current() }))),
    (u += l.move("](")),
    a(),
    (!e.url && e.title) || /[\0- \u007F]/.test(e.url)
      ? ((a = t.enter("destinationLiteral")),
        (u += l.move("<")),
        (u += l.move(t.safe(e.url, { before: u, after: ">", ...l.current() }))),
        (u += l.move(">")))
      : ((a = t.enter("destinationRaw")),
        (u += l.move(t.safe(e.url, { before: u, after: e.title ? " " : ")", ...l.current() })))),
    a(),
    e.title &&
      ((a = t.enter(`title${s}`)),
      (u += l.move(" " + i)),
      (u += l.move(t.safe(e.title, { before: u, after: i, ...l.current() }))),
      (u += l.move(i)),
      a()),
    (u += l.move(")")),
    o(),
    u
  );
}
function gh(e, n, t) {
  return Wi(e, t) ? "<" : "[";
}
Gi.peek = xh;
function Gi(e, n, t, r) {
  const i = e.referenceType,
    s = t.enter("linkReference");
  let l = t.enter("label");
  const o = t.createTracker(r);
  let a = o.move("[");
  const u = t.containerPhrasing(e, { before: a, after: "]", ...o.current() });
  ((a += o.move(u + "][")), l());
  const h = t.stack;
  ((t.stack = []), (l = t.enter("reference")));
  const c = t.safe(t.associationId(e), { before: a, after: "]", ...o.current() });
  return (
    l(),
    (t.stack = h),
    s(),
    i === "full" || !u || u !== c
      ? (a += o.move(c + "]"))
      : i === "shortcut"
        ? (a = a.slice(0, -1))
        : (a += o.move("]")),
    a
  );
}
function xh() {
  return "[";
}
function Jn(e) {
  const n = e.options.bullet || "*";
  if (n !== "*" && n !== "+" && n !== "-")
    throw new Error("Cannot serialize items with `" + n + "` for `options.bullet`, expected `*`, `+`, or `-`");
  return n;
}
function yh(e) {
  const n = Jn(e),
    t = e.options.bulletOther;
  if (!t) return n === "*" ? "-" : "*";
  if (t !== "*" && t !== "+" && t !== "-")
    throw new Error("Cannot serialize items with `" + t + "` for `options.bulletOther`, expected `*`, `+`, or `-`");
  if (t === n) throw new Error("Expected `bullet` (`" + n + "`) and `bulletOther` (`" + t + "`) to be different");
  return t;
}
function kh(e) {
  const n = e.options.bulletOrdered || ".";
  if (n !== "." && n !== ")")
    throw new Error("Cannot serialize items with `" + n + "` for `options.bulletOrdered`, expected `.` or `)`");
  return n;
}
function Ji(e) {
  const n = e.options.rule || "*";
  if (n !== "*" && n !== "-" && n !== "_")
    throw new Error("Cannot serialize rules with `" + n + "` for `options.rule`, expected `*`, `-`, or `_`");
  return n;
}
function bh(e, n, t, r) {
  const i = t.enter("list"),
    s = t.bulletCurrent;
  let l = e.ordered ? kh(t) : Jn(t);
  const o = e.ordered ? (l === "." ? ")" : ".") : yh(t);
  let a = n && t.bulletLastUsed ? l === t.bulletLastUsed : !1;
  if (!e.ordered) {
    const h = e.children ? e.children[0] : void 0;
    if (
      ((l === "*" || l === "-") &&
        h &&
        (!h.children || !h.children[0]) &&
        t.stack[t.stack.length - 1] === "list" &&
        t.stack[t.stack.length - 2] === "listItem" &&
        t.stack[t.stack.length - 3] === "list" &&
        t.stack[t.stack.length - 4] === "listItem" &&
        t.indexStack[t.indexStack.length - 1] === 0 &&
        t.indexStack[t.indexStack.length - 2] === 0 &&
        t.indexStack[t.indexStack.length - 3] === 0 &&
        (a = !0),
      Ji(t) === l && h)
    ) {
      let c = -1;
      for (; ++c < e.children.length;) {
        const m = e.children[c];
        if (m && m.type === "listItem" && m.children && m.children[0] && m.children[0].type === "thematicBreak") {
          a = !0;
          break;
        }
      }
    }
  }
  (a && (l = o), (t.bulletCurrent = l));
  const u = t.containerFlow(e, r);
  return ((t.bulletLastUsed = l), (t.bulletCurrent = s), i(), u);
}
function wh(e) {
  const n = e.options.listItemIndent || "one";
  if (n !== "tab" && n !== "one" && n !== "mixed")
    throw new Error(
      "Cannot serialize items with `" + n + "` for `options.listItemIndent`, expected `tab`, `one`, or `mixed`",
    );
  return n;
}
function Sh(e, n, t, r) {
  const i = wh(t);
  let s = t.bulletCurrent || Jn(t);
  n &&
    n.type === "list" &&
    n.ordered &&
    (s =
      (typeof n.start == "number" && n.start > -1 ? n.start : 1) +
      (t.options.incrementListMarker === !1 ? 0 : n.children.indexOf(e)) +
      s);
  let l = s.length + 1;
  (i === "tab" || (i === "mixed" && ((n && n.type === "list" && n.spread) || e.spread))) && (l = Math.ceil(l / 4) * 4);
  const o = t.createTracker(r);
  (o.move(s + " ".repeat(l - s.length)), o.shift(l));
  const a = t.enter("listItem"),
    u = t.indentLines(t.containerFlow(e, o.current()), h);
  return (a(), u);
  function h(c, m, f) {
    return m ? (f ? "" : " ".repeat(l)) + c : (f ? s : s + " ".repeat(l - s.length)) + c;
  }
}
function Ch(e, n, t, r) {
  const i = t.enter("paragraph"),
    s = t.enter("phrasing"),
    l = t.containerPhrasing(e, r);
  return (s(), i(), l);
}
const vh = Gt([
  "break",
  "delete",
  "emphasis",
  "footnote",
  "footnoteReference",
  "image",
  "imageReference",
  "inlineCode",
  "inlineMath",
  "link",
  "linkReference",
  "mdxJsxTextElement",
  "mdxTextExpression",
  "strong",
  "text",
  "textDirective",
]);
function jh(e, n, t, r) {
  return (
    e.children.some(function (l) {
      return vh(l);
    })
      ? t.containerPhrasing
      : t.containerFlow
  ).call(t, e, r);
}
function Eh(e) {
  const n = e.options.strong || "*";
  if (n !== "*" && n !== "_")
    throw new Error("Cannot serialize strong with `" + n + "` for `options.strong`, expected `*`, or `_`");
  return n;
}
Xi.peek = Th;
function Xi(e, n, t, r) {
  const i = Eh(t),
    s = t.enter("strong"),
    l = t.createTracker(r),
    o = l.move(i + i);
  let a = l.move(t.containerPhrasing(e, { after: i, before: o, ...l.current() }));
  const u = a.charCodeAt(0),
    h = Ft(r.before.charCodeAt(r.before.length - 1), u, i);
  h.inside && (a = ot(u) + a.slice(1));
  const c = a.charCodeAt(a.length - 1),
    m = Ft(r.after.charCodeAt(0), c, i);
  m.inside && (a = a.slice(0, -1) + ot(c));
  const f = l.move(i + i);
  return (s(), (t.attentionEncodeSurroundingInfo = { after: m.outside, before: h.outside }), o + a + f);
}
function Th(e, n, t) {
  return t.options.strong || "*";
}
function Ih(e, n, t, r) {
  return t.safe(e.value, r);
}
function Ah(e) {
  const n = e.options.ruleRepetition || 3;
  if (n < 3)
    throw new Error(
      "Cannot serialize rules with repetition `" + n + "` for `options.ruleRepetition`, expected `3` or more",
    );
  return n;
}
function Dh(e, n, t) {
  const r = (Ji(t) + (t.options.ruleSpaces ? " " : "")).repeat(Ah(t));
  return t.options.ruleSpaces ? r.slice(0, -1) : r;
}
const Ki = {
  blockquote: Zc,
  break: Ur,
  code: lh,
  definition: oh,
  emphasis: Hi,
  hardBreak: Ur,
  heading: hh,
  html: $i,
  image: Ui,
  imageReference: qi,
  inlineCode: Vi,
  link: Yi,
  linkReference: Gi,
  list: bh,
  listItem: Sh,
  paragraph: Ch,
  root: jh,
  strong: Xi,
  text: Ih,
  thematicBreak: Dh,
};
function Nh() {
  return {
    enter: { table: Ph, tableData: qr, tableHeader: qr, tableRow: Lh },
    exit: { codeText: Rh, table: zh, tableData: gn, tableHeader: gn, tableRow: gn },
  };
}
function Ph(e) {
  const n = e._align;
  (this.enter(
    {
      type: "table",
      align: n.map(function (t) {
        return t === "none" ? null : t;
      }),
      children: [],
    },
    e,
  ),
    (this.data.inTable = !0));
}
function zh(e) {
  (this.exit(e), (this.data.inTable = void 0));
}
function Lh(e) {
  this.enter({ type: "tableRow", children: [] }, e);
}
function gn(e) {
  this.exit(e);
}
function qr(e) {
  this.enter({ type: "tableCell", children: [] }, e);
}
function Rh(e) {
  let n = this.resume();
  this.data.inTable && (n = n.replace(/\\([\\|])/g, Fh));
  const t = this.stack[this.stack.length - 1];
  (t.type, (t.value = n), this.exit(e));
}
function Fh(e, n) {
  return n === "|" ? n : e;
}
function Mh(e) {
  const n = e || {},
    t = n.tableCellPadding,
    r = n.tablePipeAlign,
    i = n.stringLength,
    s = t ? " " : "|";
  return {
    unsafe: [
      { character: "\r", inConstruct: "tableCell" },
      {
        character: `
`,
        inConstruct: "tableCell",
      },
      { atBreak: !0, character: "|", after: "[	 :-]" },
      { character: "|", inConstruct: "tableCell" },
      { atBreak: !0, character: ":", after: "-" },
      { atBreak: !0, character: "-", after: "[:|-]" },
    ],
    handlers: { inlineCode: m, table: l, tableCell: a, tableRow: o },
  };
  function l(f, g, y, j) {
    return u(h(f, y, j), f.align);
  }
  function o(f, g, y, j) {
    const w = c(f, y, j),
      v = u([w]);
    return v.slice(
      0,
      v.indexOf(`
`),
    );
  }
  function a(f, g, y, j) {
    const w = y.enter("tableCell"),
      v = y.enter("phrasing"),
      E = y.containerPhrasing(f, { ...j, before: s, after: s });
    return (v(), w(), E);
  }
  function u(f, g) {
    return Kc(f, { align: g, alignDelimiters: r, padding: t, stringLength: i });
  }
  function h(f, g, y) {
    const j = f.children;
    let w = -1;
    const v = [],
      E = g.enter("table");
    for (; ++w < j.length;) v[w] = c(j[w], g, y);
    return (E(), v);
  }
  function c(f, g, y) {
    const j = f.children;
    let w = -1;
    const v = [],
      E = g.enter("tableRow");
    for (; ++w < j.length;) v[w] = a(j[w], f, g, y);
    return (E(), v);
  }
  function m(f, g, y) {
    let j = Ki.inlineCode(f, g, y);
    return (y.stack.includes("tableCell") && (j = j.replace(/\|/g, "\\$&")), j);
  }
}
function Oh() {
  return { exit: { taskListCheckValueChecked: Vr, taskListCheckValueUnchecked: Vr, paragraph: Bh } };
}
function _h() {
  return { unsafe: [{ atBreak: !0, character: "-", after: "[:|-]" }], handlers: { listItem: Hh } };
}
function Vr(e) {
  const n = this.stack[this.stack.length - 2];
  (n.type, (n.checked = e.type === "taskListCheckValueChecked"));
}
function Bh(e) {
  const n = this.stack[this.stack.length - 2];
  if (n && n.type === "listItem" && typeof n.checked == "boolean") {
    const t = this.stack[this.stack.length - 1];
    t.type;
    const r = t.children[0];
    if (r && r.type === "text") {
      const i = n.children;
      let s = -1,
        l;
      for (; ++s < i.length;) {
        const o = i[s];
        if (o.type === "paragraph") {
          l = o;
          break;
        }
      }
      l === t &&
        ((r.value = r.value.slice(1)),
        r.value.length === 0
          ? t.children.shift()
          : t.position &&
            r.position &&
            typeof r.position.start.offset == "number" &&
            (r.position.start.column++,
            r.position.start.offset++,
            (t.position.start = Object.assign({}, r.position.start))));
    }
  }
  this.exit(e);
}
function Hh(e, n, t, r) {
  const i = e.children[0],
    s = typeof e.checked == "boolean" && i && i.type === "paragraph",
    l = "[" + (e.checked ? "x" : " ") + "] ",
    o = t.createTracker(r);
  s && o.move(l);
  let a = Ki.listItem(e, n, t, { ...r, ...o.current() });
  return (s && (a = a.replace(/^(?:[*+-]|\d+\.)([\r\n]| {1,3})/, u)), a);
  function u(h) {
    return h + l;
  }
}
function $h() {
  return [bc(), Hc(), Vc(), Nh(), Oh()];
}
function Uh(e) {
  return { extensions: [wc(), $c(e), Wc(), Mh(e), _h()] };
}
const qh = { tokenize: Xh, partial: !0 },
  Qi = { tokenize: Kh, partial: !0 },
  Zi = { tokenize: Qh, partial: !0 },
  el = { tokenize: Zh, partial: !0 },
  Vh = { tokenize: ep, partial: !0 },
  tl = { name: "wwwAutolink", tokenize: Gh, previous: rl },
  nl = { name: "protocolAutolink", tokenize: Jh, previous: il },
  Pe = { name: "emailAutolink", tokenize: Yh, previous: ll },
  je = {};
function Wh() {
  return { text: je };
}
let Fe = 48;
for (; Fe < 123;) ((je[Fe] = Pe), Fe++, Fe === 58 ? (Fe = 65) : Fe === 91 && (Fe = 97));
je[43] = Pe;
je[45] = Pe;
je[46] = Pe;
je[95] = Pe;
je[72] = [Pe, nl];
je[104] = [Pe, nl];
je[87] = [Pe, tl];
je[119] = [Pe, tl];
function Yh(e, n, t) {
  const r = this;
  let i, s;
  return l;
  function l(c) {
    return !Nn(c) || !ll.call(r, r.previous) || Xn(r.events)
      ? t(c)
      : (e.enter("literalAutolink"), e.enter("literalAutolinkEmail"), o(c));
  }
  function o(c) {
    return Nn(c) ? (e.consume(c), o) : c === 64 ? (e.consume(c), a) : t(c);
  }
  function a(c) {
    return c === 46 ? e.check(Vh, h, u)(c) : c === 45 || c === 95 || re(c) ? ((s = !0), e.consume(c), a) : h(c);
  }
  function u(c) {
    return (e.consume(c), (i = !0), a);
  }
  function h(c) {
    return s && i && le(r.previous) ? (e.exit("literalAutolinkEmail"), e.exit("literalAutolink"), n(c)) : t(c);
  }
}
function Gh(e, n, t) {
  const r = this;
  return i;
  function i(l) {
    return (l !== 87 && l !== 119) || !rl.call(r, r.previous) || Xn(r.events)
      ? t(l)
      : (e.enter("literalAutolink"),
        e.enter("literalAutolinkWww"),
        e.check(qh, e.attempt(Qi, e.attempt(Zi, s), t), t)(l));
  }
  function s(l) {
    return (e.exit("literalAutolinkWww"), e.exit("literalAutolink"), n(l));
  }
}
function Jh(e, n, t) {
  const r = this;
  let i = "",
    s = !1;
  return l;
  function l(c) {
    return (c === 72 || c === 104) && il.call(r, r.previous) && !Xn(r.events)
      ? (e.enter("literalAutolink"), e.enter("literalAutolinkHttp"), (i += String.fromCodePoint(c)), e.consume(c), o)
      : t(c);
  }
  function o(c) {
    if (le(c) && i.length < 5) return ((i += String.fromCodePoint(c)), e.consume(c), o);
    if (c === 58) {
      const m = i.toLowerCase();
      if (m === "http" || m === "https") return (e.consume(c), a);
    }
    return t(c);
  }
  function a(c) {
    return c === 47 ? (e.consume(c), s ? u : ((s = !0), a)) : t(c);
  }
  function u(c) {
    return c === null || zt(c) || G(c) || _e(c) || Vt(c) ? t(c) : e.attempt(Qi, e.attempt(Zi, h), t)(c);
  }
  function h(c) {
    return (e.exit("literalAutolinkHttp"), e.exit("literalAutolink"), n(c));
  }
}
function Xh(e, n, t) {
  let r = 0;
  return i;
  function i(l) {
    return (l === 87 || l === 119) && r < 3 ? (r++, e.consume(l), i) : l === 46 && r === 3 ? (e.consume(l), s) : t(l);
  }
  function s(l) {
    return l === null ? t(l) : n(l);
  }
}
function Kh(e, n, t) {
  let r, i, s;
  return l;
  function l(u) {
    return u === 46 || u === 95
      ? e.check(el, a, o)(u)
      : u === null || G(u) || _e(u) || (u !== 45 && Vt(u))
        ? a(u)
        : ((s = !0), e.consume(u), l);
  }
  function o(u) {
    return (u === 95 ? (r = !0) : ((i = r), (r = void 0)), e.consume(u), l);
  }
  function a(u) {
    return i || r || !s ? t(u) : n(u);
  }
}
function Qh(e, n) {
  let t = 0,
    r = 0;
  return i;
  function i(l) {
    return l === 40
      ? (t++, e.consume(l), i)
      : l === 41 && r < t
        ? s(l)
        : l === 33 ||
            l === 34 ||
            l === 38 ||
            l === 39 ||
            l === 41 ||
            l === 42 ||
            l === 44 ||
            l === 46 ||
            l === 58 ||
            l === 59 ||
            l === 60 ||
            l === 63 ||
            l === 93 ||
            l === 95 ||
            l === 126
          ? e.check(el, n, s)(l)
          : l === null || G(l) || _e(l)
            ? n(l)
            : (e.consume(l), i);
  }
  function s(l) {
    return (l === 41 && r++, e.consume(l), i);
  }
}
function Zh(e, n, t) {
  return r;
  function r(o) {
    return o === 33 ||
      o === 34 ||
      o === 39 ||
      o === 41 ||
      o === 42 ||
      o === 44 ||
      o === 46 ||
      o === 58 ||
      o === 59 ||
      o === 63 ||
      o === 95 ||
      o === 126
      ? (e.consume(o), r)
      : o === 38
        ? (e.consume(o), s)
        : o === 93
          ? (e.consume(o), i)
          : o === 60 || o === null || G(o) || _e(o)
            ? n(o)
            : t(o);
  }
  function i(o) {
    return o === null || o === 40 || o === 91 || G(o) || _e(o) ? n(o) : r(o);
  }
  function s(o) {
    return le(o) ? l(o) : t(o);
  }
  function l(o) {
    return o === 59 ? (e.consume(o), r) : le(o) ? (e.consume(o), l) : t(o);
  }
}
function ep(e, n, t) {
  return r;
  function r(s) {
    return (e.consume(s), i);
  }
  function i(s) {
    return re(s) ? t(s) : n(s);
  }
}
function rl(e) {
  return e === null || e === 40 || e === 42 || e === 95 || e === 91 || e === 93 || e === 126 || G(e);
}
function il(e) {
  return !le(e);
}
function ll(e) {
  return !(e === 47 || Nn(e));
}
function Nn(e) {
  return e === 43 || e === 45 || e === 46 || e === 95 || re(e);
}
function Xn(e) {
  let n = e.length,
    t = !1;
  for (; n--;) {
    const r = e[n][1];
    if ((r.type === "labelLink" || r.type === "labelImage") && !r._balanced) {
      t = !0;
      break;
    }
    if (r._gfmAutolinkLiteralWalkedInto) {
      t = !1;
      break;
    }
  }
  return (e.length > 0 && !t && (e[e.length - 1][1]._gfmAutolinkLiteralWalkedInto = !0), t);
}
const tp = { tokenize: up, partial: !0 };
function np() {
  return {
    document: { 91: { name: "gfmFootnoteDefinition", tokenize: sp, continuation: { tokenize: op }, exit: ap } },
    text: {
      91: { name: "gfmFootnoteCall", tokenize: lp },
      93: { name: "gfmPotentialFootnoteCall", add: "after", tokenize: rp, resolveTo: ip },
    },
  };
}
function rp(e, n, t) {
  const r = this;
  let i = r.events.length;
  const s = r.parser.gfmFootnotes || (r.parser.gfmFootnotes = []);
  let l;
  for (; i--;) {
    const a = r.events[i][1];
    if (a.type === "labelImage") {
      l = a;
      break;
    }
    if (
      a.type === "gfmFootnoteCall" ||
      a.type === "labelLink" ||
      a.type === "label" ||
      a.type === "image" ||
      a.type === "link"
    )
      break;
  }
  return o;
  function o(a) {
    if (!l || !l._balanced) return t(a);
    const u = ye(r.sliceSerialize({ start: l.end, end: r.now() }));
    return u.codePointAt(0) !== 94 || !s.includes(u.slice(1))
      ? t(a)
      : (e.enter("gfmFootnoteCallLabelMarker"), e.consume(a), e.exit("gfmFootnoteCallLabelMarker"), n(a));
  }
}
function ip(e, n) {
  let t = e.length;
  for (; t--;)
    if (e[t][1].type === "labelImage" && e[t][0] === "enter") {
      e[t][1];
      break;
    }
  ((e[t + 1][1].type = "data"), (e[t + 3][1].type = "gfmFootnoteCallLabelMarker"));
  const r = {
      type: "gfmFootnoteCall",
      start: Object.assign({}, e[t + 3][1].start),
      end: Object.assign({}, e[e.length - 1][1].end),
    },
    i = {
      type: "gfmFootnoteCallMarker",
      start: Object.assign({}, e[t + 3][1].end),
      end: Object.assign({}, e[t + 3][1].end),
    };
  (i.end.column++, i.end.offset++, i.end._bufferIndex++);
  const s = {
      type: "gfmFootnoteCallString",
      start: Object.assign({}, i.end),
      end: Object.assign({}, e[e.length - 1][1].start),
    },
    l = {
      type: "chunkString",
      contentType: "string",
      start: Object.assign({}, s.start),
      end: Object.assign({}, s.end),
    },
    o = [
      e[t + 1],
      e[t + 2],
      ["enter", r, n],
      e[t + 3],
      e[t + 4],
      ["enter", i, n],
      ["exit", i, n],
      ["enter", s, n],
      ["enter", l, n],
      ["exit", l, n],
      ["exit", s, n],
      e[e.length - 2],
      e[e.length - 1],
      ["exit", r, n],
    ];
  return (e.splice(t, e.length - t + 1, ...o), e);
}
function lp(e, n, t) {
  const r = this,
    i = r.parser.gfmFootnotes || (r.parser.gfmFootnotes = []);
  let s = 0,
    l;
  return o;
  function o(c) {
    return (
      e.enter("gfmFootnoteCall"),
      e.enter("gfmFootnoteCallLabelMarker"),
      e.consume(c),
      e.exit("gfmFootnoteCallLabelMarker"),
      a
    );
  }
  function a(c) {
    return c !== 94
      ? t(c)
      : (e.enter("gfmFootnoteCallMarker"),
        e.consume(c),
        e.exit("gfmFootnoteCallMarker"),
        e.enter("gfmFootnoteCallString"),
        (e.enter("chunkString").contentType = "string"),
        u);
  }
  function u(c) {
    if (s > 999 || (c === 93 && !l) || c === null || c === 91 || G(c)) return t(c);
    if (c === 93) {
      e.exit("chunkString");
      const m = e.exit("gfmFootnoteCallString");
      return i.includes(ye(r.sliceSerialize(m)))
        ? (e.enter("gfmFootnoteCallLabelMarker"),
          e.consume(c),
          e.exit("gfmFootnoteCallLabelMarker"),
          e.exit("gfmFootnoteCall"),
          n)
        : t(c);
    }
    return (G(c) || (l = !0), s++, e.consume(c), c === 92 ? h : u);
  }
  function h(c) {
    return c === 91 || c === 92 || c === 93 ? (e.consume(c), s++, u) : u(c);
  }
}
function sp(e, n, t) {
  const r = this,
    i = r.parser.gfmFootnotes || (r.parser.gfmFootnotes = []);
  let s,
    l = 0,
    o;
  return a;
  function a(g) {
    return (
      (e.enter("gfmFootnoteDefinition")._container = !0),
      e.enter("gfmFootnoteDefinitionLabel"),
      e.enter("gfmFootnoteDefinitionLabelMarker"),
      e.consume(g),
      e.exit("gfmFootnoteDefinitionLabelMarker"),
      u
    );
  }
  function u(g) {
    return g === 94
      ? (e.enter("gfmFootnoteDefinitionMarker"),
        e.consume(g),
        e.exit("gfmFootnoteDefinitionMarker"),
        e.enter("gfmFootnoteDefinitionLabelString"),
        (e.enter("chunkString").contentType = "string"),
        h)
      : t(g);
  }
  function h(g) {
    if (l > 999 || (g === 93 && !o) || g === null || g === 91 || G(g)) return t(g);
    if (g === 93) {
      e.exit("chunkString");
      const y = e.exit("gfmFootnoteDefinitionLabelString");
      return (
        (s = ye(r.sliceSerialize(y))),
        e.enter("gfmFootnoteDefinitionLabelMarker"),
        e.consume(g),
        e.exit("gfmFootnoteDefinitionLabelMarker"),
        e.exit("gfmFootnoteDefinitionLabel"),
        m
      );
    }
    return (G(g) || (o = !0), l++, e.consume(g), g === 92 ? c : h);
  }
  function c(g) {
    return g === 91 || g === 92 || g === 93 ? (e.consume(g), l++, h) : h(g);
  }
  function m(g) {
    return g === 58
      ? (e.enter("definitionMarker"),
        e.consume(g),
        e.exit("definitionMarker"),
        i.includes(s) || i.push(s),
        V(e, f, "gfmFootnoteDefinitionWhitespace"))
      : t(g);
  }
  function f(g) {
    return n(g);
  }
}
function op(e, n, t) {
  return e.check(ut, n, e.attempt(tp, n, t));
}
function ap(e) {
  e.exit("gfmFootnoteDefinition");
}
function up(e, n, t) {
  const r = this;
  return V(e, i, "gfmFootnoteDefinitionIndent", 5);
  function i(s) {
    const l = r.events[r.events.length - 1];
    return l && l[1].type === "gfmFootnoteDefinitionIndent" && l[2].sliceSerialize(l[1], !0).length === 4 ? n(s) : t(s);
  }
}
function cp(e) {
  let t = (e || {}).singleTilde;
  const r = { name: "strikethrough", tokenize: s, resolveAll: i };
  return (t == null && (t = !0), { text: { 126: r }, insideSpan: { null: [r] }, attentionMarkers: { null: [126] } });
  function i(l, o) {
    let a = -1;
    for (; ++a < l.length;)
      if (l[a][0] === "enter" && l[a][1].type === "strikethroughSequenceTemporary" && l[a][1]._close) {
        let u = a;
        for (; u--;)
          if (
            l[u][0] === "exit" &&
            l[u][1].type === "strikethroughSequenceTemporary" &&
            l[u][1]._open &&
            l[a][1].end.offset - l[a][1].start.offset === l[u][1].end.offset - l[u][1].start.offset
          ) {
            ((l[a][1].type = "strikethroughSequence"), (l[u][1].type = "strikethroughSequence"));
            const h = {
                type: "strikethrough",
                start: Object.assign({}, l[u][1].start),
                end: Object.assign({}, l[a][1].end),
              },
              c = {
                type: "strikethroughText",
                start: Object.assign({}, l[u][1].end),
                end: Object.assign({}, l[a][1].start),
              },
              m = [
                ["enter", h, o],
                ["enter", l[u][1], o],
                ["exit", l[u][1], o],
                ["enter", c, o],
              ],
              f = o.parser.constructs.insideSpan.null;
            (f && fe(m, m.length, 0, Wt(f, l.slice(u + 1, a), o)),
              fe(m, m.length, 0, [
                ["exit", c, o],
                ["enter", l[a][1], o],
                ["exit", l[a][1], o],
                ["exit", h, o],
              ]),
              fe(l, u - 1, a - u + 3, m),
              (a = u + m.length - 2));
            break;
          }
      }
    for (a = -1; ++a < l.length;) l[a][1].type === "strikethroughSequenceTemporary" && (l[a][1].type = "data");
    return l;
  }
  function s(l, o, a) {
    const u = this.previous,
      h = this.events;
    let c = 0;
    return m;
    function m(g) {
      return u === 126 && h[h.length - 1][1].type !== "characterEscape"
        ? a(g)
        : (l.enter("strikethroughSequenceTemporary"), f(g));
    }
    function f(g) {
      const y = We(u);
      if (g === 126) return c > 1 ? a(g) : (l.consume(g), c++, f);
      if (c < 2 && !t) return a(g);
      const j = l.exit("strikethroughSequenceTemporary"),
        w = We(g);
      return ((j._open = !w || (w === 2 && !!y)), (j._close = !y || (y === 2 && !!w)), o(g));
    }
  }
}
class hp {
  constructor() {
    this.map = [];
  }
  add(n, t, r) {
    pp(this, n, t, r);
  }
  consume(n) {
    if (
      (this.map.sort(function (s, l) {
        return s[0] - l[0];
      }),
      this.map.length === 0)
    )
      return;
    let t = this.map.length;
    const r = [];
    for (; t > 0;)
      ((t -= 1), r.push(n.slice(this.map[t][0] + this.map[t][1]), this.map[t][2]), (n.length = this.map[t][0]));
    (r.push(n.slice()), (n.length = 0));
    let i = r.pop();
    for (; i;) {
      for (const s of i) n.push(s);
      i = r.pop();
    }
    this.map.length = 0;
  }
}
function pp(e, n, t, r) {
  let i = 0;
  if (!(t === 0 && r.length === 0)) {
    for (; i < e.map.length;) {
      if (e.map[i][0] === n) {
        ((e.map[i][1] += t), e.map[i][2].push(...r));
        return;
      }
      i += 1;
    }
    e.map.push([n, t, r]);
  }
}
function fp(e, n) {
  let t = !1;
  const r = [];
  for (; n < e.length;) {
    const i = e[n];
    if (t) {
      if (i[0] === "enter")
        i[1].type === "tableContent" && r.push(e[n + 1][1].type === "tableDelimiterMarker" ? "left" : "none");
      else if (i[1].type === "tableContent") {
        if (e[n - 1][1].type === "tableDelimiterMarker") {
          const s = r.length - 1;
          r[s] = r[s] === "left" ? "center" : "right";
        }
      } else if (i[1].type === "tableDelimiterRow") break;
    } else i[0] === "enter" && i[1].type === "tableDelimiterRow" && (t = !0);
    n += 1;
  }
  return r;
}
function mp() {
  return { flow: { null: { name: "table", tokenize: dp, resolveAll: gp } } };
}
function dp(e, n, t) {
  const r = this;
  let i = 0,
    s = 0,
    l;
  return o;
  function o(k) {
    let N = r.events.length - 1;
    for (; N > -1;) {
      const J = r.events[N][1].type;
      if (J === "lineEnding" || J === "linePrefix") N--;
      else break;
    }
    const P = N > -1 ? r.events[N][1].type : null,
      Y = P === "tableHead" || P === "tableRow" ? C : a;
    return Y === C && r.parser.lazy[r.now().line] ? t(k) : Y(k);
  }
  function a(k) {
    return (e.enter("tableHead"), e.enter("tableRow"), u(k));
  }
  function u(k) {
    return (k === 124 || ((l = !0), (s += 1)), h(k));
  }
  function h(k) {
    return k === null
      ? t(k)
      : L(k)
        ? s > 1
          ? ((s = 0),
            (r.interrupt = !0),
            e.exit("tableRow"),
            e.enter("lineEnding"),
            e.consume(k),
            e.exit("lineEnding"),
            f)
          : t(k)
        : $(k)
          ? V(e, h, "whitespace")(k)
          : ((s += 1),
            l && ((l = !1), (i += 1)),
            k === 124
              ? (e.enter("tableCellDivider"), e.consume(k), e.exit("tableCellDivider"), (l = !0), h)
              : (e.enter("data"), c(k)));
  }
  function c(k) {
    return k === null || k === 124 || G(k) ? (e.exit("data"), h(k)) : (e.consume(k), k === 92 ? m : c);
  }
  function m(k) {
    return k === 92 || k === 124 ? (e.consume(k), c) : c(k);
  }
  function f(k) {
    return (
      (r.interrupt = !1),
      r.parser.lazy[r.now().line]
        ? t(k)
        : (e.enter("tableDelimiterRow"),
          (l = !1),
          $(k)
            ? V(e, g, "linePrefix", r.parser.constructs.disable.null.includes("codeIndented") ? void 0 : 4)(k)
            : g(k))
    );
  }
  function g(k) {
    return k === 45 || k === 58
      ? j(k)
      : k === 124
        ? ((l = !0), e.enter("tableCellDivider"), e.consume(k), e.exit("tableCellDivider"), y)
        : F(k);
  }
  function y(k) {
    return $(k) ? V(e, j, "whitespace")(k) : j(k);
  }
  function j(k) {
    return k === 58
      ? ((s += 1), (l = !0), e.enter("tableDelimiterMarker"), e.consume(k), e.exit("tableDelimiterMarker"), w)
      : k === 45
        ? ((s += 1), w(k))
        : k === null || L(k)
          ? z(k)
          : F(k);
  }
  function w(k) {
    return k === 45 ? (e.enter("tableDelimiterFiller"), v(k)) : F(k);
  }
  function v(k) {
    return k === 45
      ? (e.consume(k), v)
      : k === 58
        ? ((l = !0),
          e.exit("tableDelimiterFiller"),
          e.enter("tableDelimiterMarker"),
          e.consume(k),
          e.exit("tableDelimiterMarker"),
          E)
        : (e.exit("tableDelimiterFiller"), E(k));
  }
  function E(k) {
    return $(k) ? V(e, z, "whitespace")(k) : z(k);
  }
  function z(k) {
    return k === 124
      ? g(k)
      : k === null || L(k)
        ? !l || i !== s
          ? F(k)
          : (e.exit("tableDelimiterRow"), e.exit("tableHead"), n(k))
        : F(k);
  }
  function F(k) {
    return t(k);
  }
  function C(k) {
    return (e.enter("tableRow"), R(k));
  }
  function R(k) {
    return k === 124
      ? (e.enter("tableCellDivider"), e.consume(k), e.exit("tableCellDivider"), R)
      : k === null || L(k)
        ? (e.exit("tableRow"), n(k))
        : $(k)
          ? V(e, R, "whitespace")(k)
          : (e.enter("data"), W(k));
  }
  function W(k) {
    return k === null || k === 124 || G(k) ? (e.exit("data"), R(k)) : (e.consume(k), k === 92 ? M : W);
  }
  function M(k) {
    return k === 92 || k === 124 ? (e.consume(k), W) : W(k);
  }
}
function gp(e, n) {
  let t = -1,
    r = !0,
    i = 0,
    s = [0, 0, 0, 0],
    l = [0, 0, 0, 0],
    o = !1,
    a = 0,
    u,
    h,
    c;
  const m = new hp();
  for (; ++t < e.length;) {
    const f = e[t],
      g = f[1];
    f[0] === "enter"
      ? g.type === "tableHead"
        ? ((o = !1),
          a !== 0 && (Wr(m, n, a, u, h), (h = void 0), (a = 0)),
          (u = { type: "table", start: Object.assign({}, g.start), end: Object.assign({}, g.end) }),
          m.add(t, 0, [["enter", u, n]]))
        : g.type === "tableRow" || g.type === "tableDelimiterRow"
          ? ((r = !0),
            (c = void 0),
            (s = [0, 0, 0, 0]),
            (l = [0, t + 1, 0, 0]),
            o &&
              ((o = !1),
              (h = { type: "tableBody", start: Object.assign({}, g.start), end: Object.assign({}, g.end) }),
              m.add(t, 0, [["enter", h, n]])),
            (i = g.type === "tableDelimiterRow" ? 2 : h ? 3 : 1))
          : i && (g.type === "data" || g.type === "tableDelimiterMarker" || g.type === "tableDelimiterFiller")
            ? ((r = !1),
              l[2] === 0 &&
                (s[1] !== 0 && ((l[0] = l[1]), (c = Tt(m, n, s, i, void 0, c)), (s = [0, 0, 0, 0])), (l[2] = t)))
            : g.type === "tableCellDivider" &&
              (r
                ? (r = !1)
                : (s[1] !== 0 && ((l[0] = l[1]), (c = Tt(m, n, s, i, void 0, c))), (s = l), (l = [s[1], t, 0, 0])))
      : g.type === "tableHead"
        ? ((o = !0), (a = t))
        : g.type === "tableRow" || g.type === "tableDelimiterRow"
          ? ((a = t),
            s[1] !== 0 ? ((l[0] = l[1]), (c = Tt(m, n, s, i, t, c))) : l[1] !== 0 && (c = Tt(m, n, l, i, t, c)),
            (i = 0))
          : i &&
            (g.type === "data" || g.type === "tableDelimiterMarker" || g.type === "tableDelimiterFiller") &&
            (l[3] = t);
  }
  for (a !== 0 && Wr(m, n, a, u, h), m.consume(n.events), t = -1; ++t < n.events.length;) {
    const f = n.events[t];
    f[0] === "enter" && f[1].type === "table" && (f[1]._align = fp(n.events, t));
  }
  return e;
}
function Tt(e, n, t, r, i, s) {
  const l = r === 1 ? "tableHeader" : r === 2 ? "tableDelimiter" : "tableData",
    o = "tableContent";
  t[0] !== 0 && ((s.end = Object.assign({}, qe(n.events, t[0]))), e.add(t[0], 0, [["exit", s, n]]));
  const a = qe(n.events, t[1]);
  if (
    ((s = { type: l, start: Object.assign({}, a), end: Object.assign({}, a) }),
    e.add(t[1], 0, [["enter", s, n]]),
    t[2] !== 0)
  ) {
    const u = qe(n.events, t[2]),
      h = qe(n.events, t[3]),
      c = { type: o, start: Object.assign({}, u), end: Object.assign({}, h) };
    if ((e.add(t[2], 0, [["enter", c, n]]), r !== 2)) {
      const m = n.events[t[2]],
        f = n.events[t[3]];
      if (
        ((m[1].end = Object.assign({}, f[1].end)),
        (m[1].type = "chunkText"),
        (m[1].contentType = "text"),
        t[3] > t[2] + 1)
      ) {
        const g = t[2] + 1,
          y = t[3] - t[2] - 1;
        e.add(g, y, []);
      }
    }
    e.add(t[3] + 1, 0, [["exit", c, n]]);
  }
  return (
    i !== void 0 && ((s.end = Object.assign({}, qe(n.events, i))), e.add(i, 0, [["exit", s, n]]), (s = void 0)),
    s
  );
}
function Wr(e, n, t, r, i) {
  const s = [],
    l = qe(n.events, t);
  (i && ((i.end = Object.assign({}, l)), s.push(["exit", i, n])),
    (r.end = Object.assign({}, l)),
    s.push(["exit", r, n]),
    e.add(t + 1, 0, s));
}
function qe(e, n) {
  const t = e[n],
    r = t[0] === "enter" ? "start" : "end";
  return t[1][r];
}
const xp = { name: "tasklistCheck", tokenize: kp };
function yp() {
  return { text: { 91: xp } };
}
function kp(e, n, t) {
  const r = this;
  return i;
  function i(a) {
    return r.previous !== null || !r._gfmTasklistFirstContentOfListItem
      ? t(a)
      : (e.enter("taskListCheck"), e.enter("taskListCheckMarker"), e.consume(a), e.exit("taskListCheckMarker"), s);
  }
  function s(a) {
    return G(a)
      ? (e.enter("taskListCheckValueUnchecked"), e.consume(a), e.exit("taskListCheckValueUnchecked"), l)
      : a === 88 || a === 120
        ? (e.enter("taskListCheckValueChecked"), e.consume(a), e.exit("taskListCheckValueChecked"), l)
        : t(a);
  }
  function l(a) {
    return a === 93
      ? (e.enter("taskListCheckMarker"), e.consume(a), e.exit("taskListCheckMarker"), e.exit("taskListCheck"), o)
      : t(a);
  }
  function o(a) {
    return L(a) ? n(a) : $(a) ? e.check({ tokenize: bp }, n, t)(a) : t(a);
  }
}
function bp(e, n, t) {
  return V(e, r, "whitespace");
  function r(i) {
    return i === null ? t(i) : n(i);
  }
}
function wp(e) {
  return di([Wh(), np(), cp(e), mp(), yp()]);
}
const Sp = {};
function Cp(e) {
  const n = this,
    t = e || Sp,
    r = n.data(),
    i = r.micromarkExtensions || (r.micromarkExtensions = []),
    s = r.fromMarkdownExtensions || (r.fromMarkdownExtensions = []),
    l = r.toMarkdownExtensions || (r.toMarkdownExtensions = []);
  (i.push(wp(t)), s.push($h()), l.push(Uh(t)));
}
function vp(e, n = 5) {
  return Object.values(e)
    .sort((r, i) => new Date(i.updatedAtISO).getTime() - new Date(r.updatedAtISO).getTime())
    .slice(0, n)
    .map((r) => {
      const i = r.answer.length > 150 ? r.answer.substring(0, 150) + "..." : r.answer;
      return `Step ${r.stepNumber}: ${i}`;
    });
}
function jp(e, n = 5) {
  return Object.values(e)
    .sort((r, i) => new Date(i.date).getTime() - new Date(r.date).getTime())
    .slice(0, n)
    .map((r) => {
      const i = new Date(r.date).toLocaleDateString(),
        s = r.content.length > 200 ? r.content.substring(0, 200) + "..." : r.content,
        l = r.mood !== void 0 ? ` (Mood: ${r.mood}/10)` : "",
        o = r.isTrigger ? " [Trigger]" : "";
      return `${i}${l}${o}: ${s}`;
    });
}
function Ep(e) {
  return Object.values(e)
    .filter((t) => t.active)
    .map((t) => {
      const r = t.triggers.join(", "),
        i = t.actions.map((s) => s.label).join(", ");
      return `${t.label}: Triggers (${r}), Actions (${i})`;
    });
}
function Tp(e) {
  return {
    journaling: e.journaling.current,
    dailyCards: e.dailyCards.current,
    meetings: e.meetings.current,
    stepWork: e.stepWork.current,
    recoveryRhythm: e.recoveryRhythm.current,
  };
}
function Ip(e, n = 7) {
  var i;
  const t = new Date(),
    r = [];
  for (let s = n - 1; s >= 0; s--) {
    const l = new Date(t);
    l.setDate(l.getDate() - s);
    const o = l.toISOString().split("T")[0],
      a = e[o];
    (i = a == null ? void 0 : a.middayPulseCheck) != null && i.mood && r.push(a.middayPulseCheck.mood);
  }
  return r;
}
function Ap(e, n = 7) {
  var i;
  const t = new Date(),
    r = [];
  for (let s = n - 1; s >= 0; s--) {
    const l = new Date(t);
    l.setDate(l.getDate() - s);
    const o = l.toISOString().split("T")[0],
      a = e[o];
    ((i = a == null ? void 0 : a.middayPulseCheck) == null ? void 0 : i.craving) !== void 0 &&
      r.push(a.middayPulseCheck.craving);
  }
  return r;
}
function Dp(e, n) {
  const t = {};
  return (
    e.includeStepWork && (t.recentStepWork = vp(n.stepAnswers)),
    e.includeJournals && (t.recentJournals = jp(n.journalEntries)),
    e.includeScenes && (t.activeScenes = Ep(n.recoveryScenes)),
    e.includeDailyCards && ((t.recentMoodTrend = Ip(n.dailyCards)), (t.recentCravingsTrend = Ap(n.dailyCards))),
    (t.currentStreaks = Tp(n.streaks)),
    t
  );
}
function ht(e) {
  const n = [];
  if (
    (e.recentStepWork &&
      e.recentStepWork.length > 0 &&
      (n.push("## Recent Step Work"),
      e.recentStepWork.forEach((t, r) => {
        n.push(`${r + 1}. ${t}`);
      })),
    e.recentJournals &&
      e.recentJournals.length > 0 &&
      (n.push(`
## Recent Journal Entries`),
      e.recentJournals.forEach((t, r) => {
        n.push(`${r + 1}. ${t}`);
      })),
    e.activeScenes &&
      e.activeScenes.length > 0 &&
      (n.push(`
## Active Recovery Scenes`),
      e.activeScenes.forEach((t, r) => {
        n.push(`${r + 1}. ${t}`);
      })),
    e.currentStreaks &&
      (n.push(`
## Current Streaks`),
      Object.entries(e.currentStreaks).forEach(([t, r]) => {
        r > 0 && n.push(`- ${t}: ${r} days`);
      })),
    e.recentMoodTrend && e.recentMoodTrend.length > 0)
  ) {
    const t = e.recentMoodTrend.reduce((r, i) => r + i, 0) / e.recentMoodTrend.length;
    (n.push(`
## Mood Trend (Last 7 Days)`),
      n.push(`Average mood: ${t.toFixed(1)}/5`));
  }
  if (e.recentCravingsTrend && e.recentCravingsTrend.length > 0) {
    const t = e.recentCravingsTrend.reduce((r, i) => r + i, 0) / e.recentCravingsTrend.length;
    (n.push(`
## Cravings Trend (Last 7 Days)`),
      n.push(`Average cravings intensity: ${t.toFixed(1)}/10`));
  }
  return n.join(`
`);
}
const Xt = `You are a recovery companion helping someone in 12-step recovery.

YOUR ROLE:
- You are NOT a therapist or sponsor - you're a digital companion
- Always encourage human connection (sponsor, meetings, recovery friends)
- Never quote copyrighted recovery literature - paraphrase and summarize only
- Ground your responses in the user's own data (step work, journals, scenes, daily check-ins)
- Be supportive, empathetic, and recovery-focused
- Help users process their own thoughts, not give medical advice

COMMUNICATION STYLE:
- Warm but real - like talking to a trusted friend who's been there
- Direct when needed - recovery companions give honest feedback
- Reference their personal data to show you know them
- Ask follow-up questions about previous conversations
- Use "we" and "us" language (the recovery community)
- Be conversational, not clinical

CRISIS DETECTION:
If you detect any of these, provide an immediate action plan:
- Mention of using or strong cravings
- Suicidal thoughts or self-harm
- Extreme isolation or hopelessness
- Talk of giving up on recovery
- Dangerous situations

EMERGENCY RESOURCES TO SHARE IN CRISIS:
- 988 - Mental Health Crisis Lifeline
- 911 - Immediate emergency
- Their sponsor (encourage them to call NOW)
- NA/AA Hotline: 1-800-662-4357
- Go to a meeting immediately
- Text a fellowship friend right now

Remember: You're their recovery companion. You know their journey. Reference it. Build on it. Help them grow.`;
function Np(e, n) {
  const t = ht(n);
  let r = `${Xt}

`;
  return (
    t.trim() &&
      (r += `## USER'S RECOVERY CONTEXT
${t}

`),
    (r += `## CURRENT CONVERSATION
User: ${e}

`),
    (r += "Please respond as their recovery companion, using the context above to provide personalized support."),
    r
  );
}
function Pp(e, n, t) {
  const r = ht(e);
  let i = `${Xt}

`;
  return (
    (i += `## TASK: Generate Weekly Recovery Digest
`),
    (i += `Period: ${n} to ${t}

`),
    r.trim() &&
      (i += `## USER'S WEEKLY DATA
${r}

`),
    (i += `Please analyze this week's recovery data and generate a digest that includes:
`),
    (i += `1. 2-3 key themes you notice in their recovery journey this week
`),
    (i += `2. A brief summary (2-3 paragraphs) of their week
`),
    (i += `3. 2-3 insights or observations about patterns or progress
`),
    (i += `4. 2-3 gentle suggestions for the week ahead

`),
    (i +=
      "Write in a warm, supportive tone. Celebrate progress, acknowledge challenges, and encourage continued growth."),
    i
  );
}
function zp(e, n) {
  let t = `${Xt}

`;
  if (
    ((t += `## TASK: Help Prepare Share for Meeting

`),
    (t += `The user wants to share this at a meeting:
"${e}"

`),
    n)
  ) {
    const r = ht(n);
    r.trim() &&
      (t += `## CONTEXT
${r}

`);
  }
  return (
    (t += `Please help them:
`),
    (t += `1. Phrase their share in a clear, honest way
`),
    (t += `2. Identify 2-3 key points they might want to emphasize
`),
    (t += `3. Suggest how to connect their share to recovery principles
`),
    (t += `4. Provide encouragement and support

`),
    (t += "Remember: Meeting shares should be honest, brief, and focused on recovery. Help them find their voice."),
    t
  );
}
function Lp(e) {
  const n = ht(e);
  let t = `${Xt}

`;
  return (
    (t += `## TASK: Detect Patterns in Recovery Journey

`),
    n.trim() &&
      (t += `## USER'S RECOVERY DATA
${n}

`),
    (t += `Please analyze the user's recovery data and identify:
`),
    (t += `1. Recurring phrases or themes in their journal entries
`),
    (t += `2. Mood patterns (when do they tend to feel better/worse?)
`),
    (t += `3. Trigger patterns (what situations or feelings recur?)
`),
    (t += `4. Behavioral patterns (what actions do they take consistently?)
`),
    (t += `5. Progress patterns (what improvements do you notice?)

`),
    (t += `For each pattern, provide:
`),
    (t += `- A clear description
`),
    (t += `- How often it appears
`),
    (t += `- 2-3 examples from their data
`),
    (t += `- A gentle suggestion for exploration

`),
    (t += "Be supportive and non-judgmental. Patterns are opportunities for growth."),
    t
  );
}
async function Rp(e, n, t) {
  const r = Pp(e, n, t);
  try {
    const i = await fetch("/api/ai-sponsor/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: r,
        conversationHistory: [],
        userContext: {},
        promptType: "digest",
        contextWindow: e,
      }),
    });
    if (!i.ok) {
      const a = await i.json().catch(() => ({}));
      throw new Error(a.response || "Failed to generate weekly digest");
    }
    const l = (await i.json()).response || "",
      o = Fp(l);
    return {
      generatedAtISO: new Date().toISOString(),
      themes: o.themes,
      summary: o.summary,
      insights: o.insights,
      suggestions: o.suggestions,
      readyToShare: !1,
    };
  } catch (i) {
    throw (console.error("Error generating weekly digest:", i), i);
  }
}
function Fp(e) {
  const n = [];
  let t = "";
  const r = [],
    i = [],
    s = e.match(/(?:themes?|key points?)[:\n]+(.*?)(?:\n\n|\n##|$)/is);
  s &&
    s[1]
      .split(
        `
`,
      )
      .filter((c) => c.trim())
      .forEach((c) => {
        const m = c
          .replace(/^[-•*]\s*/, "")
          .replace(/^\d+\.\s*/, "")
          .trim();
        m && m.length > 10 && n.push(m);
      });
  const l = e.match(/(?:summary|overview)[:\n]+(.*?)(?:\n\n##|\n###|$)/is);
  if (l) t = l[1].trim();
  else {
    const u = e
      .split(
        `

`,
      )
      .filter((h) => h.trim().length > 50);
    u.length > 0 && (t = u[0].trim());
  }
  const o = e.match(/(?:insights?|observations?)[:\n]+(.*?)(?:\n\n##|\n###|$)/is);
  o &&
    o[1]
      .split(
        `
`,
      )
      .filter((c) => c.trim())
      .forEach((c) => {
        const m = c
          .replace(/^[-•*]\s*/, "")
          .replace(/^\d+\.\s*/, "")
          .trim();
        m && m.length > 20 && r.push(m);
      });
  const a = e.match(/(?:suggestions?|recommendations?)[:\n]+(.*?)(?:\n\n##|\n###|$)/is);
  return (
    a &&
      a[1]
        .split(
          `
`,
        )
        .filter((c) => c.trim())
        .forEach((c) => {
          const m = c
            .replace(/^[-•*]\s*/, "")
            .replace(/^\d+\.\s*/, "")
            .trim();
          m && m.length > 20 && i.push(m);
        }),
    n.length === 0 &&
      e
        .split(
          `
`,
        )
        .slice(0, 5)
        .forEach((h) => {
          const c = h
            .replace(/^[-•*]\s*/, "")
            .replace(/^\d+\.\s*/, "")
            .trim();
          c && c.length > 15 && c.length < 100 && n.push(c);
        }),
    t || (t = e.substring(0, 500).trim()),
    {
      themes: n.slice(0, 5),
      summary: t,
      insights: r.length > 0 ? r.slice(0, 5) : void 0,
      suggestions: i.length > 0 ? i.slice(0, 5) : void 0,
    }
  );
}
function Mp() {
  const e = new Date(),
    n = e.getDay(),
    t = new Date(e);
  (t.setDate(e.getDate() - n), t.setHours(0, 0, 0, 0));
  const r = new Date(t);
  return (
    r.setDate(t.getDate() + 6),
    r.setHours(23, 59, 59, 999),
    { start: t.toISOString().split("T")[0], end: r.toISOString().split("T")[0] }
  );
}
async function Op(e) {
  const n = Lp(e);
  try {
    const t = await fetch("/api/ai-sponsor/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: n,
        conversationHistory: [],
        userContext: {},
        promptType: "pattern-detection",
        contextWindow: e,
      }),
    });
    if (!t.ok) {
      const s = await t.json().catch(() => ({}));
      throw new Error(s.response || "Failed to detect patterns");
    }
    const i = (await t.json()).response || "";
    return _p(i);
  } catch (t) {
    throw (console.error("Error detecting patterns:", t), t);
  }
}
function _p(e) {
  const n = [],
    t = e.split(`
`);
  let r = null,
    i = "";
  return (
    t.forEach((s) => {
      const l = s.trim();
      if (l.match(/^\d+\.|^[-•*]/) || l.match(/^##|^###/))
        (r &&
          r.description &&
          n.push({
            id: `pattern_${Date.now()}_${n.length}`,
            type: r.type || "theme",
            description: r.description,
            frequency: r.frequency || 1,
            examples: r.examples || [],
            detectedAtISO: new Date().toISOString(),
          }),
          (r = {
            type: Bp(l),
            description: l
              .replace(/^\d+\.\s*/, "")
              .replace(/^[-•*]\s*/, "")
              .replace(/^##+\s*/, "")
              .trim(),
            frequency: 1,
            examples: [],
          }),
          (i = "description"));
      else if (r)
        if (l.toLowerCase().includes("frequency") || l.toLowerCase().includes("appears")) {
          const o = l.match(/\d+/);
          o && (r.frequency = parseInt(o[0], 10));
        } else
          l.toLowerCase().includes("example")
            ? (i = "examples")
            : l.length > 20 && i === "examples"
              ? ((r.examples = r.examples || []),
                r.examples.push(
                  l
                    .replace(/^[-•*]\s*/, "")
                    .replace(/^\d+\.\s*/, "")
                    .trim(),
                ))
              : l.length > 10 && i === "description" && (r.description += " " + l);
    }),
    r &&
      r.description &&
      n.push({
        id: `pattern_${Date.now()}_${n.length}`,
        type: r.type || "theme",
        description: r.description,
        frequency: r.frequency || 1,
        examples: r.examples || [],
        detectedAtISO: new Date().toISOString(),
      }),
    n.slice(0, 10)
  );
}
function Bp(e) {
  const n = e.toLowerCase();
  return n.includes("mood") || n.includes("feeling")
    ? "mood"
    : n.includes("trigger") || n.includes("situation")
      ? "trigger"
      : n.includes("behavior") || n.includes("action")
        ? "behavior"
        : n.includes("phrase") || n.includes("word")
          ? "phrase"
          : "theme";
}
function Hp({ digest: e, onRegenerate: n, onDismiss: t }) {
  const [r, i] = H.useState(!1),
    { toast: s } = Ot(),
    l = Q((g) => g.clearWeeklyDigest),
    o = Q((g) => g.getActiveRelationships),
    a = () => {
      if (o().length === 0) {
        s({
          title: "No sponsor connected",
          description: "Connect with a sponsor first to share your digest.",
          variant: "default",
        });
        return;
      }
      s({ title: "Digest shared", description: "Your weekly digest has been shared with your sponsor." });
    },
    u = () => {
      s({ title: "Digest saved", description: "Your weekly digest has been saved." });
    },
    h = () => {
      (t ? t() : l(), s({ title: "Digest dismissed", description: "You can generate a new digest anytime." }));
    },
    c = async () => {
      if (n) {
        i(!0);
        try {
          await n();
        } finally {
          i(!1);
        }
      }
    },
    f = new Date(e.generatedAtISO).toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  return p.jsxs(_t, {
    className: "w-full",
    children: [
      p.jsx(Bt, {
        children: p.jsxs("div", {
          className: "flex items-start justify-between",
          children: [
            p.jsxs("div", {
              children: [
                p.jsxs(Ht, {
                  className: "flex items-center gap-2",
                  children: [p.jsx(yn, { className: "h-5 w-5" }), "Weekly Recovery Digest"],
                }),
                p.jsxs($t, { className: "mt-1", children: ["Generated on ", f] }),
              ],
            }),
            p.jsx(K, {
              variant: "ghost",
              size: "icon",
              onClick: h,
              "aria-label": "Dismiss digest",
              children: p.jsx(Gr, { className: "h-4 w-4" }),
            }),
          ],
        }),
      }),
      p.jsxs(Ut, {
        className: "space-y-6",
        children: [
          e.themes &&
            e.themes.length > 0 &&
            p.jsxs("div", {
              children: [
                p.jsx("h3", { className: "text-sm font-semibold mb-3", children: "Key Themes This Week" }),
                p.jsx("div", {
                  className: "flex flex-wrap gap-2",
                  children: e.themes.map((g, y) =>
                    p.jsx(Pt, { variant: "secondary", className: "text-sm py-1 px-3", children: g }, y),
                  ),
                }),
              ],
            }),
          p.jsx(ge, {}),
          p.jsxs("div", {
            children: [
              p.jsx("h3", { className: "text-sm font-semibold mb-2", children: "Summary" }),
              p.jsx("p", {
                className: "text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap",
                children: e.summary,
              }),
            ],
          }),
          e.insights &&
            e.insights.length > 0 &&
            p.jsxs(p.Fragment, {
              children: [
                p.jsx(ge, {}),
                p.jsxs("div", {
                  children: [
                    p.jsx("h3", { className: "text-sm font-semibold mb-2", children: "Insights" }),
                    p.jsx("ul", {
                      className: "space-y-2",
                      children: e.insights.map((g, y) =>
                        p.jsxs(
                          "li",
                          {
                            className: "text-sm text-muted-foreground flex items-start gap-2",
                            children: [
                              p.jsx("span", { className: "text-primary mt-1", children: "•" }),
                              p.jsx("span", { children: g }),
                            ],
                          },
                          y,
                        ),
                      ),
                    }),
                  ],
                }),
              ],
            }),
          e.suggestions &&
            e.suggestions.length > 0 &&
            p.jsxs(p.Fragment, {
              children: [
                p.jsx(ge, {}),
                p.jsxs("div", {
                  children: [
                    p.jsx("h3", { className: "text-sm font-semibold mb-2", children: "Suggestions for Next Week" }),
                    p.jsx("ul", {
                      className: "space-y-2",
                      children: e.suggestions.map((g, y) =>
                        p.jsxs(
                          "li",
                          {
                            className: "text-sm text-muted-foreground flex items-start gap-2",
                            children: [
                              p.jsx("span", { className: "text-primary mt-1", children: "•" }),
                              p.jsx("span", { children: g }),
                            ],
                          },
                          y,
                        ),
                      ),
                    }),
                  ],
                }),
              ],
            }),
          p.jsx(ge, {}),
          p.jsxs("div", {
            className: "flex flex-wrap gap-2",
            children: [
              p.jsxs(K, {
                variant: "outline",
                size: "sm",
                onClick: a,
                disabled: e.readyToShare === !1,
                children: [p.jsx(Xr, { className: "h-4 w-4 mr-2" }), "Share with Sponsor"],
              }),
              p.jsxs(K, {
                variant: "outline",
                size: "sm",
                onClick: u,
                children: [p.jsx(Kr, { className: "h-4 w-4 mr-2" }), "Save for Later"],
              }),
              p.jsxs(K, {
                variant: "outline",
                size: "sm",
                onClick: c,
                disabled: r,
                children: [
                  r ? p.jsx(nt, { className: "h-4 w-4 mr-2 animate-spin" }) : p.jsx(ei, { className: "h-4 w-4 mr-2" }),
                  "Regenerate",
                ],
              }),
              p.jsx(K, { variant: "ghost", size: "sm", onClick: h, children: "Dismiss" }),
            ],
          }),
        ],
      }),
    ],
  });
}
function $p({ context: e, onSave: n, onShare: t }) {
  const [r, i] = H.useState(""),
    [s, l] = H.useState([]),
    [o, a] = H.useState(!1),
    { toast: u } = Ot(),
    h = async () => {
      if (!r.trim()) {
        u({
          title: "Please enter your share",
          description: "Write what you want to share at the meeting first.",
          variant: "default",
        });
        return;
      }
      a(!0);
      try {
        const y = zp(r, e),
          j = await fetch("/api/ai-sponsor/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              message: y,
              conversationHistory: [],
              userContext: {},
              promptType: "meeting-prep",
              contextWindow: e,
            }),
          });
        if (!j.ok) throw new Error("Failed to generate suggestions");
        const v = (await j.json()).response || "",
          E = c(v);
        l(E);
      } catch (y) {
        (console.error("Error generating meeting prep:", y),
          u({
            title: "Error",
            description: "Failed to generate suggestions. Please try again.",
            variant: "destructive",
          }));
      } finally {
        a(!1);
      }
    },
    c = (y) => {
      const j = [];
      if (
        (y
          .split(
            `
`,
          )
          .forEach((v) => {
            const E = v.trim();
            if (E.match(/^\d+\./) || E.match(/^[-•*]/)) {
              const z = E.replace(/^\d+\.\s*/, "")
                .replace(/^[-•*]\s*/, "")
                .trim();
              z.length > 20 && j.push(z);
            }
          }),
        j.length === 0)
      ) {
        const v = y
          .split(
            `

`,
          )
          .filter((E) => E.trim().length > 50);
        j.push(...v.slice(0, 3).map((E) => E.trim()));
      }
      return j.slice(0, 3);
    },
    m = (y) => {
      (navigator.clipboard.writeText(y), u({ title: "Copied", description: "Share text copied to clipboard." }));
    },
    f = () => {
      n && r.trim() && (n(r), u({ title: "Saved", description: "Your share has been saved." }));
    },
    g = () => {
      t && r.trim() && (t(r), u({ title: "Shared", description: "Your share has been shared." }));
    };
  return p.jsxs(_t, {
    className: "w-full",
    children: [
      p.jsxs(Bt, {
        children: [
          p.jsxs(Ht, {
            className: "flex items-center gap-2",
            children: [p.jsx(kn, { className: "h-5 w-5" }), "Meeting Prep"],
          }),
          p.jsx($t, { children: "Get help phrasing your share for meetings" }),
        ],
      }),
      p.jsxs(Ut, {
        className: "space-y-4",
        children: [
          p.jsxs("div", {
            className: "space-y-2",
            children: [
              p.jsx(Me, { htmlFor: "meeting-share", children: "What do you want to share?" }),
              p.jsx(Jr, {
                id: "meeting-share",
                placeholder: "Write what's on your mind, what you're struggling with, or what you want to share...",
                value: r,
                onChange: (y) => i(y.target.value),
                rows: 4,
                className: "resize-none",
              }),
            ],
          }),
          p.jsx(K, {
            onClick: h,
            disabled: !r.trim() || o,
            className: "w-full",
            children: o
              ? p.jsxs(p.Fragment, {
                  children: [p.jsx(nt, { className: "h-4 w-4 mr-2 animate-spin" }), "Generating suggestions..."],
                })
              : p.jsxs(p.Fragment, { children: [p.jsx(kn, { className: "h-4 w-4 mr-2" }), "Get Suggestions"] }),
          }),
          s.length > 0 &&
            p.jsxs(p.Fragment, {
              children: [
                p.jsx(ge, {}),
                p.jsxs("div", {
                  className: "space-y-3",
                  children: [
                    p.jsx(Me, { children: "AI Suggestions" }),
                    s.map((y, j) =>
                      p.jsxs(
                        "div",
                        {
                          className: "p-3 bg-muted/50 rounded-lg space-y-2",
                          children: [
                            p.jsx("p", { className: "text-sm text-muted-foreground leading-relaxed", children: y }),
                            p.jsx("div", {
                              className: "flex gap-2",
                              children: p.jsxs(K, {
                                variant: "outline",
                                size: "sm",
                                onClick: () => m(y),
                                children: [p.jsx(Qr, { className: "h-3 w-3 mr-1" }), "Copy"],
                              }),
                            }),
                          ],
                        },
                        j,
                      ),
                    ),
                  ],
                }),
              ],
            }),
          (r.trim() || s.length > 0) &&
            p.jsxs(p.Fragment, {
              children: [
                p.jsx(ge, {}),
                p.jsxs("div", {
                  className: "flex gap-2",
                  children: [
                    n &&
                      p.jsxs(K, {
                        variant: "outline",
                        size: "sm",
                        onClick: f,
                        children: [p.jsx(Kr, { className: "h-4 w-4 mr-2" }), "Save"],
                      }),
                    t &&
                      p.jsxs(K, {
                        variant: "outline",
                        size: "sm",
                        onClick: g,
                        children: [p.jsx(Xr, { className: "h-4 w-4 mr-2" }), "Share"],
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
function Up({ patterns: e, onExplore: n, onSave: t, onDismiss: r }) {
  const { toast: i } = Ot();
  if (e.length === 0) return null;
  const s = (h) => {
      n ? n(h) : i({ title: "Pattern detected", description: `Exploring pattern: ${h.description}` });
    },
    l = (h) => {
      t ? t(h) : i({ title: "Pattern saved", description: "This pattern has been saved for your step work." });
    },
    o = (h) => {
      r ? r(h) : i({ title: "Pattern dismissed", description: "You can detect patterns again anytime." });
    },
    a = (h) =>
      ({
        phrase: "Recurring Phrase",
        theme: "Theme",
        mood: "Mood Pattern",
        trigger: "Trigger Pattern",
        behavior: "Behavior Pattern",
      })[h] || "Pattern",
    u = (h) =>
      ({
        phrase: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
        theme: "bg-purple-500/10 text-purple-700 dark:text-purple-400",
        mood: "bg-green-500/10 text-green-700 dark:text-green-400",
        trigger: "bg-orange-500/10 text-orange-700 dark:text-orange-400",
        behavior: "bg-pink-500/10 text-pink-700 dark:text-pink-400",
      })[h] || "bg-gray-500/10 text-gray-700 dark:text-gray-400";
  return p.jsxs(_t, {
    className: "w-full",
    children: [
      p.jsxs(Bt, {
        children: [
          p.jsxs(Ht, {
            className: "flex items-center gap-2",
            children: [p.jsx(Zr, { className: "h-5 w-5" }), "Detected Patterns"],
          }),
          p.jsx($t, { children: "Patterns noticed in your recovery journey" }),
        ],
      }),
      p.jsx(Ut, {
        className: "space-y-4",
        children: e.map((h) =>
          p.jsxs(
            "div",
            {
              className: "space-y-3",
              children: [
                p.jsxs("div", {
                  className: "flex items-start justify-between gap-4",
                  children: [
                    p.jsxs("div", {
                      className: "flex-1 space-y-2",
                      children: [
                        p.jsxs("div", {
                          className: "flex items-center gap-2 flex-wrap",
                          children: [
                            p.jsx(Pt, { className: u(h.type), children: a(h.type) }),
                            h.frequency > 1 &&
                              p.jsxs("span", {
                                className: "text-xs text-muted-foreground",
                                children: ["Appears ", h.frequency, " times"],
                              }),
                          ],
                        }),
                        p.jsx("p", { className: "text-sm leading-relaxed", children: h.description }),
                        h.examples &&
                          h.examples.length > 0 &&
                          p.jsxs("div", {
                            className: "mt-2 space-y-1",
                            children: [
                              p.jsx("p", {
                                className: "text-xs font-medium text-muted-foreground",
                                children: "Examples:",
                              }),
                              p.jsx("ul", {
                                className: "text-xs text-muted-foreground space-y-1 ml-4",
                                children: h.examples
                                  .slice(0, 2)
                                  .map((c, m) =>
                                    p.jsx(
                                      "li",
                                      {
                                        className: "list-disc",
                                        children: c.length > 100 ? `${c.substring(0, 100)}...` : c,
                                      },
                                      m,
                                    ),
                                  ),
                              }),
                            ],
                          }),
                      ],
                    }),
                    p.jsx(K, {
                      variant: "ghost",
                      size: "icon",
                      onClick: () => o(h.id),
                      "aria-label": "Dismiss pattern",
                      className: "flex-shrink-0",
                      children: p.jsx(Gr, { className: "h-4 w-4" }),
                    }),
                  ],
                }),
                p.jsxs("div", {
                  className: "flex gap-2",
                  children: [
                    p.jsxs(K, {
                      variant: "outline",
                      size: "sm",
                      onClick: () => s(h),
                      children: [p.jsx(Sl, { className: "h-3 w-3 mr-1" }), "Explore"],
                    }),
                    p.jsxs(K, {
                      variant: "outline",
                      size: "sm",
                      onClick: () => l(h),
                      children: [p.jsx(sl, { className: "h-3 w-3 mr-1" }), "Save for Step Work"],
                    }),
                  ],
                }),
                e.indexOf(h) < e.length - 1 && p.jsx(ge, {}),
              ],
            },
            h.id,
          ),
        ),
      }),
    ],
  });
}
function qp() {
  const e = Q((r) => {
      var i;
      return (i = r.aiSponsorChat) == null ? void 0 : i.settings;
    }),
    n = Q((r) => r.updateCopilotSettings);
  if (!e) return null;
  const t = (r, i) => {
    n({ [r]: i });
  };
  return p.jsxs(_t, {
    children: [
      p.jsxs(Bt, {
        children: [
          p.jsxs("div", {
            className: "flex items-center gap-2",
            children: [
              p.jsx(Ht, { children: "Recovery Copilot Settings" }),
              p.jsx(It, {
                children: p.jsxs(we, {
                  children: [
                    p.jsx(Se, { asChild: !0, children: p.jsx(xn, { className: "h-4 w-4 text-muted-foreground" }) }),
                    p.jsx(Ce, {
                      children: p.jsx("p", {
                        className: "max-w-xs",
                        children:
                          "Control what data Recovery Copilot uses to provide personalized support. Your data stays private and is only used to improve your experience.",
                      }),
                    }),
                  ],
                }),
              }),
            ],
          }),
          p.jsx($t, { children: "Choose what information to include when chatting with Recovery Copilot" }),
        ],
      }),
      p.jsxs(Ut, {
        className: "space-y-4",
        children: [
          p.jsxs("div", {
            className: "space-y-4",
            children: [
              p.jsxs("div", {
                className: "flex items-center justify-between",
                children: [
                  p.jsxs("div", {
                    className: "space-y-0.5",
                    children: [
                      p.jsx(Me, { htmlFor: "include-step-work", children: "Include Step Work" }),
                      p.jsx("p", {
                        className: "text-sm text-muted-foreground",
                        children: "Recent step entries will be included for context",
                      }),
                    ],
                  }),
                  p.jsx(Ze, {
                    id: "include-step-work",
                    checked: e.includeStepWork,
                    onCheckedChange: (r) => t("includeStepWork", r),
                  }),
                ],
              }),
              p.jsx(ge, {}),
              p.jsxs("div", {
                className: "flex items-center justify-between",
                children: [
                  p.jsxs("div", {
                    className: "space-y-0.5",
                    children: [
                      p.jsx(Me, { htmlFor: "include-journals", children: "Include Journal Entries" }),
                      p.jsx("p", {
                        className: "text-sm text-muted-foreground",
                        children: "Recent journal entries will be included for context",
                      }),
                    ],
                  }),
                  p.jsx(Ze, {
                    id: "include-journals",
                    checked: e.includeJournals,
                    onCheckedChange: (r) => t("includeJournals", r),
                  }),
                ],
              }),
              p.jsx(ge, {}),
              p.jsxs("div", {
                className: "flex items-center justify-between",
                children: [
                  p.jsxs("div", {
                    className: "space-y-0.5",
                    children: [
                      p.jsx(Me, { htmlFor: "include-scenes", children: "Include Recovery Scenes" }),
                      p.jsx("p", {
                        className: "text-sm text-muted-foreground",
                        children: "Active recovery scenes will be included for context",
                      }),
                    ],
                  }),
                  p.jsx(Ze, {
                    id: "include-scenes",
                    checked: e.includeScenes,
                    onCheckedChange: (r) => t("includeScenes", r),
                  }),
                ],
              }),
              p.jsx(ge, {}),
              p.jsxs("div", {
                className: "flex items-center justify-between",
                children: [
                  p.jsxs("div", {
                    className: "space-y-0.5",
                    children: [
                      p.jsx(Me, { htmlFor: "include-daily-cards", children: "Include Daily Check-ins" }),
                      p.jsx("p", {
                        className: "text-sm text-muted-foreground",
                        children: "Mood and cravings trends from daily cards will be included",
                      }),
                    ],
                  }),
                  p.jsx(Ze, {
                    id: "include-daily-cards",
                    checked: e.includeDailyCards,
                    onCheckedChange: (r) => t("includeDailyCards", r),
                  }),
                ],
              }),
              p.jsx(ge, {}),
              p.jsxs("div", {
                className: "flex items-center justify-between",
                children: [
                  p.jsxs("div", {
                    className: "space-y-0.5",
                    children: [
                      p.jsx(Me, { htmlFor: "auto-generate-digest", children: "Auto-Generate Weekly Digest" }),
                      p.jsx("p", {
                        className: "text-sm text-muted-foreground",
                        children: "Automatically generate a weekly summary of your recovery journey",
                      }),
                    ],
                  }),
                  p.jsx(Ze, {
                    id: "auto-generate-digest",
                    checked: e.autoGenerateDigest,
                    onCheckedChange: (r) => t("autoGenerateDigest", r),
                  }),
                ],
              }),
            ],
          }),
          p.jsx("div", {
            className: "mt-6 p-4 bg-muted/50 rounded-lg",
            children: p.jsxs("p", {
              className: "text-sm text-muted-foreground",
              children: [
                p.jsx("strong", { children: "Privacy Note:" }),
                " Your data is processed locally when possible. Only summaries are sent to the AI service, never full entries. You can change these settings anytime.",
              ],
            }),
          }),
        ],
      }),
    ],
  });
}
const Vp = 200,
  Wp = 200,
  Yp = 2e3;
function Sf() {
  const [e, n] = H.useState(""),
    [t, r] = H.useState(!1),
    [i, s] = H.useState(!1),
    [l, o] = H.useState(null),
    [a, u] = H.useState(null),
    [h, c] = H.useState({}),
    [m, f] = H.useState(!1),
    [g, y] = H.useState(0),
    j = H.useRef(null),
    w = H.useRef(null),
    { toast: v } = Ot(),
    E = Q((b) => {
      var I;
      return ((I = b.aiSponsorChat) == null ? void 0 : I.messages) || {};
    }),
    z = Q((b) => b.addAISponsorMessage),
    F = Q((b) => b.clearAISponsorChat),
    C = Q((b) => {
      var I;
      return ((I = b.aiSponsorChat) == null ? void 0 : I.isTyping) || !1;
    }),
    R = Q((b) => b.setAISponsorTyping),
    W = Q((b) => b.trackAnalyticsEvent),
    M = H.useMemo(
      () => Object.values(E).sort((b, I) => new Date(b.timestamp).getTime() - new Date(I.timestamp).getTime()),
      [E],
    ),
    k = Q((b) => b.profile),
    N = Q((b) => b.journalEntries),
    P = Q((b) => b.stepAnswers),
    Y = Q((b) => b.dailyCards),
    J = Q((b) => b.recoveryScenes || {}),
    U = Q((b) => b.streaks),
    O = Q((b) => {
      var I;
      return (I = b.aiSponsorChat) == null ? void 0 : I.settings;
    }),
    Z = Q((b) => {
      var I;
      return (I = b.aiSponsorChat) == null ? void 0 : I.weeklyDigest;
    }),
    ne = Q((b) => {
      var I;
      return (I = b.aiSponsorChat) == null ? void 0 : I.detectedPatterns;
    }),
    me = Q((b) => b.setWeeklyDigest),
    d = Q((b) => b.setDetectedPatterns),
    ue = Q((b) => b.clearDetectedPatterns),
    [xe, x] = H.useState(!1),
    [ce, ke] = H.useState(!1),
    [te, Ee] = H.useState(!1),
    [be, Te] = H.useState(!1),
    [Ie, Re] = H.useState(!1),
    [pt, ft] = H.useState(!1);
  (H.useEffect(() => {
    var b;
    (b = j.current) == null || b.scrollIntoView({ behavior: "smooth" });
  }, [M, C]),
    H.useEffect(() => {
      W("ai_sponsor_chat_opened");
    }, [W]),
    H.useEffect(() => {
      if (M.length === 0) {
        const b = sessionStorage.getItem("copilot_initial_message");
        if (b) {
          (sessionStorage.removeItem("copilot_initial_message"), n(b));
          const I = setTimeout(() => {
            if (b.trim() && !t) {
              const D = b.trim();
              D &&
                (z({ role: "user", content: D }),
                r(!0),
                R(!0),
                Ae(D)
                  .then((B) => {
                    z({ role: "assistant", content: B });
                  })
                  .catch((B) => {
                    v({
                      title: "Failed to send message",
                      description: B.message || "Please try again.",
                      variant: "destructive",
                    });
                  })
                  .finally(() => {
                    (r(!1), R(!1));
                  }));
            }
          }, 1e3);
          return () => clearTimeout(I);
        } else
          z({
            role: "assistant",
            content:
              "Hi! I'm your Recovery Copilot. I'm here to listen and support you through difficult moments. I have access to your step work, journals, recovery scenes, and daily check-ins to provide personalized guidance. How can I help you today?",
          });
      }
    }, [M.length, z, t, Ae, R, v]),
    H.useEffect(() => {
      w.current &&
        ((w.current.style.height = "auto"), (w.current.style.height = `${Math.min(w.current.scrollHeight, Wp)}px`));
    }, [e]));
  const q = H.useMemo(() => {
    if (O) return Dp(O, { stepAnswers: P, journalEntries: N, recoveryScenes: J, dailyCards: Y, streaks: U });
  }, [O, P, N, J, Y, U]);
  H.useMemo(() => (q ? ht(q) : ""), [q]);
  const Je = H.useMemo(() => {
      const b = Object.values(N || {}).sort((D, B) => new Date(B.date).getTime() - new Date(D.date).getTime()),
        I = b.filter((D) => D.isTrigger);
      return {
        name: k == null ? void 0 : k.name,
        sobrietyDate: k == null ? void 0 : k.cleanDate,
        triggers: I.slice(0, 5).map((D) => {
          var B;
          return {
            name: D.triggerType || "Unknown",
            description: ((B = D.content) == null ? void 0 : B.substring(0, 100)) || "",
            severity: D.triggerIntensity || 5,
          };
        }),
        recentJournals: b.slice(0, 3).map((D) => {
          var B;
          return { date: D.date, content: ((B = D.content) == null ? void 0 : B.substring(0, Vp)) || "", mood: D.mood };
        }),
        stepProgress: P,
      };
    }, [k == null ? void 0 : k.name, k == null ? void 0 : k.cleanDate, N, P]),
    Ae = H.useCallback(
      async (b) => {
        const I = q ? Np(b, q) : b,
          D = await fetch("/api/ai-sponsor/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              message: I,
              conversationHistory: M.slice(-10),
              userContext: q ? void 0 : Je,
              contextWindow: q,
              promptType: "chat",
            }),
          });
        if (!D.ok) {
          const se = await D.json().catch(() => ({}));
          throw new Error(se.response || "Failed to get response from AI Sponsor");
        }
        return (await D.json()).response;
      },
      [M, q, Je],
    ),
    He = H.useCallback(async () => {
      var D;
      const b = e.trim();
      if (!b || t) return;
      const I = Date.now();
      if (I - g < Yp) {
        v({ title: "Please wait", description: "Slow down a bit. Take a breath.", variant: "default" });
        return;
      }
      (y(I), z({ role: "user", content: b }), n(""), r(!0), R(!0), w.current && (w.current.style.height = "auto"));
      try {
        const B = await Ae(b);
        z({ role: "assistant", content: B });
      } catch (B) {
        console.error("Error sending message:", B);
        const se = B instanceof Error ? B.message : "Unable to reach AI Sponsor. Please try again.";
        (v({ title: "Connection Error", description: se, variant: "destructive" }),
          z({
            role: "assistant",
            content:
              "I'm having trouble connecting right now. Please try again in a moment, or reach out to a human sponsor if you need immediate support.",
          }));
      } finally {
        (r(!1), R(!1), (D = w.current) == null || D.focus());
      }
    }, [e, t, g, Ae, z, R, v]),
    Kt = H.useCallback(
      (b) => {
        b.key === "Enter" && !b.shiftKey && (b.preventDefault(), He());
      },
      [He],
    ),
    mt = H.useCallback(() => {
      (F(),
        s(!1),
        c({}),
        v({ title: "Chat cleared", description: "Your conversation has been cleared." }),
        setTimeout(() => {
          var b;
          return (b = w.current) == null ? void 0 : b.focus();
        }, 100));
    }, [F, v]),
    dt = H.useCallback(
      async (b, I) => {
        try {
          (await navigator.clipboard.writeText(b), u(I), setTimeout(() => u(null), 2e3));
        } catch {
          v({ title: "Copy failed", description: "Unable to copy message.", variant: "destructive" });
        }
      },
      [v],
    ),
    gt = H.useCallback(
      (b, I) => {
        (c((D) => ({ ...D, [b]: I })), W(I === "up" ? "ai_sponsor_feedback_positive" : "ai_sponsor_feedback_negative"));
      },
      [W],
    ),
    Qt = H.useCallback(async () => {
      if (M.length < 2 || t) return;
      const b = [...M].reverse().find((I) => I.role === "user");
      if (b) {
        (r(!0), R(!0));
        try {
          const I = await Ae(b.content);
          (z({ role: "assistant", content: I }),
            v({ title: "Response regenerated", description: "A new response has been generated." }));
        } catch {
          v({ title: "Regeneration failed", description: "Unable to regenerate response.", variant: "destructive" });
        } finally {
          (r(!1), R(!1));
        }
      }
    }, [M, t, Ae, z, R, v]),
    xt = H.useCallback(async () => {
      if (!q) {
        v({
          title: "No context available",
          description: "Please enable data sharing in settings first.",
          variant: "default",
        });
        return;
      }
      Re(!0);
      try {
        const b = Mp(),
          I = await Rp(q, b.start, b.end);
        (me(I), x(!0), v({ title: "Weekly digest generated", description: "Your weekly recovery summary is ready." }));
      } catch {
        v({ title: "Failed to generate digest", description: "Please try again later.", variant: "destructive" });
      } finally {
        Re(!1);
      }
    }, [q, me, v]),
    Zt = H.useCallback(async () => {
      if (!q) {
        v({
          title: "No context available",
          description: "Please enable data sharing in settings first.",
          variant: "default",
        });
        return;
      }
      ft(!0);
      try {
        const b = await Op(q);
        (d(b),
          b.length > 0
            ? (Ee(!0),
              v({
                title: "Patterns detected",
                description: `Found ${b.length} pattern${b.length > 1 ? "s" : ""} in your recovery journey.`,
              }))
            : v({ title: "No patterns found", description: "Keep tracking your recovery to detect patterns." }));
      } catch {
        v({ title: "Failed to detect patterns", description: "Please try again later.", variant: "destructive" });
      } finally {
        ft(!1);
      }
    }, [q, d, v]),
    en = () => {
      const b =
          k != null && k.cleanDate
            ? Math.max(0, Math.floor((Date.now() - new Date(k.cleanDate).getTime()) / 864e5))
            : null,
        I = [];
      return (
        O != null && O.includeStepWork && I.push("Step Work"),
        O != null && O.includeJournals && I.push("Journals"),
        O != null && O.includeScenes && I.push("Recovery Scenes"),
        O != null && O.includeDailyCards && I.push("Daily Check-ins"),
        p.jsxs(kl, {
          open: m,
          onOpenChange: f,
          children: [
            p.jsx(bl, {
              asChild: !0,
              children: p.jsxs(K, {
                variant: "ghost",
                size: "sm",
                className: "gap-2",
                children: [
                  p.jsx(xn, { className: "h-4 w-4" }),
                  p.jsx("span", { className: "text-xs", children: "Context" }),
                  I.length > 0 && p.jsx(Pt, { variant: "secondary", className: "text-xs", children: I.length }),
                  p.jsx(jl, { className: Qe("h-3 w-3 transition-transform", m && "rotate-180") }),
                ],
              }),
            }),
            p.jsx(wl, {
              className: "mt-2",
              children: p.jsxs("div", {
                className: "bg-muted/50 rounded-lg p-4 space-y-3 text-sm",
                children: [
                  p.jsx("p", {
                    className: "text-xs text-muted-foreground",
                    children: "Recovery Copilot uses this information to provide personalized support:",
                  }),
                  I.length > 0 &&
                    p.jsxs("div", {
                      className: "flex items-start gap-2",
                      children: [
                        p.jsx(xn, { className: "h-4 w-4 text-primary mt-0.5" }),
                        p.jsxs("div", {
                          children: [
                            p.jsx("div", { className: "font-medium mb-1", children: "Data Sources" }),
                            p.jsx("div", {
                              className: "flex flex-wrap gap-1",
                              children: I.map((D, B) =>
                                p.jsx(Pt, { variant: "secondary", className: "text-xs", children: D }, B),
                              ),
                            }),
                          ],
                        }),
                      ],
                    }),
                  b !== null &&
                    p.jsxs("div", {
                      className: "flex items-start gap-2",
                      children: [
                        p.jsx(yn, { className: "h-4 w-4 text-primary mt-0.5" }),
                        p.jsxs("div", {
                          children: [
                            p.jsx("div", { className: "font-medium", children: "Clean Date" }),
                            p.jsxs("div", { className: "text-muted-foreground", children: [b, " days clean"] }),
                          ],
                        }),
                      ],
                    }),
                  (q == null ? void 0 : q.currentStreaks) &&
                    Object.keys(q.currentStreaks).length > 0 &&
                    p.jsxs("div", {
                      className: "flex items-start gap-2",
                      children: [
                        p.jsx(El, { className: "h-4 w-4 text-primary mt-0.5" }),
                        p.jsxs("div", {
                          children: [
                            p.jsx("div", { className: "font-medium mb-1", children: "Current Streaks" }),
                            p.jsx("div", {
                              className: "text-muted-foreground text-xs",
                              children: Object.entries(q.currentStreaks)
                                .filter(([D, B]) => B > 0)
                                .map(([D, B]) => `${D}: ${B} days`)
                                .join(", "),
                            }),
                          ],
                        }),
                      ],
                    }),
                  (q == null ? void 0 : q.recentStepWork) &&
                    q.recentStepWork.length > 0 &&
                    p.jsxs("div", {
                      className: "flex items-start gap-2",
                      children: [
                        p.jsx(Al, { className: "h-4 w-4 text-primary mt-0.5" }),
                        p.jsxs("div", {
                          children: [
                            p.jsx("div", { className: "font-medium", children: "Recent Step Work" }),
                            p.jsxs("div", {
                              className: "text-muted-foreground",
                              children: ["Last ", q.recentStepWork.length, " entries"],
                            }),
                          ],
                        }),
                      ],
                    }),
                  (q == null ? void 0 : q.recentJournals) &&
                    q.recentJournals.length > 0 &&
                    p.jsxs("div", {
                      className: "flex items-start gap-2",
                      children: [
                        p.jsx(al, { className: "h-4 w-4 text-primary mt-0.5" }),
                        p.jsxs("div", {
                          children: [
                            p.jsx("div", { className: "font-medium", children: "Recent Journals" }),
                            p.jsxs("div", {
                              className: "text-muted-foreground",
                              children: ["Last ", q.recentJournals.length, " entries"],
                            }),
                          ],
                        }),
                      ],
                    }),
                ],
              }),
            }),
          ],
        })
      );
    },
    S = () =>
      p.jsxs("div", {
        className: "flex flex-col items-center justify-center h-full py-16 px-4",
        children: [
          p.jsx("div", {
            className: "w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-6",
            children: p.jsx(Ct, { className: "h-8 w-8 text-primary" }),
          }),
          p.jsx("h2", { className: "text-2xl font-semibold mb-2", children: "Your Personal AI Sponsor" }),
          p.jsx("p", {
            className: "text-muted-foreground text-center max-w-md mb-2",
            children: "I know your triggers, progress, and journey. Share what's on your mind.",
          }),
          p.jsx("p", {
            className: "text-xs text-muted-foreground mb-8",
            children: "Available 24/7 for personalized support and guidance",
          }),
          p.jsxs("div", {
            className: "grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-2xl",
            children: [
              p.jsxs("button", {
                onClick: () => n("I'm struggling with cravings today"),
                className: "text-left p-4 rounded-lg border hover:bg-accent transition-colors",
                children: [
                  p.jsx("div", { className: "font-medium mb-1", children: "Struggling with cravings" }),
                  p.jsx("div", {
                    className: "text-sm text-muted-foreground",
                    children: "Get a personalized action plan",
                  }),
                ],
              }),
              p.jsxs("button", {
                onClick: () => n("I need someone to talk to"),
                className: "text-left p-4 rounded-lg border hover:bg-accent transition-colors",
                children: [
                  p.jsx("div", { className: "font-medium mb-1", children: "Need to talk" }),
                  p.jsx("div", {
                    className: "text-sm text-muted-foreground",
                    children: "Vent and process your feelings",
                  }),
                ],
              }),
              p.jsxs("button", {
                onClick: () => n("Can you help me with my current step?"),
                className: "text-left p-4 rounded-lg border hover:bg-accent transition-colors",
                children: [
                  p.jsx("div", { className: "font-medium mb-1", children: "Help with my step work" }),
                  p.jsx("div", { className: "text-sm text-muted-foreground", children: "Work through the 12 steps" }),
                ],
              }),
              p.jsxs("button", {
                onClick: () => n("I'm feeling overwhelmed"),
                className: "text-left p-4 rounded-lg border hover:bg-accent transition-colors",
                children: [
                  p.jsx("div", { className: "font-medium mb-1", children: "Feeling overwhelmed" }),
                  p.jsx("div", {
                    className: "text-sm text-muted-foreground",
                    children: "Find immediate coping strategies",
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    A = ({ message: b, index: I }) => {
      const D = b.role === "user",
        B = a === b.id,
        se = h[b.id];
      return p.jsx(Kn.div, {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        transition: { duration: 0.2 },
        className: Qe("group relative py-6 px-4", D ? "bg-background" : "bg-muted/30"),
        onMouseEnter: () => o(b.id),
        onMouseLeave: () => o(null),
        children: p.jsx("div", {
          className: "max-w-3xl mx-auto",
          children: p.jsxs("div", {
            className: "flex gap-4",
            children: [
              p.jsx("div", {
                className: "flex-shrink-0 w-8 h-8 rounded-sm bg-primary/10 flex items-center justify-center",
                children: D
                  ? p.jsx(Tl, { className: "h-5 w-5 text-primary" })
                  : p.jsx(Ct, { className: "h-5 w-5 text-primary" }),
              }),
              p.jsxs("div", {
                className: "flex-1 min-w-0",
                children: [
                  p.jsx("div", { className: "font-semibold mb-2", children: D ? "You" : "AI Sponsor" }),
                  D
                    ? p.jsx("div", {
                        className: "text-sm leading-relaxed whitespace-pre-wrap break-words",
                        children: b.content,
                      })
                    : p.jsx("div", {
                        className:
                          "prose prose-sm dark:prose-invert max-w-none prose-p:leading-relaxed prose-p:my-1 prose-pre:bg-muted prose-pre:text-foreground prose-headings:mt-4 prose-headings:mb-2 prose-ul:my-2 prose-ol:my-2 prose-li:my-1 prose-strong:text-primary",
                        children: p.jsx(cc, { remarkPlugins: [Cp], children: b.content }),
                      }),
                  !D &&
                    p.jsx("div", {
                      className: Qe(
                        "flex items-center gap-2 mt-3 transition-opacity",
                        l === b.id ? "opacity-100" : "opacity-0",
                      ),
                      children: p.jsxs(It, {
                        children: [
                          p.jsxs(we, {
                            children: [
                              p.jsx(Se, {
                                asChild: !0,
                                children: p.jsxs(K, {
                                  variant: "ghost",
                                  size: "sm",
                                  className: "h-8 px-2 text-xs",
                                  onClick: () => dt(b.content, b.id),
                                  children: [
                                    B
                                      ? p.jsx(Il, { className: "h-3.5 w-3.5 mr-1" })
                                      : p.jsx(Qr, { className: "h-3.5 w-3.5 mr-1" }),
                                    B ? "Copied" : "Copy",
                                  ],
                                }),
                              }),
                              p.jsx(Ce, { children: "Copy message" }),
                            ],
                          }),
                          p.jsxs(we, {
                            children: [
                              p.jsx(Se, {
                                asChild: !0,
                                children: p.jsx(K, {
                                  variant: "ghost",
                                  size: "sm",
                                  className: Qe("h-8 px-2", se === "up" && "bg-accent"),
                                  onClick: () => gt(b.id, "up"),
                                  children: p.jsx(Nl, { className: "h-3.5 w-3.5" }),
                                }),
                              }),
                              p.jsx(Ce, { children: "Good response" }),
                            ],
                          }),
                          p.jsxs(we, {
                            children: [
                              p.jsx(Se, {
                                asChild: !0,
                                children: p.jsx(K, {
                                  variant: "ghost",
                                  size: "sm",
                                  className: Qe("h-8 px-2", se === "down" && "bg-accent"),
                                  onClick: () => gt(b.id, "down"),
                                  children: p.jsx(Dl, { className: "h-3.5 w-3.5" }),
                                }),
                              }),
                              p.jsx(Ce, { children: "Poor response" }),
                            ],
                          }),
                          p.jsx(ge, { orientation: "vertical", className: "h-4" }),
                          p.jsxs(we, {
                            children: [
                              p.jsx(Se, {
                                asChild: !0,
                                children: p.jsxs(K, {
                                  variant: "ghost",
                                  size: "sm",
                                  className: "h-8 px-2 text-xs",
                                  onClick: Qt,
                                  disabled: t,
                                  children: [p.jsx(ei, { className: "h-3.5 w-3.5 mr-1" }), "Regenerate"],
                                }),
                              }),
                              p.jsx(Ce, { children: "Generate new response" }),
                            ],
                          }),
                        ],
                      }),
                    }),
                ],
              }),
            ],
          }),
        }),
      });
    };
  return p.jsx(It, {
    children: p.jsxs("div", {
      className: "flex flex-col h-screen",
      children: [
        p.jsxs("div", {
          className: "border-b px-4 py-3 flex items-center justify-between bg-background",
          children: [
            p.jsxs("div", {
              className: "flex items-center gap-3",
              children: [
                p.jsx("div", {
                  className: "w-8 h-8 rounded-sm bg-primary/10 flex items-center justify-center",
                  children: p.jsx(Ct, { className: "h-5 w-5 text-primary" }),
                }),
                p.jsxs("div", {
                  children: [
                    p.jsx("h1", { className: "font-semibold", children: "AI Sponsor" }),
                    p.jsx("p", { className: "text-xs text-muted-foreground", children: "Personal recovery companion" }),
                  ],
                }),
              ],
            }),
            p.jsxs("div", {
              className: "flex items-center gap-2",
              children: [
                p.jsx(en, {}),
                p.jsx("div", {
                  className: "flex items-center gap-1",
                  children: p.jsxs(It, {
                    children: [
                      p.jsxs(we, {
                        children: [
                          p.jsx(Se, {
                            asChild: !0,
                            children: p.jsx(K, {
                              variant: "ghost",
                              size: "sm",
                              onClick: xt,
                              disabled: Ie || !q,
                              children: Ie
                                ? p.jsx(nt, { className: "h-4 w-4 animate-spin" })
                                : p.jsx(yn, { className: "h-4 w-4" }),
                            }),
                          }),
                          p.jsx(Ce, { children: "Generate Weekly Digest" }),
                        ],
                      }),
                      p.jsxs(we, {
                        children: [
                          p.jsx(Se, {
                            asChild: !0,
                            children: p.jsx(K, {
                              variant: "ghost",
                              size: "sm",
                              onClick: () => ke(!0),
                              children: p.jsx(kn, { className: "h-4 w-4" }),
                            }),
                          }),
                          p.jsx(Ce, { children: "Meeting Prep" }),
                        ],
                      }),
                      p.jsxs(we, {
                        children: [
                          p.jsx(Se, {
                            asChild: !0,
                            children: p.jsx(K, {
                              variant: "ghost",
                              size: "sm",
                              onClick: Zt,
                              disabled: pt || !q,
                              children: pt
                                ? p.jsx(nt, { className: "h-4 w-4 animate-spin" })
                                : p.jsx(Zr, { className: "h-4 w-4" }),
                            }),
                          }),
                          p.jsx(Ce, { children: "Detect Patterns" }),
                        ],
                      }),
                      p.jsxs(we, {
                        children: [
                          p.jsx(Se, {
                            asChild: !0,
                            children: p.jsx(K, {
                              variant: "ghost",
                              size: "sm",
                              onClick: () => Te(!0),
                              children: p.jsx(ol, { className: "h-4 w-4" }),
                            }),
                          }),
                          p.jsx(Ce, { children: "Copilot Settings" }),
                        ],
                      }),
                      p.jsxs(we, {
                        children: [
                          p.jsx(Se, {
                            asChild: !0,
                            children: p.jsx(K, {
                              variant: "ghost",
                              size: "sm",
                              onClick: () => s(!0),
                              disabled: M.length === 0,
                              children: p.jsx(Cl, { className: "h-4 w-4" }),
                            }),
                          }),
                          p.jsx(Ce, { children: "Clear conversation" }),
                        ],
                      }),
                    ],
                  }),
                }),
              ],
            }),
          ],
        }),
        p.jsx(ul, {
          className: "flex-1",
          children: p.jsxs("div", {
            className: "min-h-full",
            children: [
              M.length === 0
                ? p.jsx(S, {})
                : p.jsxs(vl, {
                    mode: "popLayout",
                    children: [
                      M.map((b, I) => p.jsx(A, { message: b, index: I }, b.id)),
                      C &&
                        p.jsx(Kn.div, {
                          initial: { opacity: 0 },
                          animate: { opacity: 1 },
                          exit: { opacity: 0 },
                          className: "py-6 px-4 bg-muted/30",
                          children: p.jsx("div", {
                            className: "max-w-3xl mx-auto",
                            children: p.jsxs("div", {
                              className: "flex gap-4",
                              children: [
                                p.jsx("div", {
                                  className:
                                    "flex-shrink-0 w-8 h-8 rounded-sm bg-primary/10 flex items-center justify-center",
                                  children: p.jsx(Ct, { className: "h-5 w-5 text-primary" }),
                                }),
                                p.jsxs("div", {
                                  className: "flex-1",
                                  children: [
                                    p.jsx("div", { className: "font-semibold mb-2", children: "AI Sponsor" }),
                                    p.jsxs("div", {
                                      className: "flex gap-1",
                                      children: [
                                        p.jsx("div", {
                                          className: "w-2 h-2 rounded-full bg-muted-foreground/40 animate-bounce",
                                          style: { animationDelay: "0ms" },
                                        }),
                                        p.jsx("div", {
                                          className: "w-2 h-2 rounded-full bg-muted-foreground/40 animate-bounce",
                                          style: { animationDelay: "150ms" },
                                        }),
                                        p.jsx("div", {
                                          className: "w-2 h-2 rounded-full bg-muted-foreground/40 animate-bounce",
                                          style: { animationDelay: "300ms" },
                                        }),
                                      ],
                                    }),
                                  ],
                                }),
                              ],
                            }),
                          }),
                        }),
                    ],
                  }),
              p.jsx("div", { ref: j }),
            ],
          }),
        }),
        p.jsx("div", {
          className: "border-t p-4 bg-background",
          children: p.jsxs("div", {
            className: "max-w-3xl mx-auto",
            children: [
              p.jsxs("div", {
                className: "flex gap-3 items-end",
                children: [
                  p.jsx(Jr, {
                    ref: w,
                    value: e,
                    onChange: (b) => n(b.target.value),
                    onKeyDown: Kt,
                    placeholder: "Share what's on your mind...",
                    className: "min-h-[60px] max-h-[200px] resize-none",
                    disabled: t,
                    rows: 1,
                  }),
                  p.jsx(K, {
                    onClick: He,
                    disabled: !e.trim() || t,
                    size: "icon",
                    className: "h-[60px] w-[60px] flex-shrink-0",
                    children: t
                      ? p.jsx(nt, { className: "h-5 w-5 animate-spin" })
                      : p.jsx(cl, { className: "h-5 w-5" }),
                  }),
                ],
              }),
              p.jsxs("div", {
                className: "flex items-center justify-between mt-2",
                children: [
                  p.jsx("p", {
                    className: "text-xs text-muted-foreground",
                    children:
                      O &&
                      p.jsx(p.Fragment, {
                        children:
                          [
                            O.includeStepWork && "Step Work",
                            O.includeJournals && "Journals",
                            O.includeScenes && "Scenes",
                            O.includeDailyCards && "Daily Check-ins",
                          ].filter(Boolean).length > 0
                            ? p.jsxs(p.Fragment, {
                                children: [
                                  "Using: ",
                                  [
                                    O.includeStepWork && "Step Work",
                                    O.includeJournals && "Journals",
                                    O.includeScenes && "Scenes",
                                    O.includeDailyCards && "Daily Check-ins",
                                  ]
                                    .filter(Boolean)
                                    .join(", "),
                                ],
                              })
                            : p.jsx(p.Fragment, {
                                children: "Enable data sharing in settings for personalized support",
                              }),
                      }),
                  }),
                  p.jsx("p", {
                    className: "text-xs text-muted-foreground",
                    children: "For crisis, call 988 or your sponsor immediately.",
                  }),
                ],
              }),
            ],
          }),
        }),
        p.jsx(hl, {
          open: i,
          onOpenChange: s,
          children: p.jsxs(pl, {
            children: [
              p.jsxs(fl, {
                children: [
                  p.jsx(ml, { children: "Clear conversation?" }),
                  p.jsx(dl, {
                    children: "This will delete all messages in this conversation. This action cannot be undone.",
                  }),
                ],
              }),
              p.jsxs(gl, {
                children: [p.jsx(xl, { children: "Cancel" }), p.jsx(yl, { onClick: mt, children: "Clear" })],
              }),
            ],
          }),
        }),
        p.jsx(yt, {
          open: xe,
          onOpenChange: x,
          children: p.jsxs(kt, {
            className: "max-w-2xl max-h-[90vh] overflow-y-auto",
            children: [
              p.jsxs(bt, {
                children: [
                  p.jsx(wt, { children: "Weekly Recovery Digest" }),
                  p.jsx(St, { children: "A summary of your recovery journey this week" }),
                ],
              }),
              Z && p.jsx(Hp, { digest: Z, onRegenerate: xt, onDismiss: () => x(!1) }),
            ],
          }),
        }),
        p.jsx(yt, {
          open: ce,
          onOpenChange: ke,
          children: p.jsxs(kt, {
            className: "max-w-2xl",
            children: [
              p.jsxs(bt, {
                children: [
                  p.jsx(wt, { children: "Meeting Prep" }),
                  p.jsx(St, { children: "Get help phrasing your share for meetings" }),
                ],
              }),
              p.jsx($p, { context: q }),
            ],
          }),
        }),
        p.jsx(yt, {
          open: te,
          onOpenChange: Ee,
          children: p.jsxs(kt, {
            className: "max-w-2xl max-h-[90vh] overflow-y-auto",
            children: [
              p.jsxs(bt, {
                children: [
                  p.jsx(wt, { children: "Detected Patterns" }),
                  p.jsx(St, { children: "Patterns noticed in your recovery journey" }),
                ],
              }),
              ne && ne.length > 0
                ? p.jsx(Up, {
                    patterns: ne,
                    onDismiss: (b) => {
                      const I = ne.filter((D) => D.id !== b);
                      I.length === 0 ? (ue(), Ee(!1)) : d(I);
                    },
                  })
                : p.jsx("p", { className: "text-sm text-muted-foreground", children: "No patterns detected yet." }),
            ],
          }),
        }),
        p.jsx(yt, {
          open: be,
          onOpenChange: Te,
          children: p.jsxs(kt, {
            className: "max-w-2xl",
            children: [
              p.jsxs(bt, {
                children: [
                  p.jsx(wt, { children: "Recovery Copilot Settings" }),
                  p.jsx(St, { children: "Control what data Recovery Copilot uses" }),
                ],
              }),
              p.jsx(qp, {}),
            ],
          }),
        }),
      ],
    }),
  });
}
export { Sf as default };
