import { c } from "./index-BvL1uxkl.js";
/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */ const g = c("Navigation", [["polygon", { points: "3 11 22 2 13 21 11 13 3 11", key: "1ltx0t" }]]);
async function d() {
  return navigator.geolocation
    ? new Promise((t) => {
        navigator.geolocation.getCurrentPosition(
          () => {
            t({ granted: !0 });
          },
          (n) => {
            let e = "Location permission denied";
            switch (n.code) {
              case n.PERMISSION_DENIED:
                e = "Location permission denied. Please enable location access in your browser settings.";
                break;
              case n.POSITION_UNAVAILABLE:
                e = "Location information is unavailable.";
                break;
              case n.TIMEOUT:
                e = "Location request timed out.";
                break;
              default:
                e = "An unknown error occurred while requesting location.";
                break;
            }
            t({ granted: !1, error: e });
          },
          { timeout: 1e4, maximumAge: 6e4 },
        );
      })
    : { granted: !1, error: "Geolocation is not supported by your browser" };
}
async function m() {
  return navigator.geolocation
    ? new Promise((t) => {
        navigator.geolocation.getCurrentPosition(
          (n) => {
            t({ lat: n.coords.latitude, lng: n.coords.longitude });
          },
          () => {
            t(null);
          },
          { timeout: 1e4, maximumAge: 6e4, enableHighAccuracy: !1 },
        );
      })
    : null;
}
function f(t, n) {
  const o = a(n.lat - t.lat),
    i = a(n.lng - t.lng),
    r = Math.sin(o / 2) * Math.sin(o / 2) + Math.cos(a(t.lat)) * Math.cos(a(n.lat)) * Math.sin(i / 2) * Math.sin(i / 2),
    s = 6371 * (2 * Math.atan2(Math.sqrt(r), Math.sqrt(1 - r)));
  return Math.round(s * 10) / 10;
}
function a(t) {
  return t * (Math.PI / 180);
}
function h(t) {
  return t < 1 ? `${Math.round(t * 1e3)} m` : `${t.toFixed(1)} km`;
}
export { g as N, f as c, h as f, m as g, d as r };
