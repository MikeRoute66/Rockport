import { KeyboardControls } from "./controls/keyboard.js";
import { stockTimeTargets, stockTracks } from "./tracks/stock.js";
import { bodyMaterials, brakePresets, enginePresets, motorPresets, stockCars } from "./cars/stock.js";
import { isWithinStockCheckpoint, isWithinStockFinish } from "./tracks/stock-markers.js";
import { advanceLapClock, formatLapResult, formatLapTime, resetLapClock } from "./timing/lap-clock.js";
import { finishLap } from "./timing/lap-result.js";
import { readTracks } from "../storage/tracks.js";
import { normalizeTrack } from "./tracks/catalog.js";
import { finiteNumber } from "./track_geometry/numbers.js";
import { ensureMaskLoaded, isMaskDrivable } from "./track_geometry/mask.js";
import { touchesBoundary } from "./track_geometry/boundaries.js";
import { crossedFinishLine, resetCheckpoints, updateCheckpoints } from "./track_geometry/checkpoints.js";
import { dragStripTrackIndex, formatDragSplit, updateDragSplits } from "./timing/drag-splits.js";
import { StockTrackLayer } from "./tracks/stock-layer.js";
import { StockSurfacePixels } from "./tracks/stock-surface.js";
import { FixedStepClock } from "../physics/fixed-step-clock.js";
import { PhysicsConnection } from "../physics/connection.js?v=career-drag-2";
import { localRaceApi } from "./local-api.js";
import { eventUnlocked, recordDragResult } from "./career/campaign.js?v=drag-garage";
import { renderCareerBoard } from "./career/board.js?v=drag-garage";
import { applyRaceDamage, buildForRace, slots as careerPartSlots } from "../car_builder/career/parts.js";
import { careerStage, updateCareerDrag } from "./career/drag.js";
import { readCareerProgress, saveCareerProgress } from "./career/progress.js";
import { getProfileStorageItem, setProfileStorageItem } from "../storage/profile.js";

const lightweightRaceGraphics = new URLSearchParams(window.location.search).get("lite") !== "0";

/*! For license information please see popup.js.LICENSE.txt */
(() => {
  var e = {
      755: function (e, t) {
        var n;
        ! function (t, n) {
          "use strict";
          "object" == typeof e.exports ? e.exports = t.document ? n(t, !0) : function (e) {
            if (!e.document) throw new Error("jQuery requires a window with a document");
            return n(e)
          } : n(t)
        }("undefined" != typeof window ? window : this, (function (r, i) {
          "use strict";
          var o = [],
            a = Object.getPrototypeOf,
            s = o.slice,
            l = o.flat ? function (e) {
              return o.flat.call(e)
            } : function (e) {
              return o.concat.apply([], e)
            },
            c = o.push,
            u = o.indexOf,
            f = {},
            d = f.toString,
            h = f.hasOwnProperty,
            p = h.toString,
            g = p.call(Object),
            m = {},
            v = function (e) {
              return "function" == typeof e && "number" != typeof e.nodeType &&
                "function" != typeof e.item
            },
            y = function (e) {
              return null != e && e === e.window
            },
            b = r.document,
            x = {
              type: !0,
              src: !0,
              nonce: !0,
              noModule: !0
            };

          function w(e, t, n) {
            var r, i, o = (n = n || b).createElement("script");
            if (o.text = e, t)
              for (r in x)(i = t[r] || t.getAttribute && t.getAttribute(r)) && o
                .setAttribute(r, i);
            n.head.appendChild(o).parentNode.removeChild(o)
          }

          function k(e) {
            return null == e ? e + "" : "object" == typeof e || "function" == typeof e ? f[d
              .call(e)] || "object" : typeof e
          }
          var T = "3.6.0",
            M = function (e, t) {
              return new M.fn.init(e, t)
            };

          function S(e) {
            var t = !!e && "length" in e && e.length,
              n = k(e);
            return !v(e) && !y(e) && ("array" === n || 0 === t || "number" == typeof t &&
              t > 0 && t - 1 in e)
          }
          M.fn = M.prototype = {
              jquery: T,
              constructor: M,
              length: 0,
              toArray: function () {
                return s.call(this)
              },
              get: function (e) {
                return null == e ? s.call(this) : e < 0 ? this[e + this.length] : this[e]
              },
              pushStack: function (e) {
                var t = M.merge(this.constructor(), e);
                return t.prevObject = this, t
              },
              each: function (e) {
                return M.each(this, e)
              },
              map: function (e) {
                return this.pushStack(M.map(this, (function (t, n) {
                  return e.call(t, n, t)
                })))
              },
              slice: function () {
                return this.pushStack(s.apply(this, arguments))
              },
              first: function () {
                return this.eq(0)
              },
              last: function () {
                return this.eq(-1)
              },
              even: function () {
                return this.pushStack(M.grep(this, (function (e, t) {
                  return (t + 1) % 2
                })))
              },
              odd: function () {
                return this.pushStack(M.grep(this, (function (e, t) {
                  return t % 2
                })))
              },
              eq: function (e) {
                var t = this.length,
                  n = +e + (e < 0 ? t : 0);
                return this.pushStack(n >= 0 && n < t ? [this[n]] : [])
              },
              end: function () {
                return this.prevObject || this.constructor()
              },
              push: c,
              sort: o.sort,
              splice: o.splice
            }, M.extend = M.fn.extend = function () {
              var e, t, n, r, i, o, a = arguments[0] || {},
                s = 1,
                l = arguments.length,
                c = !1;
              for ("boolean" == typeof a && (c = a, a = arguments[s] || {}, s++),
                "object" == typeof a || v(a) || (a = {}), s === l && (a = this, s--); s <
                l; s++)
                if (null != (e = arguments[s]))
                  for (t in e) r = e[t], "__proto__" !== t && a !== r && (c && r && (M
                    .isPlainObject(r) || (i = Array.isArray(r))) ? (n = a[t], o = i && !
                    Array.isArray(n) ? [] : i || M.isPlainObject(n) ? n : {}, i = !1, a[
                      t] = M.extend(c, o, r)) : void 0 !== r && (a[t] = r));
              return a
            }, M.extend({
              expando: "jQuery" + (T + Math.random()).replace(/\D/g, ""),
              isReady: !0,
              error: function (e) {
                throw new Error(e)
              },
              noop: function () {},
              isPlainObject: function (e) {
                var t, n;
                return !(!e || "[object Object]" !== d.call(e) || (t = a(e)) && (
                  "function" != typeof (n = h.call(t, "constructor") && t
                    .constructor) || p.call(n) !== g))
              },
              isEmptyObject: function (e) {
                var t;
                for (t in e) return !1;
                return !0
              },
              globalEval: function (e, t, n) {
                w(e, {
                  nonce: t && t.nonce
                }, n)
              },
              each: function (e, t) {
                var n, r = 0;
                if (S(e))
                  for (n = e.length; r < n && !1 !== t.call(e[r], r, e[r]); r++);
                else
                  for (r in e)
                    if (!1 === t.call(e[r], r, e[r])) break;
                return e
              },
              makeArray: function (e, t) {
                var n = t || [];
                return null != e && (S(Object(e)) ? M.merge(n, "string" == typeof e ? [
                  e] : e) : c.call(n, e)), n
              },
              inArray: function (e, t, n) {
                return null == t ? -1 : u.call(t, e, n)
              },
              merge: function (e, t) {
                for (var n = +t.length, r = 0, i = e.length; r < n; r++) e[i++] = t[r];
                return e.length = i, e
              },
              grep: function (e, t, n) {
                for (var r = [], i = 0, o = e.length, a = !n; i < o; i++) !t(e[i],
                  i) !== a && r.push(e[i]);
                return r
              },
              map: function (e, t, n) {
                var r, i, o = 0,
                  a = [];
                if (S(e))
                  for (r = e.length; o < r; o++) null != (i = t(e[o], o, n)) && a.push(
                    i);
                else
                  for (o in e) null != (i = t(e[o], o, n)) && a.push(i);
                return l(a)
              },
              guid: 1,
              support: m
            }), "function" == typeof Symbol && (M.fn[Symbol.iterator] = o[Symbol.iterator]),
            M.each("Boolean Number String Function Array Date RegExp Object Error Symbol"
              .split(" "), (function (e, t) {
                f["[object " + t + "]"] = t.toLowerCase()
              }));
          var C = function (e) {
            var t, n, r, i, o, a, s, l, c, u, f, d, h, p, g, m, v, y, b, x = "sizzle" +
              1 * new Date,
              w = e.document,
              k = 0,
              T = 0,
              M = le(),
              S = le(),
              C = le(),
              A = le(),
              D = function (e, t) {
                return e === t && (f = !0), 0
              },
              N = {}.hasOwnProperty,
              E = [],
              L = E.pop,
              j = E.push,
              I = E.push,
              P = E.slice,
              O = function (e, t) {
                for (var n = 0, r = e.length; n < r; n++)
                  if (e[n] === t) return n;
                return -1
              },
              q =
              "checked|selected|async|autofocus|autoplay|controls|defer|disabled|hidden|ismap|loop|multiple|open|readonly|required|scoped",
              R = "[\\x20\\t\\r\\n\\f]",
              F =
              "(?:\\\\[\\da-fA-F]{1,6}[\\x20\\t\\r\\n\\f]?|\\\\[^\\r\\n\\f]|[\\w-]|[^\0-\\x7f])+",
              H = "\\[[\\x20\\t\\r\\n\\f]*(" + F + ")(?:" + R + "*([*^$|!~]?=)" + R +
              "*(?:'((?:\\\\.|[^\\\\'])*)'|\"((?:\\\\.|[^\\\\\"])*)\"|(" + F + "))|)" +
              R + "*\\]",
              B = ":(" + F +
              ")(?:\\((('((?:\\\\.|[^\\\\'])*)'|\"((?:\\\\.|[^\\\\\"])*)\")|((?:\\\\.|[^\\\\()[\\]]|" +
              H + ")*)|.*)\\)|)",
              W = new RegExp(R + "+", "g"),
              _ = new RegExp(
                "^[\\x20\\t\\r\\n\\f]+|((?:^|[^\\\\])(?:\\\\.)*)[\\x20\\t\\r\\n\\f]+$",
                "g"),
              X = new RegExp("^[\\x20\\t\\r\\n\\f]*,[\\x20\\t\\r\\n\\f]*"),
              $ = new RegExp(
                "^[\\x20\\t\\r\\n\\f]*([>+~]|[\\x20\\t\\r\\n\\f])[\\x20\\t\\r\\n\\f]*"),
              G = new RegExp(R + "|>"),
              U = new RegExp(B),
              Y = new RegExp("^" + F + "$"),
              z = {
                ID: new RegExp("^#(" + F + ")"),
                CLASS: new RegExp("^\\.(" + F + ")"),
                TAG: new RegExp("^(" + F + "|[*])"),
                ATTR: new RegExp("^" + H),
                PSEUDO: new RegExp("^" + B),
                CHILD: new RegExp(
                  "^:(only|first|last|nth|nth-last)-(child|of-type)(?:\\([\\x20\\t\\r\\n\\f]*(even|odd|(([+-]|)(\\d*)n|)[\\x20\\t\\r\\n\\f]*(?:([+-]|)[\\x20\\t\\r\\n\\f]*(\\d+)|))[\\x20\\t\\r\\n\\f]*\\)|)",
                  "i"),
                bool: new RegExp("^(?:" + q + ")$", "i"),
                needsContext: new RegExp(
                  "^[\\x20\\t\\r\\n\\f]*[>+~]|:(even|odd|eq|gt|lt|nth|first|last)(?:\\([\\x20\\t\\r\\n\\f]*((?:-\\d)?\\d*)[\\x20\\t\\r\\n\\f]*\\)|)(?=[^-]|$)",
                  "i")
              },
              V = /HTML$/i,
              J = /^(?:input|select|textarea|button)$/i,
              K = /^h\d$/i,
              Q = /^[^{]+\{\s*\[native \w/,
              Z = /^(?:#([\w-]+)|(\w+)|\.([\w-]+))$/,
              ee = /[+~]/,
              te = new RegExp(
                "\\\\[\\da-fA-F]{1,6}[\\x20\\t\\r\\n\\f]?|\\\\([^\\r\\n\\f])", "g"),
              ne = function (e, t) {
                var n = "0x" + e.slice(1) - 65536;
                return t || (n < 0 ? String.fromCharCode(n + 65536) : String.fromCharCode(
                  n >> 10 | 55296, 1023 & n | 56320))
              },
              re = /([\0-\x1f\x7f]|^-?\d)|^-$|[^\0-\x1f\x7f-\uFFFF\w-]/g,
              ie = function (e, t) {
                return t ? "\0" === e ? "�" : e.slice(0, -1) + "\\" + e.charCodeAt(e
                  .length - 1).toString(16) + " " : "\\" + e
              },
              oe = function () {
                d()
              },
              ae = xe((function (e) {
                return !0 === e.disabled && "fieldset" === e.nodeName.toLowerCase()
              }), {
                dir: "parentNode",
                next: "legend"
              });
            try {
              I.apply(E = P.call(w.childNodes), w.childNodes), E[w.childNodes.length]
                .nodeType
            } catch (e) {
              I = {
                apply: E.length ? function (e, t) {
                  j.apply(e, P.call(t))
                } : function (e, t) {
                  for (var n = e.length, r = 0; e[n++] = t[r++];);
                  e.length = n - 1
                }
              }
            }

            function se(e, t, r, i) {
              var o, s, c, u, f, p, v, y = t && t.ownerDocument,
                w = t ? t.nodeType : 9;
              if (r = r || [], "string" != typeof e || !e || 1 !== w && 9 !== w && 11 !==
                w) return r;
              if (!i && (d(t), t = t || h, g)) {
                if (11 !== w && (f = Z.exec(e)))
                  if (o = f[1]) {
                    if (9 === w) {
                      if (!(c = t.getElementById(o))) return r;
                      if (c.id === o) return r.push(c), r
                    } else if (y && (c = y.getElementById(o)) && b(t, c) && c.id === o)
                      return r.push(c), r
                  } else {
                    if (f[2]) return I.apply(r, t.getElementsByTagName(e)), r;
                    if ((o = f[3]) && n.getElementsByClassName && t
                      .getElementsByClassName) return I.apply(r, t.getElementsByClassName(
                      o)), r
                  } if (n.qsa && !A[e + " "] && (!m || !m.test(e)) && (1 !== w ||
                    "object" !== t.nodeName.toLowerCase())) {
                  if (v = e, y = t, 1 === w && (G.test(e) || $.test(e))) {
                    for ((y = ee.test(e) && ve(t.parentNode) || t) === t && n.scope || ((
                          u = t.getAttribute("id")) ? u = u.replace(re, ie) : t
                        .setAttribute("id", u = x)), s = (p = a(e)).length; s--;) p[s] = (
                      u ? "#" + u : ":scope") + " " + be(p[s]);
                    v = p.join(",")
                  }
                  try {
                    return I.apply(r, y.querySelectorAll(v)), r
                  } catch (t) {
                    A(e, !0)
                  } finally {
                    u === x && t.removeAttribute("id")
                  }
                }
              }
              return l(e.replace(_, "$1"), t, r, i)
            }

            function le() {
              var e = [];
              return function t(n, i) {
                return e.push(n + " ") > r.cacheLength && delete t[e.shift()], t[n +
                  " "] = i
              }
            }

            function ce(e) {
              return e[x] = !0, e
            }

            function ue(e) {
              var t = h.createElement("fieldset");
              try {
                return !!e(t)
              } catch (e) {
                return !1
              } finally {
                t.parentNode && t.parentNode.removeChild(t), t = null
              }
            }

            function fe(e, t) {
              for (var n = e.split("|"), i = n.length; i--;) r.attrHandle[n[i]] = t
            }

            function de(e, t) {
              var n = t && e,
                r = n && 1 === e.nodeType && 1 === t.nodeType && e.sourceIndex - t
                .sourceIndex;
              if (r) return r;
              if (n)
                for (; n = n.nextSibling;)
                  if (n === t) return -1;
              return e ? 1 : -1
            }

            function he(e) {
              return function (t) {
                return "input" === t.nodeName.toLowerCase() && t.type === e
              }
            }

            function pe(e) {
              return function (t) {
                var n = t.nodeName.toLowerCase();
                return ("input" === n || "button" === n) && t.type === e
              }
            }

            function ge(e) {
              return function (t) {
                return "form" in t ? t.parentNode && !1 === t.disabled ? "label" in t ?
                  "label" in t.parentNode ? t.parentNode.disabled === e : t.disabled ===
                  e : t.isDisabled === e || t.isDisabled !== !e && ae(t) === e : t
                  .disabled === e : "label" in t && t.disabled === e
              }
            }

            function me(e) {
              return ce((function (t) {
                return t = +t, ce((function (n, r) {
                  for (var i, o = e([], n.length, t), a = o.length; a--;) n[
                    i = o[a]] && (n[i] = !(r[i] = n[i]))
                }))
              }))
            }

            function ve(e) {
              return e && void 0 !== e.getElementsByTagName && e
            }
            for (t in n = se.support = {}, o = se.isXML = function (e) {
                var t = e && e.namespaceURI,
                  n = e && (e.ownerDocument || e).documentElement;
                return !V.test(t || n && n.nodeName || "HTML")
              }, d = se.setDocument = function (e) {
                var t, i, a = e ? e.ownerDocument || e : w;
                return a != h && 9 === a.nodeType && a.documentElement ? (p = (h = a)
                  .documentElement, g = !o(h), w != h && (i = h.defaultView) && i
                  .top !== i && (i.addEventListener ? i.addEventListener("unload", oe, !
                    1) : i.attachEvent && i.attachEvent("onunload", oe)), n.scope = ue((
                    function (e) {
                      return p.appendChild(e).appendChild(h.createElement("div")),
                        void 0 !== e.querySelectorAll && !e.querySelectorAll(
                          ":scope fieldset div").length
                    })), n.attributes = ue((function (e) {
                    return e.className = "i", !e.getAttribute("className")
                  })), n.getElementsByTagName = ue((function (e) {
                    return e.appendChild(h.createComment("")), !e
                      .getElementsByTagName("*").length
                  })), n.getElementsByClassName = Q.test(h.getElementsByClassName), n
                  .getById = ue((function (e) {
                    return p.appendChild(e).id = x, !h.getElementsByName || !h
                      .getElementsByName(x).length
                  })), n.getById ? (r.filter.ID = function (e) {
                    var t = e.replace(te, ne);
                    return function (e) {
                      return e.getAttribute("id") === t
                    }
                  }, r.find.ID = function (e, t) {
                    if (void 0 !== t.getElementById && g) {
                      var n = t.getElementById(e);
                      return n ? [n] : []
                    }
                  }) : (r.filter.ID = function (e) {
                    var t = e.replace(te, ne);
                    return function (e) {
                      var n = void 0 !== e.getAttributeNode && e.getAttributeNode(
                        "id");
                      return n && n.value === t
                    }
                  }, r.find.ID = function (e, t) {
                    if (void 0 !== t.getElementById && g) {
                      var n, r, i, o = t.getElementById(e);
                      if (o) {
                        if ((n = o.getAttributeNode("id")) && n.value === e) return [
                          o];
                        for (i = t.getElementsByName(e), r = 0; o = i[r++];)
                          if ((n = o.getAttributeNode("id")) && n.value === e)
                          return [o]
                      }
                      return []
                    }
                  }), r.find.TAG = n.getElementsByTagName ? function (e, t) {
                    return void 0 !== t.getElementsByTagName ? t.getElementsByTagName(
                      e) : n.qsa ? t.querySelectorAll(e) : void 0
                  } : function (e, t) {
                    var n, r = [],
                      i = 0,
                      o = t.getElementsByTagName(e);
                    if ("*" === e) {
                      for (; n = o[i++];) 1 === n.nodeType && r.push(n);
                      return r
                    }
                    return o
                  }, r.find.CLASS = n.getElementsByClassName && function (e, t) {
                    if (void 0 !== t.getElementsByClassName && g) return t
                      .getElementsByClassName(e)
                  }, v = [], m = [], (n.qsa = Q.test(h.querySelectorAll)) && (ue((
                    function (e) {
                      var t;
                      p.appendChild(e).innerHTML = "<a id='" + x +
                        "'></a><select id='" + x +
                        "-\r\\' msallowcapture=''><option selected=''></option></select>",
                        e.querySelectorAll("[msallowcapture^='']").length && m.push(
                          "[*^$]=[\\x20\\t\\r\\n\\f]*(?:''|\"\")"), e
                        .querySelectorAll("[selected]").length || m.push(
                          "\\[[\\x20\\t\\r\\n\\f]*(?:value|" + q + ")"), e
                        .querySelectorAll("[id~=" + x + "-]").length || m.push(
                        "~="), (t = h.createElement("input")).setAttribute("name",
                          ""), e.appendChild(t), e.querySelectorAll("[name='']")
                        .length || m.push(
                          "\\[[\\x20\\t\\r\\n\\f]*name[\\x20\\t\\r\\n\\f]*=[\\x20\\t\\r\\n\\f]*(?:''|\"\")"
                          ), e.querySelectorAll(":checked").length || m.push(
                          ":checked"), e.querySelectorAll("a#" + x + "+*").length ||
                        m.push(".#.+[+~]"), m.push(
                          "[\\r\\n\\f]")
                    })), ue((function (e) {
                    e.innerHTML =
                      "<a href='' disabled='disabled'></a><select disabled='disabled'><option/></select>";
                    var t = h.createElement("input");
                    t.setAttribute("type", "hidden"), e.appendChild(t)
                      .setAttribute("name", "D"), e.querySelectorAll("[name=d]")
                      .length && m.push("name[\\x20\\t\\r\\n\\f]*[*^$|!~]?="),
                      2 !== e.querySelectorAll(":enabled").length && m.push(
                        ":enabled", ":disabled"), p.appendChild(e).disabled = !0,
                      2 !== e.querySelectorAll(":disabled").length && m.push(
                        ":enabled", ":disabled"), e.querySelectorAll("*,:x"), m
                      .push(",.*:")
                  }))), (n.matchesSelector = Q.test(y = p.matches || p
                    .webkitMatchesSelector || p.mozMatchesSelector || p
                    .oMatchesSelector || p.msMatchesSelector)) && ue((function (e) {
                    n.disconnectedMatch = y.call(e, "*"), y.call(e, "[s!='']:x"), v
                      .push("!=", B)
                  })), m = m.length && new RegExp(m.join("|")), v = v.length &&
                  new RegExp(v.join("|")), t = Q.test(p.compareDocumentPosition), b =
                  t || Q.test(p.contains) ? function (e, t) {
                    var n = 9 === e.nodeType ? e.documentElement : e,
                      r = t && t.parentNode;
                    return e === r || !(!r || 1 !== r.nodeType || !(n.contains ? n
                      .contains(r) : e.compareDocumentPosition && 16 & e
                      .compareDocumentPosition(r)))
                  } : function (e, t) {
                    if (t)
                      for (; t = t.parentNode;)
                        if (t === e) return !0;
                    return !1
                  }, D = t ? function (e, t) {
                    if (e === t) return f = !0, 0;
                    var r = !e.compareDocumentPosition - !t.compareDocumentPosition;
                    return r || (1 & (r = (e.ownerDocument || e) == (t.ownerDocument ||
                        t) ? e.compareDocumentPosition(t) : 1) || !n.sortDetached && t
                      .compareDocumentPosition(e) === r ? e == h || e.ownerDocument ==
                      w && b(w, e) ? -1 : t == h || t.ownerDocument == w && b(w, t) ?
                      1 : u ? O(u, e) - O(u, t) : 0 : 4 & r ? -1 : 1)
                  } : function (e, t) {
                    if (e === t) return f = !0, 0;
                    var n, r = 0,
                      i = e.parentNode,
                      o = t.parentNode,
                      a = [e],
                      s = [t];
                    if (!i || !o) return e == h ? -1 : t == h ? 1 : i ? -1 : o ? 1 : u ?
                      O(u, e) - O(u, t) : 0;
                    if (i === o) return de(e, t);
                    for (n = e; n = n.parentNode;) a.unshift(n);
                    for (n = t; n = n.parentNode;) s.unshift(n);
                    for (; a[r] === s[r];) r++;
                    return r ? de(a[r], s[r]) : a[r] == w ? -1 : s[r] == w ? 1 : 0
                  }, h) : h
              }, se.matches = function (e, t) {
                return se(e, null, null, t)
              }, se.matchesSelector = function (e, t) {
                if (d(e), n.matchesSelector && g && !A[t + " "] && (!v || !v.test(t)) && (
                    !m || !m.test(t))) try {
                  var r = y.call(e, t);
                  if (r || n.disconnectedMatch || e.document && 11 !== e.document
                    .nodeType) return r
                } catch (e) {
                  A(t, !0)
                }
                return se(t, h, null, [e]).length > 0
              }, se.contains = function (e, t) {
                return (e.ownerDocument || e) != h && d(e), b(e, t)
              }, se.attr = function (e, t) {
                (e.ownerDocument || e) != h && d(e);
                var i = r.attrHandle[t.toLowerCase()],
                  o = i && N.call(r.attrHandle, t.toLowerCase()) ? i(e, t, !g) : void 0;
                return void 0 !== o ? o : n.attributes || !g ? e.getAttribute(t) : (o = e
                  .getAttributeNode(t)) && o.specified ? o.value : null
              }, se.escape = function (e) {
                return (e + "").replace(re, ie)
              }, se.error = function (e) {
                throw new Error("Syntax error, unrecognized expression: " + e)
              }, se.uniqueSort = function (e) {
                var t, r = [],
                  i = 0,
                  o = 0;
                if (f = !n.detectDuplicates, u = !n.sortStable && e.slice(0), e.sort(D),
                  f) {
                  for (; t = e[o++];) t === e[o] && (i = r.push(o));
                  for (; i--;) e.splice(r[i], 1)
                }
                return u = null, e
              }, i = se.getText = function (e) {
                var t, n = "",
                  r = 0,
                  o = e.nodeType;
                if (o) {
                  if (1 === o || 9 === o || 11 === o) {
                    if ("string" == typeof e.textContent) return e.textContent;
                    for (e = e.firstChild; e; e = e.nextSibling) n += i(e)
                  } else if (3 === o || 4 === o) return e.nodeValue
                } else
                  for (; t = e[r++];) n += i(t);
                return n
              }, r = se.selectors = {
                cacheLength: 50,
                createPseudo: ce,
                match: z,
                attrHandle: {},
                find: {},
                relative: {
                  ">": {
                    dir: "parentNode",
                    first: !0
                  },
                  " ": {
                    dir: "parentNode"
                  },
                  "+": {
                    dir: "previousSibling",
                    first: !0
                  },
                  "~": {
                    dir: "previousSibling"
                  }
                },
                preFilter: {
                  ATTR: function (e) {
                    return e[1] = e[1].replace(te, ne), e[3] = (e[3] || e[4] || e[5] ||
                        "").replace(te, ne), "~=" === e[2] && (e[3] = " " + e[3] + " "),
                      e.slice(0, 4)
                  },
                  CHILD: function (e) {
                    return e[1] = e[1].toLowerCase(), "nth" === e[1].slice(0, 3) ? (e[
                      3] || se.error(e[0]), e[4] = +(e[4] ? e[5] + (e[6] || 1) : 2 * (
                        "even" === e[3] || "odd" === e[3])), e[5] = +(e[7] + e[8] ||
                        "odd" === e[3])) : e[3] && se.error(e[0]), e
                  },
                  PSEUDO: function (e) {
                    var t, n = !e[6] && e[2];
                    return z.CHILD.test(e[0]) ? null : (e[3] ? e[2] = e[4] || e[5] ||
                      "" : n && U.test(n) && (t = a(n, !0)) && (t = n.indexOf(")", n
                        .length - t) - n.length) && (e[0] = e[0].slice(0, t), e[2] = n
                        .slice(0, t)), e.slice(0, 3))
                  }
                },
                filter: {
                  TAG: function (e) {
                    var t = e.replace(te, ne).toLowerCase();
                    return "*" === e ? function () {
                      return !0
                    } : function (e) {
                      return e.nodeName && e.nodeName.toLowerCase() === t
                    }
                  },
                  CLASS: function (e) {
                    var t = M[e + " "];
                    return t || (t = new RegExp("(^|[\\x20\\t\\r\\n\\f])" + e + "(" +
                      R + "|$)")) && M(e, (function (e) {
                      return t.test("string" == typeof e.className && e
                        .className || void 0 !== e.getAttribute && e
                        .getAttribute("class") || "")
                    }))
                  },
                  ATTR: function (e, t, n) {
                    return function (r) {
                      var i = se.attr(r, e);
                      return null == i ? "!=" === t : !t || (i += "", "=" === t ?
                        i === n : "!=" === t ? i !== n : "^=" === t ? n && 0 === i
                        .indexOf(n) : "*=" === t ? n && i.indexOf(n) > -1 : "$=" ===
                        t ? n && i.slice(-n.length) === n : "~=" === t ? (" " + i
                          .replace(W, " ") + " ").indexOf(n) > -1 : "|=" === t && (
                          i === n || i.slice(0, n.length + 1) === n + "-"))
                    }
                  },
                  CHILD: function (e, t, n, r, i) {
                    var o = "nth" !== e.slice(0, 3),
                      a = "last" !== e.slice(-4),
                      s = "of-type" === t;
                    return 1 === r && 0 === i ? function (e) {
                      return !!e.parentNode
                    } : function (t, n, l) {
                      var c, u, f, d, h, p, g = o !== a ? "nextSibling" :
                        "previousSibling",
                        m = t.parentNode,
                        v = s && t.nodeName.toLowerCase(),
                        y = !l && !s,
                        b = !1;
                      if (m) {
                        if (o) {
                          for (; g;) {
                            for (d = t; d = d[g];)
                              if (s ? d.nodeName.toLowerCase() === v : 1 === d
                                .nodeType) return !1;
                            p = g = "only" === e && !p && "nextSibling"
                          }
                          return !0
                        }
                        if (p = [a ? m.firstChild : m.lastChild], a && y) {
                          for (b = (h = (c = (u = (f = (d = m)[x] || (d[x] = {}))[d
                                .uniqueID] || (f[d.uniqueID] = {}))[e] || [])[0] ===
                              k && c[1]) && c[2], d = h && m.childNodes[h]; d = ++h &&
                            d && d[g] || (b = h = 0) || p.pop();)
                            if (1 === d.nodeType && ++b && d === t) {
                              u[e] = [k, h, b];
                              break
                            }
                        } else if (y && (b = h = (c = (u = (f = (d = t)[x] || (d[
                          x] = {}))[d.uniqueID] || (f[d.uniqueID] = {}))[e] || [])[
                            0] === k && c[1]), !1 === b)
                          for (;
                            (d = ++h && d && d[g] || (b = h = 0) || p.pop()) && ((s ?
                                d.nodeName.toLowerCase() !== v : 1 !== d.nodeType) ||
                              !++b || (y && ((u = (f = d[x] || (d[x] = {}))[d
                                  .uniqueID] || (f[d.uniqueID] = {}))[e] = [k, b]),
                                d !== t)););
                        return (b -= i) === r || b % r == 0 && b / r >= 0
                      }
                    }
                  },
                  PSEUDO: function (e, t) {
                    var n, i = r.pseudos[e] || r.setFilters[e.toLowerCase()] || se
                      .error("unsupported pseudo: " + e);
                    return i[x] ? i(t) : i.length > 1 ? (n = [e, e, "", t], r.setFilters
                      .hasOwnProperty(e.toLowerCase()) ? ce((function (e, n) {
                        for (var r, o = i(e, t), a = o.length; a--;) e[r = O(e, o[
                          a])] = !(n[r] = o[a])
                      })) : function (e) {
                        return i(e, 0, n)
                      }) : i
                  }
                },
                pseudos: {
                  not: ce((function (e) {
                    var t = [],
                      n = [],
                      r = s(e.replace(_, "$1"));
                    return r[x] ? ce((function (e, t, n, i) {
                      for (var o, a = r(e, null, i, []), s = e.length; s--;)(
                        o = a[s]) && (e[s] = !(t[s] = o))
                    })) : function (e, i, o) {
                      return t[0] = e, r(t, null, o, n), t[0] = null, !n.pop()
                    }
                  })),
                  has: ce((function (e) {
                    return function (t) {
                      return se(e, t).length > 0
                    }
                  })),
                  contains: ce((function (e) {
                    return e = e.replace(te, ne),
                      function (t) {
                        return (t.textContent || i(t)).indexOf(e) > -1
                      }
                  })),
                  lang: ce((function (e) {
                    return Y.test(e || "") || se.error("unsupported lang: " + e),
                      e = e.replace(te, ne).toLowerCase(),
                      function (t) {
                        var n;
                        do {
                          if (n = g ? t.lang : t.getAttribute("xml:lang") || t
                            .getAttribute("lang")) return (n = n.toLowerCase()) ===
                            e || 0 === n.indexOf(e + "-")
                        } while ((t = t.parentNode) && 1 === t.nodeType);
                        return !1
                      }
                  })),
                  target: function (t) {
                    var n = e.location && e.location.hash;
                    return n && n.slice(1) === t.id
                  },
                  root: function (e) {
                    return e === p
                  },
                  focus: function (e) {
                    return e === h.activeElement && (!h.hasFocus || h.hasFocus()) && !!(
                      e.type || e.href || ~e.tabIndex)
                  },
                  enabled: ge(!1),
                  disabled: ge(!0),
                  checked: function (e) {
                    var t = e.nodeName.toLowerCase();
                    return "input" === t && !!e.checked || "option" === t && !!e
                      .selected
                  },
                  selected: function (e) {
                    return e.parentNode && e.parentNode.selectedIndex, !0 === e.selected
                  },
                  empty: function (e) {
                    for (e = e.firstChild; e; e = e.nextSibling)
                      if (e.nodeType < 6) return !1;
                    return !0
                  },
                  parent: function (e) {
                    return !r.pseudos.empty(e)
                  },
                  header: function (e) {
                    return K.test(e.nodeName)
                  },
                  input: function (e) {
                    return J.test(e.nodeName)
                  },
                  button: function (e) {
                    var t = e.nodeName.toLowerCase();
                    return "input" === t && "button" === e.type || "button" === t
                  },
                  text: function (e) {
                    var t;
                    return "input" === e.nodeName.toLowerCase() && "text" === e.type &&
                      (null == (t = e.getAttribute("type")) || "text" === t
                      .toLowerCase())
                  },
                  first: me((function () {
                    return [0]
                  })),
                  last: me((function (e, t) {
                    return [t - 1]
                  })),
                  eq: me((function (e, t, n) {
                    return [n < 0 ? n + t : n]
                  })),
                  even: me((function (e, t) {
                    for (var n = 0; n < t; n += 2) e.push(n);
                    return e
                  })),
                  odd: me((function (e, t) {
                    for (var n = 1; n < t; n += 2) e.push(n);
                    return e
                  })),
                  lt: me((function (e, t, n) {
                    for (var r = n < 0 ? n + t : n > t ? t : n; --r >= 0;) e.push(
                    r);
                    return e
                  })),
                  gt: me((function (e, t, n) {
                    for (var r = n < 0 ? n + t : n; ++r < t;) e.push(r);
                    return e
                  }))
                }
              }, r.pseudos.nth = r.pseudos.eq, {
                radio: !0,
                checkbox: !0,
                file: !0,
                password: !0,
                image: !0
              }) r.pseudos[t] = he(t);
            for (t in {
                submit: !0,
                reset: !0
              }) r.pseudos[t] = pe(t);

            function ye() {}

            function be(e) {
              for (var t = 0, n = e.length, r = ""; t < n; t++) r += e[t].value;
              return r
            }

            function xe(e, t, n) {
              var r = t.dir,
                i = t.next,
                o = i || r,
                a = n && "parentNode" === o,
                s = T++;
              return t.first ? function (t, n, i) {
                for (; t = t[r];)
                  if (1 === t.nodeType || a) return e(t, n, i);
                return !1
              } : function (t, n, l) {
                var c, u, f, d = [k, s];
                if (l) {
                  for (; t = t[r];)
                    if ((1 === t.nodeType || a) && e(t, n, l)) return !0
                } else
                  for (; t = t[r];)
                    if (1 === t.nodeType || a)
                      if (u = (f = t[x] || (t[x] = {}))[t.uniqueID] || (f[t
                        .uniqueID] = {}), i && i === t.nodeName.toLowerCase()) t = t[
                        r] || t;
                      else {
                        if ((c = u[o]) && c[0] === k && c[1] === s) return d[2] = c[2];
                        if (u[o] = d, d[2] = e(t, n, l)) return !0
                      } return !1
              }
            }

            function we(e) {
              return e.length > 1 ? function (t, n, r) {
                for (var i = e.length; i--;)
                  if (!e[i](t, n, r)) return !1;
                return !0
              } : e[0]
            }

            function ke(e, t, n, r, i) {
              for (var o, a = [], s = 0, l = e.length, c = null != t; s < l; s++)(o = e[
                s]) && (n && !n(o, r, i) || (a.push(o), c && t.push(s)));
              return a
            }

            function Te(e, t, n, r, i, o) {
              return r && !r[x] && (r = Te(r)), i && !i[x] && (i = Te(i, o)), ce((
                function (o, a, s, l) {
                  var c, u, f, d = [],
                    h = [],
                    p = a.length,
                    g = o || function (e, t, n) {
                      for (var r = 0, i = t.length; r < i; r++) se(e, t[r], n);
                      return n
                    }(t || "*", s.nodeType ? [s] : s, []),
                    m = !e || !o && t ? g : ke(g, d, e, s, l),
                    v = n ? i || (o ? e : p || r) ? [] : a : m;
                  if (n && n(m, v, s, l), r)
                    for (c = ke(v, h), r(c, [], s, l), u = c.length; u--;)(f = c[
                      u]) && (v[h[u]] = !(m[h[u]] = f));
                  if (o) {
                    if (i || e) {
                      if (i) {
                        for (c = [], u = v.length; u--;)(f = v[u]) && c.push(m[u] =
                        f);
                        i(null, v = [], c, l)
                      }
                      for (u = v.length; u--;)(f = v[u]) && (c = i ? O(o, f) : d[u]) >
                        -1 && (o[c] = !(a[c] = f))
                    }
                  } else v = ke(v === a ? v.splice(p, v.length) : v), i ? i(null, a,
                    v, l) : I.apply(a, v)
                }))
            }

            function Me(e) {
              for (var t, n, i, o = e.length, a = r.relative[e[0].type], s = a || r
                  .relative[" "], l = a ? 1 : 0, u = xe((function (e) {
                    return e === t
                  }), s, !0), f = xe((function (e) {
                    return O(t, e) > -1
                  }), s, !0), d = [function (e, n, r) {
                    var i = !a && (r || n !== c) || ((t = n).nodeType ? u(e, n, r) : f(
                      e, n, r));
                    return t = null, i
                  }]; l < o; l++)
                if (n = r.relative[e[l].type]) d = [xe(we(d), n)];
                else {
                  if ((n = r.filter[e[l].type].apply(null, e[l].matches))[x]) {
                    for (i = ++l; i < o && !r.relative[e[i].type]; i++);
                    return Te(l > 1 && we(d), l > 1 && be(e.slice(0, l - 1).concat({
                      value: " " === e[l - 2].type ? "*" : ""
                    })).replace(_, "$1"), n, l < i && Me(e.slice(l, i)), i < o && Me(
                      e = e.slice(i)), i < o && be(e))
                  }
                  d.push(n)
                } return we(d)
            }
            return ye.prototype = r.filters = r.pseudos, r.setFilters = new ye, a = se
              .tokenize = function (e, t) {
                var n, i, o, a, s, l, c, u = S[e + " "];
                if (u) return t ? 0 : u.slice(0);
                for (s = e, l = [], c = r.preFilter; s;) {
                  for (a in n && !(i = X.exec(s)) || (i && (s = s.slice(i[0].length) ||
                      s), l.push(o = [])), n = !1, (i = $.exec(s)) && (n = i.shift(), o
                      .push({
                        value: n,
                        type: i[0].replace(_, " ")
                      }), s = s.slice(n.length)), r.filter) !(i = z[a].exec(s)) || c[a] &&
                    !(i = c[a](i)) || (n = i.shift(), o.push({
                      value: n,
                      type: a,
                      matches: i
                    }), s = s.slice(n.length));
                  if (!n) break
                }
                return t ? s.length : s ? se.error(e) : S(e, l).slice(0)
              }, s = se.compile = function (e, t) {
                var n, i = [],
                  o = [],
                  s = C[e + " "];
                if (!s) {
                  for (t || (t = a(e)), n = t.length; n--;)(s = Me(t[n]))[x] ? i.push(s) :
                    o.push(s);
                  s = C(e, function (e, t) {
                    var n = t.length > 0,
                      i = e.length > 0,
                      o = function (o, a, s, l, u) {
                        var f, p, m, v = 0,
                          y = "0",
                          b = o && [],
                          x = [],
                          w = c,
                          T = o || i && r.find.TAG("*", u),
                          M = k += null == w ? 1 : Math.random() || .1,
                          S = T.length;
                        for (u && (c = a == h || a || u); y !== S && null != (f = T[
                            y]); y++) {
                          if (i && f) {
                            for (p = 0, a || f.ownerDocument == h || (d(f), s = !
                              g); m = e[p++];)
                              if (m(f, a || h, s)) {
                                l.push(f);
                                break
                              } u && (k = M)
                          }
                          n && ((f = !m && f) && v--, o && b.push(f))
                        }
                        if (v += y, n && y !== v) {
                          for (p = 0; m = t[p++];) m(b, x, a, s);
                          if (o) {
                            if (v > 0)
                              for (; y--;) b[y] || x[y] || (x[y] = L.call(l));
                            x = ke(x)
                          }
                          I.apply(l, x), u && !o && x.length > 0 && v + t.length >
                            1 && se.uniqueSort(l)
                        }
                        return u && (k = M, c = w), b
                      };
                    return n ? ce(o) : o
                  }(o, i)), s.selector = e
                }
                return s
              }, l = se.select = function (e, t, n, i) {
                var o, l, c, u, f, d = "function" == typeof e && e,
                  h = !i && a(e = d.selector || e);
                if (n = n || [], 1 === h.length) {
                  if ((l = h[0] = h[0].slice(0)).length > 2 && "ID" === (c = l[0]).type &&
                    9 === t.nodeType && g && r.relative[l[1].type]) {
                    if (!(t = (r.find.ID(c.matches[0].replace(te, ne), t) || [])[0]))
                      return n;
                    d && (t = t.parentNode), e = e.slice(l.shift().value.length)
                  }
                  for (o = z.needsContext.test(e) ? 0 : l.length; o-- && (c = l[o], !r
                      .relative[u = c.type]);)
                    if ((f = r.find[u]) && (i = f(c.matches[0].replace(te, ne), ee.test(l[
                        0].type) && ve(t.parentNode) || t))) {
                      if (l.splice(o, 1), !(e = i.length && be(l))) return I.apply(n, i),
                        n;
                      break
                    }
                }
                return (d || s(e, h))(i, t, !g, n, !t || ee.test(e) && ve(t.parentNode) ||
                  t), n
              }, n.sortStable = x.split("").sort(D).join("") === x, n.detectDuplicates = !
              !f, d(), n.sortDetached = ue((function (e) {
                return 1 & e.compareDocumentPosition(h.createElement("fieldset"))
              })), ue((function (e) {
                return e.innerHTML = "<a href='#'></a>", "#" === e.firstChild
                  .getAttribute("href")
              })) || fe("type|href|height|width", (function (e, t, n) {
                if (!n) return e.getAttribute(t, "type" === t.toLowerCase() ? 1 : 2)
              })), n.attributes && ue((function (e) {
                return e.innerHTML = "<input/>", e.firstChild.setAttribute("value",
                  ""), "" === e.firstChild.getAttribute("value")
              })) || fe("value", (function (e, t, n) {
                if (!n && "input" === e.nodeName.toLowerCase()) return e.defaultValue
              })), ue((function (e) {
                return null == e.getAttribute("disabled")
              })) || fe(q, (function (e, t, n) {
                var r;
                if (!n) return !0 === e[t] ? t.toLowerCase() : (r = e
                  .getAttributeNode(t)) && r.specified ? r.value : null
              })), se
          }(r);
          M.find = C, M.expr = C.selectors, M.expr[":"] = M.expr.pseudos, M.uniqueSort = M
            .unique = C.uniqueSort, M.text = C.getText, M.isXMLDoc = C.isXML, M.contains = C
            .contains, M.escapeSelector = C.escape;
          var A = function (e, t, n) {
              for (var r = [], i = void 0 !== n;
                (e = e[t]) && 9 !== e.nodeType;)
                if (1 === e.nodeType) {
                  if (i && M(e).is(n)) break;
                  r.push(e)
                } return r
            },
            D = function (e, t) {
              for (var n = []; e; e = e.nextSibling) 1 === e.nodeType && e !== t && n.push(
                e);
              return n
            },
            N = M.expr.match.needsContext;

          function E(e, t) {
            return e.nodeName && e.nodeName.toLowerCase() === t.toLowerCase()
          }
          var L = /^<([a-z][^\/\0>:\x20\t\r\n\f]*)[\x20\t\r\n\f]*\/?>(?:<\/\1>|)$/i;

          function j(e, t, n) {
            return v(t) ? M.grep(e, (function (e, r) {
              return !!t.call(e, r, e) !== n
            })) : t.nodeType ? M.grep(e, (function (e) {
              return e === t !== n
            })) : "string" != typeof t ? M.grep(e, (function (e) {
              return u.call(t, e) > -1 !== n
            })) : M.filter(t, e, n)
          }
          M.filter = function (e, t, n) {
            var r = t[0];
            return n && (e = ":not(" + e + ")"), 1 === t.length && 1 === r.nodeType ? M
              .find.matchesSelector(r, e) ? [r] : [] : M.find.matches(e, M.grep(t, (
                function (e) {
                  return 1 === e.nodeType
                })))
          }, M.fn.extend({
            find: function (e) {
              var t, n, r = this.length,
                i = this;
              if ("string" != typeof e) return this.pushStack(M(e).filter((
            function () {
                for (t = 0; t < r; t++)
                  if (M.contains(i[t], this)) return !0
              })));
              for (n = this.pushStack([]), t = 0; t < r; t++) M.find(e, i[t], n);
              return r > 1 ? M.uniqueSort(n) : n
            },
            filter: function (e) {
              return this.pushStack(j(this, e || [], !1))
            },
            not: function (e) {
              return this.pushStack(j(this, e || [], !0))
            },
            is: function (e) {
              return !!j(this, "string" == typeof e && N.test(e) ? M(e) : e || [], !1)
                .length
            }
          });
          var I, P = /^(?:\s*(<[\w\W]+>)[^>]*|#([\w-]+))$/;
          (M.fn.init = function (e, t, n) {
            var r, i;
            if (!e) return this;
            if (n = n || I, "string" == typeof e) {
              if (!(r = "<" === e[0] && ">" === e[e.length - 1] && e.length >= 3 ? [null,
                  e, null
                ] : P.exec(e)) || !r[1] && t) return !t || t.jquery ? (t || n).find(e) :
                this.constructor(t).find(e);
              if (r[1]) {
                if (t = t instanceof M ? t[0] : t, M.merge(this, M.parseHTML(r[1], t && t
                    .nodeType ? t.ownerDocument || t : b, !0)), L.test(r[1]) && M
                  .isPlainObject(t))
                  for (r in t) v(this[r]) ? this[r](t[r]) : this.attr(r, t[r]);
                return this
              }
              return (i = b.getElementById(r[2])) && (this[0] = i, this.length = 1), this
            }
            return e.nodeType ? (this[0] = e, this.length = 1, this) : v(e) ? void 0 !== n
              .ready ? n.ready(e) : e(M) : M.makeArray(e, this)
          }).prototype = M.fn, I = M(b);
          var O = /^(?:parents|prev(?:Until|All))/,
            q = {
              children: !0,
              contents: !0,
              next: !0,
              prev: !0
            };

          function R(e, t) {
            for (;
              (e = e[t]) && 1 !== e.nodeType;);
            return e
          }
          M.fn.extend({
            has: function (e) {
              var t = M(e, this),
                n = t.length;
              return this.filter((function () {
                for (var e = 0; e < n; e++)
                  if (M.contains(this, t[e])) return !0
              }))
            },
            closest: function (e, t) {
              var n, r = 0,
                i = this.length,
                o = [],
                a = "string" != typeof e && M(e);
              if (!N.test(e))
                for (; r < i; r++)
                  for (n = this[r]; n && n !== t; n = n.parentNode)
                    if (n.nodeType < 11 && (a ? a.index(n) > -1 : 1 === n.nodeType &&
                        M.find.matchesSelector(n, e))) {
                      o.push(n);
                      break
                    } return this.pushStack(o.length > 1 ? M.uniqueSort(o) : o)
            },
            index: function (e) {
              return e ? "string" == typeof e ? u.call(M(e), this[0]) : u.call(this, e
                  .jquery ? e[0] : e) : this[0] && this[0].parentNode ? this.first()
                .prevAll().length : -1
            },
            add: function (e, t) {
              return this.pushStack(M.uniqueSort(M.merge(this.get(), M(e, t))))
            },
            addBack: function (e) {
              return this.add(null == e ? this.prevObject : this.prevObject.filter(e))
            }
          }), M.each({
            parent: function (e) {
              var t = e.parentNode;
              return t && 11 !== t.nodeType ? t : null
            },
            parents: function (e) {
              return A(e, "parentNode")
            },
            parentsUntil: function (e, t, n) {
              return A(e, "parentNode", n)
            },
            next: function (e) {
              return R(e, "nextSibling")
            },
            prev: function (e) {
              return R(e, "previousSibling")
            },
            nextAll: function (e) {
              return A(e, "nextSibling")
            },
            prevAll: function (e) {
              return A(e, "previousSibling")
            },
            nextUntil: function (e, t, n) {
              return A(e, "nextSibling", n)
            },
            prevUntil: function (e, t, n) {
              return A(e, "previousSibling", n)
            },
            siblings: function (e) {
              return D((e.parentNode || {}).firstChild, e)
            },
            children: function (e) {
              return D(e.firstChild)
            },
            contents: function (e) {
              return null != e.contentDocument && a(e.contentDocument) ? e
                .contentDocument : (E(e, "template") && (e = e.content || e), M.merge(
                  [], e.childNodes))
            }
          }, (function (e, t) {
            M.fn[e] = function (n, r) {
              var i = M.map(this, t, n);
              return "Until" !== e.slice(-5) && (r = n), r && "string" ==
                typeof r && (i = M.filter(r, i)), this.length > 1 && (q[e] || M
                  .uniqueSort(i), O.test(e) && i.reverse()), this.pushStack(i)
            }
          }));
          var F = /[^\x20\t\r\n\f]+/g;

          function H(e) {
            return e
          }

          function B(e) {
            throw e
          }

          function W(e, t, n, r) {
            var i;
            try {
              e && v(i = e.promise) ? i.call(e).done(t).fail(n) : e && v(i = e.then) ? i
                .call(e, t, n) : t.apply(void 0, [e].slice(r))
            } catch (e) {
              n.apply(void 0, [e])
            }
          }
          M.Callbacks = function (e) {
            e = "string" == typeof e ? function (e) {
              var t = {};
              return M.each(e.match(F) || [], (function (e, n) {
                t[n] = !0
              })), t
            }(e) : M.extend({}, e);
            var t, n, r, i, o = [],
              a = [],
              s = -1,
              l = function () {
                for (i = i || e.once, r = t = !0; a.length; s = -1)
                  for (n = a.shift(); ++s < o.length;) !1 === o[s].apply(n[0], n[1]) && e
                    .stopOnFalse && (s = o.length, n = !1);
                e.memory || (n = !1), t = !1, i && (o = n ? [] : "")
              },
              c = {
                add: function () {
                  return o && (n && !t && (s = o.length - 1, a.push(n)), function t(n) {
                    M.each(n, (function (n, r) {
                      v(r) ? e.unique && c.has(r) || o.push(r) : r && r
                        .length && "string" !== k(r) && t(r)
                    }))
                  }(arguments), n && !t && l()), this
                },
                remove: function () {
                  return M.each(arguments, (function (e, t) {
                    for (var n;
                      (n = M.inArray(t, o, n)) > -1;) o.splice(n, 1), n <= s &&
                      s--
                  })), this
                },
                has: function (e) {
                  return e ? M.inArray(e, o) > -1 : o.length > 0
                },
                empty: function () {
                  return o && (o = []), this
                },
                disable: function () {
                  return i = a = [], o = n = "", this
                },
                disabled: function () {
                  return !o
                },
                lock: function () {
                  return i = a = [], n || t || (o = n = ""), this
                },
                locked: function () {
                  return !!i
                },
                fireWith: function (e, n) {
                  return i || (n = [e, (n = n || []).slice ? n.slice() : n], a.push(n),
                    t || l()), this
                },
                fire: function () {
                  return c.fireWith(this, arguments), this
                },
                fired: function () {
                  return !!r
                }
              };
            return c
          }, M.extend({
            Deferred: function (e) {
              var t = [
                  ["notify", "progress", M.Callbacks("memory"), M.Callbacks("memory"),
                    2
                  ],
                  ["resolve", "done", M.Callbacks("once memory"), M.Callbacks(
                    "once memory"), 0, "resolved"],
                  ["reject", "fail", M.Callbacks("once memory"), M.Callbacks(
                    "once memory"), 1, "rejected"]
                ],
                n = "pending",
                i = {
                  state: function () {
                    return n
                  },
                  always: function () {
                    return o.done(arguments).fail(arguments), this
                  },
                  catch: function (e) {
                    return i.then(null, e)
                  },
                  pipe: function () {
                    var e = arguments;
                    return M.Deferred((function (n) {
                      M.each(t, (function (t, r) {
                        var i = v(e[r[4]]) && e[r[4]];
                        o[r[1]]((function () {
                          var e = i && i.apply(this, arguments);
                          e && v(e.promise) ? e.promise()
                            .progress(n.notify).done(n.resolve)
                            .fail(n.reject) : n[r[0] + "With"](
                              this, i ? [e] : arguments)
                        }))
                      })), e = null
                    })).promise()
                  },
                  then: function (e, n, i) {
                    var o = 0;

                    function a(e, t, n, i) {
                      return function () {
                        var s = this,
                          l = arguments,
                          c = function () {
                            var r, c;
                            if (!(e < o)) {
                              if ((r = n.apply(s, l)) === t.promise())
                              throw new TypeError("Thenable self-resolution");
                              c = r && ("object" == typeof r || "function" ==
                                typeof r) && r.then, v(c) ? i ? c.call(r, a(o,
                                t, H, i), a(o, t, B, i)) : (o++, c.call(r, a(o,
                                t, H, i), a(o, t, B, i), a(o, t, H, t
                                .notifyWith))) : (n !== H && (s = void 0, l = [
                                r]), (i || t.resolveWith)(s, l))
                            }
                          },
                          u = i ? c : function () {
                            try {
                              c()
                            } catch (r) {
                              M.Deferred.exceptionHook && M.Deferred
                                .exceptionHook(r, u.stackTrace), e + 1 >= o && (
                                  n !== B && (s = void 0, l = [r]), t.rejectWith(
                                    s, l))
                            }
                          };
                        e ? u() : (M.Deferred.getStackHook && (u.stackTrace = M
                          .Deferred.getStackHook()), r.setTimeout(u))
                      }
                    }
                    return M.Deferred((function (r) {
                      t[0][3].add(a(0, r, v(i) ? i : H, r.notifyWith)), t[1][
                        3].add(a(0, r, v(e) ? e : H)), t[2][3].add(a(0, r,
                        v(n) ? n : B))
                    })).promise()
                  },
                  promise: function (e) {
                    return null != e ? M.extend(e, i) : i
                  }
                },
                o = {};
              return M.each(t, (function (e, r) {
                var a = r[2],
                  s = r[5];
                i[r[1]] = a.add, s && a.add((function () {
                    n = s
                  }), t[3 - e][2].disable, t[3 - e][3].disable, t[0][2].lock,
                  t[0][3].lock), a.add(r[3].fire), o[r[0]] = function () {
                  return o[r[0] + "With"](this === o ? void 0 : this,
                    arguments), this
                }, o[r[0] + "With"] = a.fireWith
              })), i.promise(o), e && e.call(o, o), o
            },
            when: function (e) {
              var t = arguments.length,
                n = t,
                r = Array(n),
                i = s.call(arguments),
                o = M.Deferred(),
                a = function (e) {
                  return function (n) {
                    r[e] = this, i[e] = arguments.length > 1 ? s.call(arguments) :
                      n, --t || o.resolveWith(r, i)
                  }
                };
              if (t <= 1 && (W(e, o.done(a(n)).resolve, o.reject, !t), "pending" === o
                  .state() || v(i[n] && i[n].then))) return o.then();
              for (; n--;) W(i[n], a(n), o.reject);
              return o.promise()
            }
          });
          var _ = /^(Eval|Internal|Range|Reference|Syntax|Type|URI)Error$/;
          M.Deferred.exceptionHook = function (e, t) {
            r.console && r.console.warn && e && _.test(e.name) && r.console.warn(
              "jQuery.Deferred exception: " + e.message, e.stack, t)
          }, M.readyException = function (e) {
            r.setTimeout((function () {
              throw e
            }))
          };
          var X = M.Deferred();

          function $() {
            b.removeEventListener("DOMContentLoaded", $), r.removeEventListener("load", $),
              M.ready()
          }
          M.fn.ready = function (e) {
              return X.then(e).catch((function (e) {
                M.readyException(e)
              })), this
            }, M.extend({
              isReady: !1,
              readyWait: 1,
              ready: function (e) {
                (!0 === e ? --M.readyWait : M.isReady) || (M.isReady = !0, !0 !== e &&
                  --M.readyWait > 0 || X.resolveWith(b, [M]))
              }
            }), M.ready.then = X.then, "complete" === b.readyState || "loading" !== b
            .readyState && !b.documentElement.doScroll ? r.setTimeout(M.ready) : (b
              .addEventListener("DOMContentLoaded", $), r.addEventListener("load", $));
          var G = function (e, t, n, r, i, o, a) {
              var s = 0,
                l = e.length,
                c = null == n;
              if ("object" === k(n))
                for (s in i = !0, n) G(e, t, s, n[s], !0, o, a);
              else if (void 0 !== r && (i = !0, v(r) || (a = !0), c && (a ? (t.call(e, r),
                  t = null) : (c = t, t = function (e, t, n) {
                  return c.call(M(e), n)
                })), t))
                for (; s < l; s++) t(e[s], n, a ? r : r.call(e[s], s, t(e[s], n)));
              return i ? e : c ? t.call(e) : l ? t(e[0], n) : o
            },
            U = /^-ms-/,
            Y = /-([a-z])/g;

          function z(e, t) {
            return t.toUpperCase()
          }

          function V(e) {
            return e.replace(U, "ms-").replace(Y, z)
          }
          var J = function (e) {
            return 1 === e.nodeType || 9 === e.nodeType || !+e.nodeType
          };

          function K() {
            this.expando = M.expando + K.uid++
          }
          K.uid = 1, K.prototype = {
            cache: function (e) {
              var t = e[this.expando];
              return t || (t = {}, J(e) && (e.nodeType ? e[this.expando] = t : Object
                .defineProperty(e, this.expando, {
                  value: t,
                  configurable: !0
                }))), t
            },
            set: function (e, t, n) {
              var r, i = this.cache(e);
              if ("string" == typeof t) i[V(t)] = n;
              else
                for (r in t) i[V(r)] = t[r];
              return i
            },
            get: function (e, t) {
              return void 0 === t ? this.cache(e) : e[this.expando] && e[this.expando][
                V(t)
              ]
            },
            access: function (e, t, n) {
              return void 0 === t || t && "string" == typeof t && void 0 === n ? this
                .get(e, t) : (this.set(e, t, n), void 0 !== n ? n : t)
            },
            remove: function (e, t) {
              var n, r = e[this.expando];
              if (void 0 !== r) {
                if (void 0 !== t) {
                  n = (t = Array.isArray(t) ? t.map(V) : (t = V(t)) in r ? [t] : t
                    .match(F) || []).length;
                  for (; n--;) delete r[t[n]]
                }(void 0 === t || M.isEmptyObject(r)) && (e.nodeType ? e[this.expando] =
                  void 0 : delete e[this.expando])
              }
            },
            hasData: function (e) {
              var t = e[this.expando];
              return void 0 !== t && !M.isEmptyObject(t)
            }
          };
          var Q = new K,
            Z = new K,
            ee = /^(?:\{[\w\W]*\}|\[[\w\W]*\])$/,
            te = /[A-Z]/g;

          function ne(e, t, n) {
            var r;
            if (void 0 === n && 1 === e.nodeType)
              if (r = "data-" + t.replace(te, "-$&").toLowerCase(), "string" == typeof (n =
                  e.getAttribute(r))) {
                try {
                  n = function (e) {
                    return "true" === e || "false" !== e && ("null" === e ? null : e === +
                      e + "" ? +e : ee.test(e) ? JSON.parse(e) : e)
                  }(n)
                } catch (e) {}
                Z.set(e, t, n)
              } else n = void 0;
            return n
          }
          M.extend({
            hasData: function (e) {
              return Z.hasData(e) || Q.hasData(e)
            },
            data: function (e, t, n) {
              return Z.access(e, t, n)
            },
            removeData: function (e, t) {
              Z.remove(e, t)
            },
            _data: function (e, t, n) {
              return Q.access(e, t, n)
            },
            _removeData: function (e, t) {
              Q.remove(e, t)
            }
          }), M.fn.extend({
            data: function (e, t) {
              var n, r, i, o = this[0],
                a = o && o.attributes;
              if (void 0 === e) {
                if (this.length && (i = Z.get(o), 1 === o.nodeType && !Q.get(o,
                    "hasDataAttrs"))) {
                  for (n = a.length; n--;) a[n] && 0 === (r = a[n].name).indexOf(
                    "data-") && (r = V(r.slice(5)), ne(o, r, i[r]));
                  Q.set(o, "hasDataAttrs", !0)
                }
                return i
              }
              return "object" == typeof e ? this.each((function () {
                Z.set(this, e)
              })) : G(this, (function (t) {
                var n;
                if (o && void 0 === t) return void 0 !== (n = Z.get(o, e)) ||
                  void 0 !== (n = ne(o, e)) ? n : void 0;
                this.each((function () {
                  Z.set(this, e, t)
                }))
              }), null, t, arguments.length > 1, null, !0)
            },
            removeData: function (e) {
              return this.each((function () {
                Z.remove(this, e)
              }))
            }
          }), M.extend({
            queue: function (e, t, n) {
              var r;
              if (e) return t = (t || "fx") + "queue", r = Q.get(e, t), n && (!r ||
                  Array.isArray(n) ? r = Q.access(e, t, M.makeArray(n)) : r.push(n)
                  ), r || []
            },
            dequeue: function (e, t) {
              t = t || "fx";
              var n = M.queue(e, t),
                r = n.length,
                i = n.shift(),
                o = M._queueHooks(e, t);
              "inprogress" === i && (i = n.shift(), r--), i && ("fx" === t && n
                .unshift("inprogress"), delete o.stop, i.call(e, (function () {
                  M.dequeue(e, t)
                }), o)), !r && o && o.empty.fire()
            },
            _queueHooks: function (e, t) {
              var n = t + "queueHooks";
              return Q.get(e, n) || Q.access(e, n, {
                empty: M.Callbacks("once memory").add((function () {
                  Q.remove(e, [t + "queue", n])
                }))
              })
            }
          }), M.fn.extend({
            queue: function (e, t) {
              var n = 2;
              return "string" != typeof e && (t = e, e = "fx", n--), arguments
                .length < n ? M.queue(this[0], e) : void 0 === t ? this : this.each((
                  function () {
                    var n = M.queue(this, e, t);
                    M._queueHooks(this, e), "fx" === e && "inprogress" !== n[0] && M
                      .dequeue(this, e)
                  }))
            },
            dequeue: function (e) {
              return this.each((function () {
                M.dequeue(this, e)
              }))
            },
            clearQueue: function (e) {
              return this.queue(e || "fx", [])
            },
            promise: function (e, t) {
              var n, r = 1,
                i = M.Deferred(),
                o = this,
                a = this.length,
                s = function () {
                  --r || i.resolveWith(o, [o])
                };
              for ("string" != typeof e && (t = e, e = void 0), e = e || "fx"; a--;)(
                n = Q.get(o[a], e + "queueHooks")) && n.empty && (r++, n.empty.add(
                s));
              return s(), i.promise(t)
            }
          });
          var re = /[+-]?(?:\d*\.|)\d+(?:[eE][+-]?\d+|)/.source,
            ie = new RegExp("^(?:([+-])=|)(" + re + ")([a-z%]*)$", "i"),
            oe = ["Top", "Right", "Bottom", "Left"],
            ae = b.documentElement,
            se = function (e) {
              return M.contains(e.ownerDocument, e)
            },
            le = {
              composed: !0
            };
          ae.getRootNode && (se = function (e) {
            return M.contains(e.ownerDocument, e) || e.getRootNode(le) === e
              .ownerDocument
          });
          var ce = function (e, t) {
            return "none" === (e = t || e).style.display || "" === e.style.display && se(
              e) && "none" === M.css(e, "display")
          };

          function ue(e, t, n, r) {
            var i, o, a = 20,
              s = r ? function () {
                return r.cur()
              } : function () {
                return M.css(e, t, "")
              },
              l = s(),
              c = n && n[3] || (M.cssNumber[t] ? "" : "px"),
              u = e.nodeType && (M.cssNumber[t] || "px" !== c && +l) && ie.exec(M.css(e,
              t));
            if (u && u[3] !== c) {
              for (l /= 2, c = c || u[3], u = +l || 1; a--;) M.style(e, t, u + c), (1 - o) *
                (1 - (o = s() / l || .5)) <= 0 && (a = 0), u /= o;
              u *= 2, M.style(e, t, u + c), n = n || []
            }
            return n && (u = +u || +l || 0, i = n[1] ? u + (n[1] + 1) * n[2] : +n[2], r && (
              r.unit = c, r.start = u, r.end = i)), i
          }
          var fe = {};

          function de(e) {
            var t, n = e.ownerDocument,
              r = e.nodeName,
              i = fe[r];
            return i || (t = n.body.appendChild(n.createElement(r)), i = M.css(t,
              "display"), t.parentNode.removeChild(t), "none" === i && (i = "block"), fe[
                r] = i, i)
          }

          function he(e, t) {
            for (var n, r, i = [], o = 0, a = e.length; o < a; o++)(r = e[o]).style && (n =
              r.style.display, t ? ("none" === n && (i[o] = Q.get(r, "display") || null,
                i[o] || (r.style.display = "")), "" === r.style.display && ce(r) && (i[
                o] = de(r))) : "none" !== n && (i[o] = "none", Q.set(r, "display", n)));
            for (o = 0; o < a; o++) null != i[o] && (e[o].style.display = i[o]);
            return e
          }
          M.fn.extend({
            show: function () {
              return he(this, !0)
            },
            hide: function () {
              return he(this)
            },
            toggle: function (e) {
              return "boolean" == typeof e ? e ? this.show() : this.hide() : this
                .each((function () {
                  ce(this) ? M(this).show() : M(this).hide()
                }))
            }
          });
          var pe, ge, me = /^(?:checkbox|radio)$/i,
            ve = /<([a-z][^\/\0>\x20\t\r\n\f]*)/i,
            ye = /^$|^module$|\/(?:java|ecma)script/i;
          pe = b.createDocumentFragment().appendChild(b.createElement("div")), (ge = b
              .createElement("input")).setAttribute("type", "radio"), ge.setAttribute(
              "checked", "checked"), ge.setAttribute("name", "t"), pe.appendChild(ge), m
            .checkClone = pe.cloneNode(!0).cloneNode(!0).lastChild.checked, pe.innerHTML =
            "<textarea>x</textarea>", m.noCloneChecked = !!pe.cloneNode(!0).lastChild
            .defaultValue, pe.innerHTML = "<option></option>", m.option = !!pe.lastChild;
          var be = {
            thead: [1, "<table>", "</table>"],
            col: [2, "<table><colgroup>", "</colgroup></table>"],
            tr: [2, "<table><tbody>", "</tbody></table>"],
            td: [3, "<table><tbody><tr>", "</tr></tbody></table>"],
            _default: [0, "", ""]
          };

          function xe(e, t) {
            var n;
            return n = void 0 !== e.getElementsByTagName ? e.getElementsByTagName(t ||
              "*") : void 0 !== e.querySelectorAll ? e.querySelectorAll(t || "*") : [],
              void 0 === t || t && E(e, t) ? M.merge([e], n) : n
          }

          function we(e, t) {
            for (var n = 0, r = e.length; n < r; n++) Q.set(e[n], "globalEval", !t || Q.get(
              t[n], "globalEval"))
          }
          be.tbody = be.tfoot = be.colgroup = be.caption = be.thead, be.th = be.td, m
            .option || (be.optgroup = be.option = [1, "<select multiple='multiple'>",
              "</select>"
            ]);
          var ke = /<|&#?\w+;/;

          function Te(e, t, n, r, i) {
            for (var o, a, s, l, c, u, f = t.createDocumentFragment(), d = [], h = 0, p = e
                .length; h < p; h++)
              if ((o = e[h]) || 0 === o)
                if ("object" === k(o)) M.merge(d, o.nodeType ? [o] : o);
                else if (ke.test(o)) {
              for (a = a || f.appendChild(t.createElement("div")), s = (ve.exec(o) || ["",
                  ""
                ])[1].toLowerCase(), l = be[s] || be._default, a.innerHTML = l[1] + M
                .htmlPrefilter(o) + l[2], u = l[0]; u--;) a = a.lastChild;
              M.merge(d, a.childNodes), (a = f.firstChild).textContent = ""
            } else d.push(t.createTextNode(o));
            for (f.textContent = "", h = 0; o = d[h++];)
              if (r && M.inArray(o, r) > -1) i && i.push(o);
              else if (c = se(o), a = xe(f.appendChild(o), "script"), c && we(a), n)
              for (u = 0; o = a[u++];) ye.test(o.type || "") && n.push(o);
            return f
          }
          var Me = /^([^.]*)(?:\.(.+)|)/;

          function Se() {
            return !0
          }

          function Ce() {
            return !1
          }

          function Ae(e, t) {
            return e === function () {
              try {
                return b.activeElement
              } catch (e) {}
            }() == ("focus" === t)
          }

          function De(e, t, n, r, i, o) {
            var a, s;
            if ("object" == typeof t) {
              for (s in "string" != typeof n && (r = r || n, n = void 0), t) De(e, s, n, r,
                t[s], o);
              return e
            }
            if (null == r && null == i ? (i = n, r = n = void 0) : null == i && ("string" ==
                typeof n ? (i = r, r = void 0) : (i = r, r = n, n = void 0)), !1 === i) i =
              Ce;
            else if (!i) return e;
            return 1 === o && (a = i, i = function (e) {
              return M().off(e), a.apply(this, arguments)
            }, i.guid = a.guid || (a.guid = M.guid++)), e.each((function () {
              M.event.add(this, t, i, r, n)
            }))
          }

          function Ne(e, t, n) {
            n ? (Q.set(e, t, !1), M.event.add(e, t, {
              namespace: !1,
              handler: function (e) {
                var r, i, o = Q.get(this, t);
                if (1 & e.isTrigger && this[t]) {
                  if (o.length)(M.event.special[t] || {}).delegateType && e
                    .stopPropagation();
                  else if (o = s.call(arguments), Q.set(this, t, o), r = n(this, t),
                    this[t](), o !== (i = Q.get(this, t)) || r ? Q.set(this, t, !
                    1) : i = {}, o !== i) return e.stopImmediatePropagation(), e
                    .preventDefault(), i && i.value
                } else o.length && (Q.set(this, t, {
                  value: M.event.trigger(M.extend(o[0], M.Event.prototype), o
                    .slice(1), this)
                }), e.stopImmediatePropagation())
              }
            })) : void 0 === Q.get(e, t) && M.event.add(e, t, Se)
          }
          M.event = {
            global: {},
            add: function (e, t, n, r, i) {
              var o, a, s, l, c, u, f, d, h, p, g, m = Q.get(e);
              if (J(e))
                for (n.handler && (n = (o = n).handler, i = o.selector), i && M.find
                  .matchesSelector(ae, i), n.guid || (n.guid = M.guid++), (l = m
                  .events) || (l = m.events = Object.create(null)), (a = m.handle) || (
                    a = m.handle = function (t) {
                      return void 0 !== M && M.event.triggered !== t.type ? M.event
                        .dispatch.apply(e, arguments) : void 0
                    }), c = (t = (t || "").match(F) || [""]).length; c--;) h = g = (s =
                  Me.exec(t[c]) || [])[1], p = (s[2] || "").split(".").sort(), h && (
                  f = M.event.special[h] || {}, h = (i ? f.delegateType : f
                  .bindType) || h, f = M.event.special[h] || {}, u = M.extend({
                    type: h,
                    origType: g,
                    data: r,
                    handler: n,
                    guid: n.guid,
                    selector: i,
                    needsContext: i && M.expr.match.needsContext.test(i),
                    namespace: p.join(".")
                  }, o), (d = l[h]) || ((d = l[h] = []).delegateCount = 0, f.setup &&
                    !1 !== f.setup.call(e, r, p, a) || e.addEventListener && e
                    .addEventListener(h, a)), f.add && (f.add.call(e, u), u.handler
                    .guid || (u.handler.guid = n.guid)), i ? d.splice(d
                    .delegateCount++, 0, u) : d.push(u), M.event.global[h] = !0)
            },
            remove: function (e, t, n, r, i) {
              var o, a, s, l, c, u, f, d, h, p, g, m = Q.hasData(e) && Q.get(e);
              if (m && (l = m.events)) {
                for (c = (t = (t || "").match(F) || [""]).length; c--;)
                  if (h = g = (s = Me.exec(t[c]) || [])[1], p = (s[2] || "").split(".")
                    .sort(), h) {
                    for (f = M.event.special[h] || {}, d = l[h = (r ? f.delegateType : f
                        .bindType) || h] || [], s = s[2] && new RegExp("(^|\\.)" + p
                        .join("\\.(?:.*\\.|)") + "(\\.|$)"), a = o = d.length; o--;) u =
                      d[o], !i && g !== u.origType || n && n.guid !== u.guid || s && !s
                      .test(u.namespace) || r && r !== u.selector && ("**" !== r || !u
                        .selector) || (d.splice(o, 1), u.selector && d.delegateCount--,
                        f.remove && f.remove.call(e, u));
                    a && !d.length && (f.teardown && !1 !== f.teardown.call(e, p, m
                      .handle) || M.removeEvent(e, h, m.handle), delete l[h])
                  } else
                    for (h in l) M.event.remove(e, h + t[c], n, r, !0);
                M.isEmptyObject(l) && Q.remove(e, "handle events")
              }
            },
            dispatch: function (e) {
              var t, n, r, i, o, a, s = new Array(arguments.length),
                l = M.event.fix(e),
                c = (Q.get(this, "events") || Object.create(null))[l.type] || [],
                u = M.event.special[l.type] || {};
              for (s[0] = l, t = 1; t < arguments.length; t++) s[t] = arguments[t];
              if (l.delegateTarget = this, !u.preDispatch || !1 !== u.preDispatch.call(
                  this, l)) {
                for (a = M.event.handlers.call(this, l, c), t = 0;
                  (i = a[t++]) && !l.isPropagationStopped();)
                  for (l.currentTarget = i.elem, n = 0;
                    (o = i.handlers[n++]) && !l.isImmediatePropagationStopped();) l
                    .rnamespace && !1 !== o.namespace && !l.rnamespace.test(o
                    .namespace) || (l.handleObj = o, l.data = o.data, void 0 !== (r = ((
                      M.event.special[o.origType] || {}).handle || o.handler).apply(
                      i.elem, s)) && !1 === (l.result = r) && (l.preventDefault(), l
                      .stopPropagation()));
                return u.postDispatch && u.postDispatch.call(this, l), l.result
              }
            },
            handlers: function (e, t) {
              var n, r, i, o, a, s = [],
                l = t.delegateCount,
                c = e.target;
              if (l && c.nodeType && !("click" === e.type && e.button >= 1))
                for (; c !== this; c = c.parentNode || this)
                  if (1 === c.nodeType && ("click" !== e.type || !0 !== c.disabled)) {
                    for (o = [], a = {}, n = 0; n < l; n++) void 0 === a[i = (r = t[n])
                      .selector + " "] && (a[i] = r.needsContext ? M(i, this).index(
                      c) > -1 : M.find(i, this, null, [c]).length), a[i] && o.push(r);
                    o.length && s.push({
                      elem: c,
                      handlers: o
                    })
                  } return c = this, l < t.length && s.push({
                elem: c,
                handlers: t.slice(l)
              }), s
            },
            addProp: function (e, t) {
              Object.defineProperty(M.Event.prototype, e, {
                enumerable: !0,
                configurable: !0,
                get: v(t) ? function () {
                  if (this.originalEvent) return t(this.originalEvent)
                } : function () {
                  if (this.originalEvent) return this.originalEvent[e]
                },
                set: function (t) {
                  Object.defineProperty(this, e, {
                    enumerable: !0,
                    configurable: !0,
                    writable: !0,
                    value: t
                  })
                }
              })
            },
            fix: function (e) {
              return e[M.expando] ? e : new M.Event(e)
            },
            special: {
              load: {
                noBubble: !0
              },
              click: {
                setup: function (e) {
                  var t = this || e;
                  return me.test(t.type) && t.click && E(t, "input") && Ne(t, "click",
                    Se), !1
                },
                trigger: function (e) {
                  var t = this || e;
                  return me.test(t.type) && t.click && E(t, "input") && Ne(t, "click"),
                    !0
                },
                _default: function (e) {
                  var t = e.target;
                  return me.test(t.type) && t.click && E(t, "input") && Q.get(t,
                    "click") || E(t, "a")
                }
              },
              beforeunload: {
                postDispatch: function (e) {
                  void 0 !== e.result && e.originalEvent && (e.originalEvent
                    .returnValue = e.result)
                }
              }
            }
          }, M.removeEvent = function (e, t, n) {
            e.removeEventListener && e.removeEventListener(t, n)
          }, M.Event = function (e, t) {
            if (!(this instanceof M.Event)) return new M.Event(e, t);
            e && e.type ? (this.originalEvent = e, this.type = e.type, this
                .isDefaultPrevented = e.defaultPrevented || void 0 === e
                .defaultPrevented && !1 === e.returnValue ? Se : Ce, this.target = e
                .target && 3 === e.target.nodeType ? e.target.parentNode : e.target, this
                .currentTarget = e.currentTarget, this.relatedTarget = e.relatedTarget) :
              this.type = e, t && M.extend(this, t), this.timeStamp = e && e.timeStamp ||
              Date.now(), this[M.expando] = !0
          }, M.Event.prototype = {
            constructor: M.Event,
            isDefaultPrevented: Ce,
            isPropagationStopped: Ce,
            isImmediatePropagationStopped: Ce,
            isSimulated: !1,
            preventDefault: function () {
              var e = this.originalEvent;
              this.isDefaultPrevented = Se, e && !this.isSimulated && e.preventDefault()
            },
            stopPropagation: function () {
              var e = this.originalEvent;
              this.isPropagationStopped = Se, e && !this.isSimulated && e
                .stopPropagation()
            },
            stopImmediatePropagation: function () {
              var e = this.originalEvent;
              this.isImmediatePropagationStopped = Se, e && !this.isSimulated && e
                .stopImmediatePropagation(), this.stopPropagation()
            }
          }, M.each({
            altKey: !0,
            bubbles: !0,
            cancelable: !0,
            changedTouches: !0,
            ctrlKey: !0,
            detail: !0,
            eventPhase: !0,
            metaKey: !0,
            pageX: !0,
            pageY: !0,
            shiftKey: !0,
            view: !0,
            char: !0,
            code: !0,
            charCode: !0,
            key: !0,
            keyCode: !0,
            button: !0,
            buttons: !0,
            clientX: !0,
            clientY: !0,
            offsetX: !0,
            offsetY: !0,
            pointerId: !0,
            pointerType: !0,
            screenX: !0,
            screenY: !0,
            targetTouches: !0,
            toElement: !0,
            touches: !0,
            which: !0
          }, M.event.addProp), M.each({
            focus: "focusin",
            blur: "focusout"
          }, (function (e, t) {
            M.event.special[e] = {
              setup: function () {
                return Ne(this, e, Ae), !1
              },
              trigger: function () {
                return Ne(this, e), !0
              },
              _default: function () {
                return !0
              },
              delegateType: t
            }
          })), M.each({
            mouseenter: "mouseover",
            mouseleave: "mouseout",
            pointerenter: "pointerover",
            pointerleave: "pointerout"
          }, (function (e, t) {
            M.event.special[e] = {
              delegateType: t,
              bindType: t,
              handle: function (e) {
                var n, r = this,
                  i = e.relatedTarget,
                  o = e.handleObj;
                return i && (i === r || M.contains(r, i)) || (e.type = o.origType,
                  n = o.handler.apply(this, arguments), e.type = t), n
              }
            }
          })), M.fn.extend({
            on: function (e, t, n, r) {
              return De(this, e, t, n, r)
            },
            one: function (e, t, n, r) {
              return De(this, e, t, n, r, 1)
            },
            off: function (e, t, n) {
              var r, i;
              if (e && e.preventDefault && e.handleObj) return r = e.handleObj, M(e
                .delegateTarget).off(r.namespace ? r.origType + "." + r
                .namespace : r.origType, r.selector, r.handler), this;
              if ("object" == typeof e) {
                for (i in e) this.off(i, t, e[i]);
                return this
              }
              return !1 !== t && "function" != typeof t || (n = t, t = void 0), !1 ===
                n && (n = Ce), this.each((function () {
                  M.event.remove(this, e, n, t)
                }))
            }
          });
          var Ee = /<script|<style|<link/i,
            Le = /checked\s*(?:[^=]|=\s*.checked.)/i,
            je = /^\s*<!(?:\[CDATA\[|--)|(?:\]\]|--)>\s*$/g;

          function Ie(e, t) {
            return E(e, "table") && E(11 !== t.nodeType ? t : t.firstChild, "tr") && M(e)
              .children("tbody")[0] || e
          }

          function Pe(e) {
            return e.type = (null !== e.getAttribute("type")) + "/" + e.type, e
          }

          function Oe(e) {
            return "true/" === (e.type || "").slice(0, 5) ? e.type = e.type.slice(5) : e
              .removeAttribute("type"), e
          }

          function qe(e, t) {
            var n, r, i, o, a, s;
            if (1 === t.nodeType) {
              if (Q.hasData(e) && (s = Q.get(e).events))
                for (i in Q.remove(t, "handle events"), s)
                  for (n = 0, r = s[i].length; n < r; n++) M.event.add(t, i, s[i][n]);
              Z.hasData(e) && (o = Z.access(e), a = M.extend({}, o), Z.set(t, a))
            }
          }

          function Re(e, t) {
            var n = t.nodeName.toLowerCase();
            "input" === n && me.test(e.type) ? t.checked = e.checked : "input" !== n &&
              "textarea" !== n || (t.defaultValue = e.defaultValue)
          }

          function Fe(e, t, n, r) {
            t = l(t);
            var i, o, a, s, c, u, f = 0,
              d = e.length,
              h = d - 1,
              p = t[0],
              g = v(p);
            if (g || d > 1 && "string" == typeof p && !m.checkClone && Le.test(p)) return e
              .each((function (i) {
                var o = e.eq(i);
                g && (t[0] = p.call(this, i, o.html())), Fe(o, t, n, r)
              }));
            if (d && (o = (i = Te(t, e[0].ownerDocument, !1, e, r)).firstChild, 1 === i
                .childNodes.length && (i = o), o || r)) {
              for (s = (a = M.map(xe(i, "script"), Pe)).length; f < d; f++) c = i, f !==
                h && (c = M.clone(c, !0, !0), s && M.merge(a, xe(c, "script"))), n.call(e[
                  f], c, f);
              if (s)
                for (u = a[a.length - 1].ownerDocument, M.map(a, Oe), f = 0; f < s; f++) c =
                  a[f], ye.test(c.type || "") && !Q.access(c, "globalEval") && M.contains(u,
                    c) && (c.src && "module" !== (c.type || "").toLowerCase() ? M
                    ._evalUrl && !c.noModule && M._evalUrl(c.src, {
                      nonce: c.nonce || c.getAttribute("nonce")
                    }, u) : w(c.textContent.replace(je, ""), c, u))
            }
            return e
          }

          function He(e, t, n) {
            for (var r, i = t ? M.filter(t, e) : e, o = 0; null != (r = i[o]); o++) n ||
              1 !== r.nodeType || M.cleanData(xe(r)), r.parentNode && (n && se(r) && we(xe(
                r, "script")), r.parentNode.removeChild(r));
            return e
          }
          M.extend({
            htmlPrefilter: function (e) {
              return e
            },
            clone: function (e, t, n) {
              var r, i, o, a, s = e.cloneNode(!0),
                l = se(e);
              if (!(m.noCloneChecked || 1 !== e.nodeType && 11 !== e.nodeType || M
                  .isXMLDoc(e)))
                for (a = xe(s), r = 0, i = (o = xe(e)).length; r < i; r++) Re(o[r], a[
                  r]);
              if (t)
                if (n)
                  for (o = o || xe(e), a = a || xe(s), r = 0, i = o.length; r <
                    i; r++) qe(o[r], a[r]);
                else qe(e, s);
              return (a = xe(s, "script")).length > 0 && we(a, !l && xe(e, "script")),
                s
            },
            cleanData: function (e) {
              for (var t, n, r, i = M.event.special, o = 0; void 0 !== (n = e[
                o]); o++)
                if (J(n)) {
                  if (t = n[Q.expando]) {
                    if (t.events)
                      for (r in t.events) i[r] ? M.event.remove(n, r) : M.removeEvent(
                        n, r, t.handle);
                    n[Q.expando] = void 0
                  }
                  n[Z.expando] && (n[Z.expando] = void 0)
                }
            }
          }), M.fn.extend({
            detach: function (e) {
              return He(this, e, !0)
            },
            remove: function (e) {
              return He(this, e)
            },
            text: function (e) {
              return G(this, (function (e) {
                return void 0 === e ? M.text(this) : this.empty().each((
                  function () {
                    1 !== this.nodeType && 11 !== this.nodeType && 9 !==
                      this.nodeType || (this.textContent = e)
                  }))
              }), null, e, arguments.length)
            },
            append: function () {
              return Fe(this, arguments, (function (e) {
                1 !== this.nodeType && 11 !== this.nodeType && 9 !== this
                  .nodeType || Ie(this, e).appendChild(e)
              }))
            },
            prepend: function () {
              return Fe(this, arguments, (function (e) {
                if (1 === this.nodeType || 11 === this.nodeType || 9 === this
                  .nodeType) {
                  var t = Ie(this, e);
                  t.insertBefore(e, t.firstChild)
                }
              }))
            },
            before: function () {
              return Fe(this, arguments, (function (e) {
                this.parentNode && this.parentNode.insertBefore(e, this)
              }))
            },
            after: function () {
              return Fe(this, arguments, (function (e) {
                this.parentNode && this.parentNode.insertBefore(e, this
                  .nextSibling)
              }))
            },
            empty: function () {
              for (var e, t = 0; null != (e = this[t]); t++) 1 === e.nodeType && (M
                .cleanData(xe(e, !1)), e.textContent = "");
              return this
            },
            clone: function (e, t) {
              return e = null != e && e, t = null == t ? e : t, this.map((
            function () {
                return M.clone(this, e, t)
              }))
            },
            html: function (e) {
              return G(this, (function (e) {
                var t = this[0] || {},
                  n = 0,
                  r = this.length;
                if (void 0 === e && 1 === t.nodeType) return t.innerHTML;
                if ("string" == typeof e && !Ee.test(e) && !be[(ve.exec(e) || [
                    "", ""
                  ])[1].toLowerCase()]) {
                  e = M.htmlPrefilter(e);
                  try {
                    for (; n < r; n++) 1 === (t = this[n] || {}).nodeType && (M
                      .cleanData(xe(t, !1)), t.innerHTML = e);
                    t = 0
                  } catch (e) {}
                }
                t && this.empty().append(e)
              }), null, e, arguments.length)
            },
            replaceWith: function () {
              var e = [];
              return Fe(this, arguments, (function (t) {
                var n = this.parentNode;
                M.inArray(this, e) < 0 && (M.cleanData(xe(this)), n && n
                  .replaceChild(t, this))
              }), e)
            }
          }), M.each({
            appendTo: "append",
            prependTo: "prepend",
            insertBefore: "before",
            insertAfter: "after",
            replaceAll: "replaceWith"
          }, (function (e, t) {
            M.fn[e] = function (e) {
              for (var n, r = [], i = M(e), o = i.length - 1, a = 0; a <= o; a++)
                n = a === o ? this : this.clone(!0), M(i[a])[t](n), c.apply(r, n
                  .get());
              return this.pushStack(r)
            }
          }));
          var Be = new RegExp("^(" + re + ")(?!px)[a-z%]+$", "i"),
            We = function (e) {
              var t = e.ownerDocument.defaultView;
              return t && t.opener || (t = r), t.getComputedStyle(e)
            },
            _e = function (e, t, n) {
              var r, i, o = {};
              for (i in t) o[i] = e.style[i], e.style[i] = t[i];
              for (i in r = n.call(e), t) e.style[i] = o[i];
              return r
            },
            Xe = new RegExp(oe.join("|"), "i");

          function $e(e, t, n) {
            var r, i, o, a, s = e.style;
            return (n = n || We(e)) && ("" !== (a = n.getPropertyValue(t) || n[t]) || se(
              e) || (a = M.style(e, t)), !m.pixelBoxStyles() && Be.test(a) && Xe.test(
              t) && (r = s.width, i = s.minWidth, o = s.maxWidth, s.minWidth = s
                .maxWidth = s.width = a, a = n.width, s.width = r, s.minWidth = i, s
                .maxWidth = o)), void 0 !== a ? a + "" : a
          }

          function Ge(e, t) {
            return {
              get: function () {
                if (!e()) return (this.get = t).apply(this, arguments);
                delete this.get
              }
            }
          }! function () {
            function e() {
              if (u) {
                c.style.cssText =
                  "position:absolute;left:-11111px;width:60px;margin-top:1px;padding:0;border:0",
                  u.style.cssText =
                  "position:relative;display:block;box-sizing:border-box;overflow:scroll;margin:auto;border:1px;padding:1px;width:60%;top:1%",
                  ae.appendChild(c).appendChild(u);
                var e = r.getComputedStyle(u);
                n = "1%" !== e.top, l = 12 === t(e.marginLeft), u.style.right = "60%", a =
                  36 === t(e.right), i = 36 === t(e.width), u.style.position = "absolute",
                  o = 12 === t(u.offsetWidth / 3), ae.removeChild(c), u = null
              }
            }

            function t(e) {
              return Math.round(parseFloat(e))
            }
            var n, i, o, a, s, l, c = b.createElement("div"),
              u = b.createElement("div");
            u.style && (u.style.backgroundClip = "content-box", u.cloneNode(!0).style
              .backgroundClip = "", m.clearCloneStyle = "content-box" === u.style
              .backgroundClip, M.extend(m, {
                boxSizingReliable: function () {
                  return e(), i
                },
                pixelBoxStyles: function () {
                  return e(), a
                },
                pixelPosition: function () {
                  return e(), n
                },
                reliableMarginLeft: function () {
                  return e(), l
                },
                scrollboxSize: function () {
                  return e(), o
                },
                reliableTrDimensions: function () {
                  var e, t, n, i;
                  return null == s && (e = b.createElement("table"), t = b
                    .createElement("tr"), n = b.createElement("div"), e.style
                    .cssText =
                    "position:absolute;left:-11111px;border-collapse:separate", t
                    .style.cssText = "border:1px solid", t.style.height = "1px", n
                    .style.height = "9px", n.style.display = "block", ae
                    .appendChild(e).appendChild(t).appendChild(n), i = r
                    .getComputedStyle(t), s = parseInt(i.height, 10) + parseInt(i
                      .borderTopWidth, 10) + parseInt(i.borderBottomWidth, 10) === t
                    .offsetHeight, ae.removeChild(e)), s
                }
              }))
          }();
          var Ue = ["Webkit", "Moz", "ms"],
            Ye = b.createElement("div").style,
            ze = {};

          function Ve(e) {
            return M.cssProps[e] || ze[e] || (e in Ye ? e : ze[e] = function (e) {
              for (var t = e[0].toUpperCase() + e.slice(1), n = Ue.length; n--;)
                if ((e = Ue[n] + t) in Ye) return e
            }(e) || e)
          }
          var Je = /^(none|table(?!-c[ea]).+)/,
            Ke = /^--/,
            Qe = {
              position: "absolute",
              visibility: "hidden",
              display: "block"
            },
            Ze = {
              letterSpacing: "0",
              fontWeight: "400"
            };

          function et(e, t, n) {
            var r = ie.exec(t);
            return r ? Math.max(0, r[2] - (n || 0)) + (r[3] || "px") : t
          }

          function tt(e, t, n, r, i, o) {
            var a = "width" === t ? 1 : 0,
              s = 0,
              l = 0;
            if (n === (r ? "border" : "content")) return 0;
            for (; a < 4; a += 2) "margin" === n && (l += M.css(e, n + oe[a], !0, i)), r ? (
              "content" === n && (l -= M.css(e, "padding" + oe[a], !0, i)), "margin" !==
              n && (l -= M.css(e, "border" + oe[a] + "Width", !0, i))) : (l += M.css(e,
              "padding" + oe[a], !0, i), "padding" !== n ? l += M.css(e, "border" + oe[
              a] + "Width", !0, i) : s += M.css(e, "border" + oe[a] + "Width", !0, i));
            return !r && o >= 0 && (l += Math.max(0, Math.ceil(e["offset" + t[0]
              .toUpperCase() + t.slice(1)] - o - l - s - .5)) || 0), l
          }

          function nt(e, t, n) {
            var r = We(e),
              i = (!m.boxSizingReliable() || n) && "border-box" === M.css(e, "boxSizing", !
                1, r),
              o = i,
              a = $e(e, t, r),
              s = "offset" + t[0].toUpperCase() + t.slice(1);
            if (Be.test(a)) {
              if (!n) return a;
              a = "auto"
            }
            return (!m.boxSizingReliable() && i || !m.reliableTrDimensions() && E(e,
                "tr") || "auto" === a || !parseFloat(a) && "inline" === M.css(e, "display",
                  !1, r)) && e.getClientRects().length && (i = "border-box" === M.css(e,
                "boxSizing", !1, r), (o = s in e) && (a = e[s])), (a = parseFloat(a) || 0) +
              tt(e, t, n || (i ? "border" : "content"), o, r, a) + "px"
          }

          function rt(e, t, n, r, i) {
            return new rt.prototype.init(e, t, n, r, i)
          }
          M.extend({
            cssHooks: {
              opacity: {
                get: function (e, t) {
                  if (t) {
                    var n = $e(e, "opacity");
                    return "" === n ? "1" : n
                  }
                }
              }
            },
            cssNumber: {
              animationIterationCount: !0,
              columnCount: !0,
              fillOpacity: !0,
              flexGrow: !0,
              flexShrink: !0,
              fontWeight: !0,
              gridArea: !0,
              gridColumn: !0,
              gridColumnEnd: !0,
              gridColumnStart: !0,
              gridRow: !0,
              gridRowEnd: !0,
              gridRowStart: !0,
              lineHeight: !0,
              opacity: !0,
              order: !0,
              orphans: !0,
              widows: !0,
              zIndex: !0,
              zoom: !0
            },
            cssProps: {},
            style: function (e, t, n, r) {
              if (e && 3 !== e.nodeType && 8 !== e.nodeType && e.style) {
                var i, o, a, s = V(t),
                  l = Ke.test(t),
                  c = e.style;
                if (l || (t = Ve(s)), a = M.cssHooks[t] || M.cssHooks[s], void 0 ===
                  n) return a && "get" in a && void 0 !== (i = a.get(e, !1, r)) ? i :
                  c[t];
                "string" == (o = typeof n) && (i = ie.exec(n)) && i[1] && (n = ue(e,
                  t, i), o = "number"), null != n && n == n && ("number" !== o ||
                  l || (n += i && i[3] || (M.cssNumber[s] ? "" : "px")), m
                  .clearCloneStyle || "" !== n || 0 !== t.indexOf("background") || (
                    c[t] = "inherit"), a && "set" in a && void 0 === (n = a.set(e,
                    n, r)) || (l ? c.setProperty(t, n) : c[t] = n))
              }
            },
            css: function (e, t, n, r) {
              var i, o, a, s = V(t);
              return Ke.test(t) || (t = Ve(s)), (a = M.cssHooks[t] || M.cssHooks[
                s]) && "get" in a && (i = a.get(e, !0, n)), void 0 === i && (i = $e(e,
                  t, r)), "normal" === i && t in Ze && (i = Ze[t]), "" === n || n ? (
                  o = parseFloat(i), !0 === n || isFinite(o) ? o || 0 : i) : i
            }
          }), M.each(["height", "width"], (function (e, t) {
            M.cssHooks[t] = {
              get: function (e, n, r) {
                if (n) return !Je.test(M.css(e, "display")) || e.getClientRects()
                  .length && e.getBoundingClientRect().width ? nt(e, t, r) : _e(
                    e, Qe, (function () {
                      return nt(e, t, r)
                    }))
              },
              set: function (e, n, r) {
                var i, o = We(e),
                  a = !m.scrollboxSize() && "absolute" === o.position,
                  s = (a || r) && "border-box" === M.css(e, "boxSizing", !1, o),
                  l = r ? tt(e, t, r, s, o) : 0;
                return s && a && (l -= Math.ceil(e["offset" + t[0].toUpperCase() +
                      t.slice(1)] - parseFloat(o[t]) - tt(e, t, "border", !1,
                    o) - .5)), l && (i = ie.exec(n)) && "px" !== (i[3] || "px") &&
                  (e.style[t] = n, n = M.css(e, t)), et(0, n, l)
              }
            }
          })), M.cssHooks.marginLeft = Ge(m.reliableMarginLeft, (function (e, t) {
            if (t) return (parseFloat($e(e, "marginLeft")) || e
            .getBoundingClientRect().left - _e(e, {
              marginLeft: 0
            }, (function () {
              return e.getBoundingClientRect().left
            }))) + "px"
          })), M.each({
            margin: "",
            padding: "",
            border: "Width"
          }, (function (e, t) {
            M.cssHooks[e + t] = {
              expand: function (n) {
                for (var r = 0, i = {}, o = "string" == typeof n ? n.split(" ") :
                    [n]; r < 4; r++) i[e + oe[r] + t] = o[r] || o[r - 2] || o[0];
                return i
              }
            }, "margin" !== e && (M.cssHooks[e + t].set = et)
          })), M.fn.extend({
            css: function (e, t) {
              return G(this, (function (e, t, n) {
                var r, i, o = {},
                  a = 0;
                if (Array.isArray(t)) {
                  for (r = We(e), i = t.length; a < i; a++) o[t[a]] = M.css(e,
                    t[a], !1, r);
                  return o
                }
                return void 0 !== n ? M.style(e, t, n) : M.css(e, t)
              }), e, t, arguments.length > 1)
            }
          }), M.Tween = rt, rt.prototype = {
            constructor: rt,
            init: function (e, t, n, r, i, o) {
              this.elem = e, this.prop = n, this.easing = i || M.easing._default, this
                .options = t, this.start = this.now = this.cur(), this.end = r, this
                .unit = o || (M.cssNumber[n] ? "" : "px")
            },
            cur: function () {
              var e = rt.propHooks[this.prop];
              return e && e.get ? e.get(this) : rt.propHooks._default.get(this)
            },
            run: function (e) {
              var t, n = rt.propHooks[this.prop];
              return this.options.duration ? this.pos = t = M.easing[this.easing](e,
                  this.options.duration * e, 0, 1, this.options.duration) : this.pos =
                t = e, this.now = (this.end - this.start) * t + this.start, this.options
                .step && this.options.step.call(this.elem, this.now, this), n && n.set ?
                n.set(this) : rt.propHooks._default.set(this), this
            }
          }, rt.prototype.init.prototype = rt.prototype, rt.propHooks = {
            _default: {
              get: function (e) {
                var t;
                return 1 !== e.elem.nodeType || null != e.elem[e.prop] && null == e.elem
                  .style[e.prop] ? e.elem[e.prop] : (t = M.css(e.elem, e.prop, "")) &&
                  "auto" !== t ? t : 0
              },
              set: function (e) {
                M.fx.step[e.prop] ? M.fx.step[e.prop](e) : 1 !== e.elem.nodeType || !M
                  .cssHooks[e.prop] && null == e.elem.style[Ve(e.prop)] ? e.elem[e
                  .prop] = e.now : M.style(e.elem, e.prop, e.now + e.unit)
              }
            }
          }, rt.propHooks.scrollTop = rt.propHooks.scrollLeft = {
            set: function (e) {
              e.elem.nodeType && e.elem.parentNode && (e.elem[e.prop] = e.now)
            }
          }, M.easing = {
            linear: function (e) {
              return e
            },
            swing: function (e) {
              return .5 - Math.cos(e * Math.PI) / 2
            },
            _default: "swing"
          }, M.fx = rt.prototype.init, M.fx.step = {};
          var it, ot, at = /^(?:toggle|show|hide)$/,
            st = /queueHooks$/;

          function lt() {
            ot && (!1 === b.hidden && r.requestAnimationFrame ? r.requestAnimationFrame(
              lt) : r.setTimeout(lt, M.fx.interval), M.fx.tick())
          }

          function ct() {
            return r.setTimeout((function () {
              it = void 0
            })), it = Date.now()
          }

          function ut(e, t) {
            var n, r = 0,
              i = {
                height: e
              };
            for (t = t ? 1 : 0; r < 4; r += 2 - t) i["margin" + (n = oe[r])] = i["padding" +
              n] = e;
            return t && (i.opacity = i.width = e), i
          }

          function ft(e, t, n) {
            for (var r, i = (dt.tweeners[t] || []).concat(dt.tweeners["*"]), o = 0, a = i
                .length; o < a; o++)
              if (r = i[o].call(n, t, e)) return r
          }

          function dt(e, t, n) {
            var r, i, o = 0,
              a = dt.prefilters.length,
              s = M.Deferred().always((function () {
                delete l.elem
              })),
              l = function () {
                if (i) return !1;
                for (var t = it || ct(), n = Math.max(0, c.startTime + c.duration - t), r =
                    1 - (n / c.duration || 0), o = 0, a = c.tweens.length; o < a; o++) c
                  .tweens[o].run(r);
                return s.notifyWith(e, [c, r, n]), r < 1 && a ? n : (a || s.notifyWith(e, [
                  c, 1, 0
                ]), s.resolveWith(e, [c]), !1)
              },
              c = s.promise({
                elem: e,
                props: M.extend({}, t),
                opts: M.extend(!0, {
                  specialEasing: {},
                  easing: M.easing._default
                }, n),
                originalProperties: t,
                originalOptions: n,
                startTime: it || ct(),
                duration: n.duration,
                tweens: [],
                createTween: function (t, n) {
                  var r = M.Tween(e, c.opts, t, n, c.opts.specialEasing[t] || c.opts
                    .easing);
                  return c.tweens.push(r), r
                },
                stop: function (t) {
                  var n = 0,
                    r = t ? c.tweens.length : 0;
                  if (i) return this;
                  for (i = !0; n < r; n++) c.tweens[n].run(1);
                  return t ? (s.notifyWith(e, [c, 1, 0]), s.resolveWith(e, [c, t])) : s
                    .rejectWith(e, [c, t]), this
                }
              }),
              u = c.props;
            for (function (e, t) {
                var n, r, i, o, a;
                for (n in e)
                  if (i = t[r = V(n)], o = e[n], Array.isArray(o) && (i = o[1], o = e[n] =
                      o[0]), n !== r && (e[r] = o, delete e[n]), (a = M.cssHooks[r]) &&
                    "expand" in a)
                    for (n in o = a.expand(o), delete e[r], o) n in e || (e[n] = o[n], t[
                      n] = i);
                  else t[r] = i
              }(u, c.opts.specialEasing); o < a; o++)
              if (r = dt.prefilters[o].call(c, e, u, c.opts)) return v(r.stop) && (M
                ._queueHooks(c.elem, c.opts.queue).stop = r.stop.bind(r)), r;
            return M.map(u, ft, c), v(c.opts.start) && c.opts.start.call(e, c), c.progress(c
              .opts.progress).done(c.opts.done, c.opts.complete).fail(c.opts.fail).always(
              c.opts.always), M.fx.timer(M.extend(l, {
              elem: e,
              anim: c,
              queue: c.opts.queue
            })), c
          }
          M.Animation = M.extend(dt, {
              tweeners: {
                "*": [function (e, t) {
                  var n = this.createTween(e, t);
                  return ue(n.elem, e, ie.exec(t), n), n
                }]
              },
              tweener: function (e, t) {
                v(e) ? (t = e, e = ["*"]) : e = e.match(F);
                for (var n, r = 0, i = e.length; r < i; r++) n = e[r], dt.tweeners[n] =
                  dt.tweeners[n] || [], dt.tweeners[n].unshift(t)
              },
              prefilters: [function (e, t, n) {
                var r, i, o, a, s, l, c, u, f = "width" in t || "height" in t,
                  d = this,
                  h = {},
                  p = e.style,
                  g = e.nodeType && ce(e),
                  m = Q.get(e, "fxshow");
                for (r in n.queue || (null == (a = M._queueHooks(e, "fx")).unqueued &&
                    (a.unqueued = 0, s = a.empty.fire, a.empty.fire = function () {
                      a.unqueued || s()
                    }), a.unqueued++, d.always((function () {
                      d.always((function () {
                        a.unqueued--, M.queue(e, "fx").length || a.empty
                          .fire()
                      }))
                    }))), t)
                  if (i = t[r], at.test(i)) {
                    if (delete t[r], o = o || "toggle" === i, i === (g ? "hide" :
                        "show")) {
                      if ("show" !== i || !m || void 0 === m[r]) continue;
                      g = !0
                    }
                    h[r] = m && m[r] || M.style(e, r)
                  } if ((l = !M.isEmptyObject(t)) || !M.isEmptyObject(h))
                  for (r in f && 1 === e.nodeType && (n.overflow = [p.overflow, p
                        .overflowX, p.overflowY
                      ], null == (c = m && m.display) && (c = Q.get(e, "display")),
                      "none" === (u = M.css(e, "display")) && (c ? u = c : (he([e], !
                        0), c = e.style.display || c, u = M.css(e, "display"), he(
                        [e]))), ("inline" === u || "inline-block" === u && null !=
                      c) && "none" === M.css(e, "float") && (l || (d.done((
                      function () {
                          p.display = c
                        })), null == c && (u = p.display, c = "none" === u ? "" :
                        u)), p.display = "inline-block")), n.overflow && (p.overflow =
                      "hidden", d.always((function () {
                        p.overflow = n.overflow[0], p.overflowX = n.overflow[1], p
                          .overflowY = n.overflow[2]
                      }))), l = !1, h) l || (m ? "hidden" in m && (g = m.hidden) : m =
                    Q.access(e, "fxshow", {
                      display: c
                    }), o && (m.hidden = !g), g && he([e], !0), d.done((
                  function () {
                      for (r in g || he([e]), Q.remove(e, "fxshow"), h) M.style(
                        e, r, h[r])
                    }))), l = ft(g ? m[r] : 0, r, d), r in m || (m[r] = l.start,
                    g && (l.end = l.start, l.start = 0))
              }],
              prefilter: function (e, t) {
                t ? dt.prefilters.unshift(e) : dt.prefilters.push(e)
              }
            }), M.speed = function (e, t, n) {
              var r = e && "object" == typeof e ? M.extend({}, e) : {
                complete: n || !n && t || v(e) && e,
                duration: e,
                easing: n && t || t && !v(t) && t
              };
              return M.fx.off ? r.duration = 0 : "number" != typeof r.duration && (r
                .duration in M.fx.speeds ? r.duration = M.fx.speeds[r.duration] : r
                .duration = M.fx.speeds._default), null != r.queue && !0 !== r.queue || (r
                .queue = "fx"), r.old = r.complete, r.complete = function () {
                v(r.old) && r.old.call(this), r.queue && M.dequeue(this, r.queue)
              }, r
            }, M.fn.extend({
              fadeTo: function (e, t, n, r) {
                return this.filter(ce).css("opacity", 0).show().end().animate({
                  opacity: t
                }, e, n, r)
              },
              animate: function (e, t, n, r) {
                var i = M.isEmptyObject(e),
                  o = M.speed(t, n, r),
                  a = function () {
                    var t = dt(this, M.extend({}, e), o);
                    (i || Q.get(this, "finish")) && t.stop(!0)
                  };
                return a.finish = a, i || !1 === o.queue ? this.each(a) : this.queue(o
                  .queue, a)
              },
              stop: function (e, t, n) {
                var r = function (e) {
                  var t = e.stop;
                  delete e.stop, t(n)
                };
                return "string" != typeof e && (n = t, t = e, e = void 0), t && this
                  .queue(e || "fx", []), this.each((function () {
                    var t = !0,
                      i = null != e && e + "queueHooks",
                      o = M.timers,
                      a = Q.get(this);
                    if (i) a[i] && a[i].stop && r(a[i]);
                    else
                      for (i in a) a[i] && a[i].stop && st.test(i) && r(a[i]);
                    for (i = o.length; i--;) o[i].elem !== this || null != e && o[i]
                      .queue !== e || (o[i].anim.stop(n), t = !1, o.splice(i, 1));
                    !t && n || M.dequeue(this, e)
                  }))
              },
              finish: function (e) {
                return !1 !== e && (e = e || "fx"), this.each((function () {
                  var t, n = Q.get(this),
                    r = n[e + "queue"],
                    i = n[e + "queueHooks"],
                    o = M.timers,
                    a = r ? r.length : 0;
                  for (n.finish = !0, M.queue(this, e, []), i && i.stop && i.stop
                    .call(this, !0), t = o.length; t--;) o[t].elem === this && o[
                    t].queue === e && (o[t].anim.stop(!0), o.splice(t, 1));
                  for (t = 0; t < a; t++) r[t] && r[t].finish && r[t].finish.call(
                    this);
                  delete n.finish
                }))
              }
            }), M.each(["toggle", "show", "hide"], (function (e, t) {
              var n = M.fn[t];
              M.fn[t] = function (e, r, i) {
                return null == e || "boolean" == typeof e ? n.apply(this, arguments) :
                  this.animate(ut(t, !0), e, r, i)
              }
            })), M.each({
              slideDown: ut("show"),
              slideUp: ut("hide"),
              slideToggle: ut("toggle"),
              fadeIn: {
                opacity: "show"
              },
              fadeOut: {
                opacity: "hide"
              },
              fadeToggle: {
                opacity: "toggle"
              }
            }, (function (e, t) {
              M.fn[e] = function (e, n, r) {
                return this.animate(t, e, n, r)
              }
            })), M.timers = [], M.fx.tick = function () {
              var e, t = 0,
                n = M.timers;
              for (it = Date.now(); t < n.length; t++)(e = n[t])() || n[t] !== e || n
                .splice(t--, 1);
              n.length || M.fx.stop(), it = void 0
            }, M.fx.timer = function (e) {
              M.timers.push(e), M.fx.start()
            }, M.fx.interval = 13, M.fx.start = function () {
              ot || (ot = !0, lt())
            }, M.fx.stop = function () {
              ot = null
            }, M.fx.speeds = {
              slow: 600,
              fast: 200,
              _default: 400
            }, M.fn.delay = function (e, t) {
              return e = M.fx && M.fx.speeds[e] || e, t = t || "fx", this.queue(t, (
                function (t, n) {
                  var i = r.setTimeout(t, e);
                  n.stop = function () {
                    r.clearTimeout(i)
                  }
                }))
            },
            function () {
              var e = b.createElement("input"),
                t = b.createElement("select").appendChild(b.createElement("option"));
              e.type = "checkbox", m.checkOn = "" !== e.value, m.optSelected = t.selected, (
                  e = b.createElement("input")).value = "t", e.type = "radio", m
                .radioValue = "t" === e.value
            }();
          var ht, pt = M.expr.attrHandle;
          M.fn.extend({
            attr: function (e, t) {
              return G(this, M.attr, e, t, arguments.length > 1)
            },
            removeAttr: function (e) {
              return this.each((function () {
                M.removeAttr(this, e)
              }))
            }
          }), M.extend({
            attr: function (e, t, n) {
              var r, i, o = e.nodeType;
              if (3 !== o && 8 !== o && 2 !== o) return void 0 === e.getAttribute ? M
                .prop(e, t, n) : (1 === o && M.isXMLDoc(e) || (i = M.attrHooks[t
                    .toLowerCase()] || (M.expr.match.bool.test(t) ? ht : void 0)),
                  void 0 !== n ? null === n ? void M.removeAttr(e, t) : i &&
                  "set" in i && void 0 !== (r = i.set(e, n, t)) ? r : (e
                    .setAttribute(t, n + ""), n) : i && "get" in i && null !== (r =
                    i.get(e, t)) ? r : null == (r = M.find.attr(e, t)) ? void 0 : r)
            },
            attrHooks: {
              type: {
                set: function (e, t) {
                  if (!m.radioValue && "radio" === t && E(e, "input")) {
                    var n = e.value;
                    return e.setAttribute("type", t), n && (e.value = n), t
                  }
                }
              }
            },
            removeAttr: function (e, t) {
              var n, r = 0,
                i = t && t.match(F);
              if (i && 1 === e.nodeType)
                for (; n = i[r++];) e.removeAttribute(n)
            }
          }), ht = {
            set: function (e, t, n) {
              return !1 === t ? M.removeAttr(e, n) : e.setAttribute(n, n), n
            }
          }, M.each(M.expr.match.bool.source.match(/\w+/g), (function (e, t) {
            var n = pt[t] || M.find.attr;
            pt[t] = function (e, t, r) {
              var i, o, a = t.toLowerCase();
              return r || (o = pt[a], pt[a] = i, i = null != n(e, t, r) ? a : null,
                pt[a] = o), i
            }
          }));
          var gt = /^(?:input|select|textarea|button)$/i,
            mt = /^(?:a|area)$/i;

          function vt(e) {
            return (e.match(F) || []).join(" ")
          }

          function yt(e) {
            return e.getAttribute && e.getAttribute("class") || ""
          }

          function bt(e) {
            return Array.isArray(e) ? e : "string" == typeof e && e.match(F) || []
          }
          M.fn.extend({
            prop: function (e, t) {
              return G(this, M.prop, e, t, arguments.length > 1)
            },
            removeProp: function (e) {
              return this.each((function () {
                delete this[M.propFix[e] || e]
              }))
            }
          }), M.extend({
            prop: function (e, t, n) {
              var r, i, o = e.nodeType;
              if (3 !== o && 8 !== o && 2 !== o) return 1 === o && M.isXMLDoc(e) || (
                  t = M.propFix[t] || t, i = M.propHooks[t]), void 0 !== n ? i &&
                "set" in i && void 0 !== (r = i.set(e, n, t)) ? r : e[t] = n : i &&
                "get" in i && null !== (r = i.get(e, t)) ? r : e[t]
            },
            propHooks: {
              tabIndex: {
                get: function (e) {
                  var t = M.find.attr(e, "tabindex");
                  return t ? parseInt(t, 10) : gt.test(e.nodeName) || mt.test(e
                    .nodeName) && e.href ? 0 : -1
                }
              }
            },
            propFix: {
              for: "htmlFor",
              class: "className"
            }
          }), m.optSelected || (M.propHooks.selected = {
            get: function (e) {
              var t = e.parentNode;
              return t && t.parentNode && t.parentNode.selectedIndex, null
            },
            set: function (e) {
              var t = e.parentNode;
              t && (t.selectedIndex, t.parentNode && t.parentNode.selectedIndex)
            }
          }), M.each(["tabIndex", "readOnly", "maxLength", "cellSpacing", "cellPadding",
            "rowSpan", "colSpan", "useMap", "frameBorder", "contentEditable"
          ], (function () {
            M.propFix[this.toLowerCase()] = this
          })), M.fn.extend({
            addClass: function (e) {
              var t, n, r, i, o, a, s, l = 0;
              if (v(e)) return this.each((function (t) {
                M(this).addClass(e.call(this, t, yt(this)))
              }));
              if ((t = bt(e)).length)
                for (; n = this[l++];)
                  if (i = yt(n), r = 1 === n.nodeType && " " + vt(i) + " ") {
                    for (a = 0; o = t[a++];) r.indexOf(" " + o + " ") < 0 && (r += o +
                      " ");
                    i !== (s = vt(r)) && n.setAttribute("class", s)
                  } return this
            },
            removeClass: function (e) {
              var t, n, r, i, o, a, s, l = 0;
              if (v(e)) return this.each((function (t) {
                M(this).removeClass(e.call(this, t, yt(this)))
              }));
              if (!arguments.length) return this.attr("class", "");
              if ((t = bt(e)).length)
                for (; n = this[l++];)
                  if (i = yt(n), r = 1 === n.nodeType && " " + vt(i) + " ") {
                    for (a = 0; o = t[a++];)
                      for (; r.indexOf(" " + o + " ") > -1;) r = r.replace(" " + o +
                        " ", " ");
                    i !== (s = vt(r)) && n.setAttribute("class", s)
                  } return this
            },
            toggleClass: function (e, t) {
              var n = typeof e,
                r = "string" === n || Array.isArray(e);
              return "boolean" == typeof t && r ? t ? this.addClass(e) : this
                .removeClass(e) : v(e) ? this.each((function (n) {
                  M(this).toggleClass(e.call(this, n, yt(this), t), t)
                })) : this.each((function () {
                  var t, i, o, a;
                  if (r)
                    for (i = 0, o = M(this), a = bt(e); t = a[i++];) o.hasClass(
                      t) ? o.removeClass(t) : o.addClass(t);
                  else void 0 !== e && "boolean" !== n || ((t = yt(this)) && Q
                    .set(this, "__className__", t), this.setAttribute && this
                    .setAttribute("class", t || !1 === e ? "" : Q.get(this,
                      "__className__") || ""))
                }))
            },
            hasClass: function (e) {
              var t, n, r = 0;
              for (t = " " + e + " "; n = this[r++];)
                if (1 === n.nodeType && (" " + vt(yt(n)) + " ").indexOf(t) > -1)
                  return !0;
              return !1
            }
          });
          var xt = /\r/g;
          M.fn.extend({
            val: function (e) {
              var t, n, r, i = this[0];
              return arguments.length ? (r = v(e), this.each((function (n) {
                  var i;
                  1 === this.nodeType && (null == (i = r ? e.call(this, n, M(
                      this).val()) : e) ? i = "" : "number" == typeof i ? i +=
                    "" : Array.isArray(i) && (i = M.map(i, (function (e) {
                      return null == e ? "" : e + ""
                    }))), (t = M.valHooks[this.type] || M.valHooks[this
                      .nodeName.toLowerCase()]) && "set" in t && void 0 !== t
                    .set(this, i, "value") || (this.value = i))
                }))) : i ? (t = M.valHooks[i.type] || M.valHooks[i.nodeName
                  .toLowerCase()]) && "get" in t && void 0 !== (n = t.get(i,
                "value")) ? n : "string" == typeof (n = i.value) ? n.replace(xt, "") :
                null == n ? "" : n : void 0
            }
          }), M.extend({
            valHooks: {
              option: {
                get: function (e) {
                  var t = M.find.attr(e, "value");
                  return null != t ? t : vt(M.text(e))
                }
              },
              select: {
                get: function (e) {
                  var t, n, r, i = e.options,
                    o = e.selectedIndex,
                    a = "select-one" === e.type,
                    s = a ? null : [],
                    l = a ? o + 1 : i.length;
                  for (r = o < 0 ? l : a ? o : 0; r < l; r++)
                    if (((n = i[r]).selected || r === o) && !n.disabled && (!n
                        .parentNode.disabled || !E(n.parentNode, "optgroup"))) {
                      if (t = M(n).val(), a) return t;
                      s.push(t)
                    } return s
                },
                set: function (e, t) {
                  for (var n, r, i = e.options, o = M.makeArray(t), a = i
                    .length; a--;)((r = i[a]).selected = M.inArray(M.valHooks.option
                    .get(r), o) > -1) && (n = !0);
                  return n || (e.selectedIndex = -1), o
                }
              }
            }
          }), M.each(["radio", "checkbox"], (function () {
            M.valHooks[this] = {
              set: function (e, t) {
                if (Array.isArray(t)) return e.checked = M.inArray(M(e).val(),
                  t) > -1
              }
            }, m.checkOn || (M.valHooks[this].get = function (e) {
              return null === e.getAttribute("value") ? "on" : e.value
            })
          })), m.focusin = "onfocusin" in r;
          var wt = /^(?:focusinfocus|focusoutblur)$/,
            kt = function (e) {
              e.stopPropagation()
            };
          M.extend(M.event, {
            trigger: function (e, t, n, i) {
              var o, a, s, l, c, u, f, d, p = [n || b],
                g = h.call(e, "type") ? e.type : e,
                m = h.call(e, "namespace") ? e.namespace.split(".") : [];
              if (a = d = s = n = n || b, 3 !== n.nodeType && 8 !== n.nodeType && !wt
                .test(g + M.event.triggered) && (g.indexOf(".") > -1 && (m = g.split(
                    "."), g = m.shift(), m.sort()), c = g.indexOf(":") < 0 && "on" +
                  g, (e = e[M.expando] ? e : new M.Event(g, "object" == typeof e &&
                    e)).isTrigger = i ? 2 : 3, e.namespace = m.join("."), e
                  .rnamespace = e.namespace ? new RegExp("(^|\\.)" + m.join(
                    "\\.(?:.*\\.|)") + "(\\.|$)") : null, e.result = void 0, e
                  .target || (e.target = n), t = null == t ? [e] : M.makeArray(t, [
                  e]), f = M.event.special[g] || {}, i || !f.trigger || !1 !== f
                  .trigger.apply(n, t))) {
                if (!i && !f.noBubble && !y(n)) {
                  for (l = f.delegateType || g, wt.test(l + g) || (a = a
                    .parentNode); a; a = a.parentNode) p.push(a), s = a;
                  s === (n.ownerDocument || b) && p.push(s.defaultView || s
                    .parentWindow || r)
                }
                for (o = 0;
                  (a = p[o++]) && !e.isPropagationStopped();) d = a, e.type = o > 1 ?
                  l : f.bindType || g, (u = (Q.get(a, "events") || Object.create(
                    null))[e.type] && Q.get(a, "handle")) && u.apply(a, t), (u = c &&
                    a[c]) && u.apply && J(a) && (e.result = u.apply(a, t), !1 === e
                    .result && e.preventDefault());
                return e.type = g, i || e.isDefaultPrevented() || f._default && !1 !==
                  f._default.apply(p.pop(), t) || !J(n) || c && v(n[g]) && !y(n) && ((
                      s = n[c]) && (n[c] = null), M.event.triggered = g, e
                    .isPropagationStopped() && d.addEventListener(g, kt), n[g](), e
                    .isPropagationStopped() && d.removeEventListener(g, kt), M.event
                    .triggered = void 0, s && (n[c] = s)), e.result
              }
            },
            simulate: function (e, t, n) {
              var r = M.extend(new M.Event, n, {
                type: e,
                isSimulated: !0
              });
              M.event.trigger(r, null, t)
            }
          }), M.fn.extend({
            trigger: function (e, t) {
              return this.each((function () {
                M.event.trigger(e, t, this)
              }))
            },
            triggerHandler: function (e, t) {
              var n = this[0];
              if (n) return M.event.trigger(e, t, n, !0)
            }
          }), m.focusin || M.each({
            focus: "focusin",
            blur: "focusout"
          }, (function (e, t) {
            var n = function (e) {
              M.event.simulate(t, e.target, M.event.fix(e))
            };
            M.event.special[t] = {
              setup: function () {
                var r = this.ownerDocument || this.document || this,
                  i = Q.access(r, t);
                i || r.addEventListener(e, n, !0), Q.access(r, t, (i || 0) + 1)
              },
              teardown: function () {
                var r = this.ownerDocument || this.document || this,
                  i = Q.access(r, t) - 1;
                i ? Q.access(r, t, i) : (r.removeEventListener(e, n, !0), Q
                  .remove(r, t))
              }
            }
          }));
          var Tt = r.location,
            Mt = {
              guid: Date.now()
            },
            St = /\?/;
          M.parseXML = function (e) {
            var t, n;
            if (!e || "string" != typeof e) return null;
            try {
              t = (new r.DOMParser).parseFromString(e, "text/xml")
            } catch (e) {}
            return n = t && t.getElementsByTagName("parsererror")[0], t && !n || M.error(
              "Invalid XML: " + (n ? M.map(n.childNodes, (function (e) {
                return e.textContent
              })).join("\n") : e)), t
          };
          var Ct = /\[\]$/,
            At = /\r?\n/g,
            Dt = /^(?:submit|button|image|reset|file)$/i,
            Nt = /^(?:input|select|textarea|keygen)/i;

          function Et(e, t, n, r) {
            var i;
            if (Array.isArray(t)) M.each(t, (function (t, i) {
              n || Ct.test(e) ? r(e, i) : Et(e + "[" + ("object" == typeof i &&
                null != i ? t : "") + "]", i, n, r)
            }));
            else if (n || "object" !== k(t)) r(e, t);
            else
              for (i in t) Et(e + "[" + i + "]", t[i], n, r)
          }
          M.param = function (e, t) {
            var n, r = [],
              i = function (e, t) {
                var n = v(t) ? t() : t;
                r[r.length] = encodeURIComponent(e) + "=" + encodeURIComponent(null == n ?
                  "" : n)
              };
            if (null == e) return "";
            if (Array.isArray(e) || e.jquery && !M.isPlainObject(e)) M.each(e, (
            function () {
              i(this.name, this.value)
            }));
            else
              for (n in e) Et(n, e[n], t, i);
            return r.join("&")
          }, M.fn.extend({
            serialize: function () {
              return M.param(this.serializeArray())
            },
            serializeArray: function () {
              return this.map((function () {
                var e = M.prop(this, "elements");
                return e ? M.makeArray(e) : this
              })).filter((function () {
                var e = this.type;
                return this.name && !M(this).is(":disabled") && Nt.test(this
                  .nodeName) && !Dt.test(e) && (this.checked || !me.test(e))
              })).map((function (e, t) {
                var n = M(this).val();
                return null == n ? null : Array.isArray(n) ? M.map(n, (
                  function (e) {
                    return {
                      name: t.name,
                      value: e.replace(At, "\r\n")
                    }
                  })) : {
                  name: t.name,
                  value: n.replace(At, "\r\n")
                }
              })).get()
            }
          });
          var Lt = /%20/g,
            jt = /#.*$/,
            It = /([?&])_=[^&]*/,
            Pt = /^(.*?):[ \t]*([^\r\n]*)$/gm,
            Ot = /^(?:GET|HEAD)$/,
            qt = /^\/\//,
            Rt = {},
            Ft = {},
            Ht = "*/".concat("*"),
            Bt = b.createElement("a");

          function Wt(e) {
            return function (t, n) {
              "string" != typeof t && (n = t, t = "*");
              var r, i = 0,
                o = t.toLowerCase().match(F) || [];
              if (v(n))
                for (; r = o[i++];) "+" === r[0] ? (r = r.slice(1) || "*", (e[r] = e[r] ||
                  []).unshift(n)) : (e[r] = e[r] || []).push(n)
            }
          }

          function _t(e, t, n, r) {
            var i = {},
              o = e === Ft;

            function a(s) {
              var l;
              return i[s] = !0, M.each(e[s] || [], (function (e, s) {
                var c = s(t, n, r);
                return "string" != typeof c || o || i[c] ? o ? !(l = c) : void 0 : (t
                  .dataTypes.unshift(c), a(c), !1)
              })), l
            }
            return a(t.dataTypes[0]) || !i["*"] && a("*")
          }

          function Xt(e, t) {
            var n, r, i = M.ajaxSettings.flatOptions || {};
            for (n in t) void 0 !== t[n] && ((i[n] ? e : r || (r = {}))[n] = t[n]);
            return r && M.extend(!0, e, r), e
          }
          Bt.href = Tt.href, M.extend({
            active: 0,
            lastModified: {},
            etag: {},
            ajaxSettings: {
              url: Tt.href,
              type: "GET",
              isLocal: /^(?:about|app|app-storage|.+-extension|file|res|widget):$/.test(
                Tt.protocol),
              global: !0,
              processData: !0,
              async: !0,
              contentType: "application/x-www-form-urlencoded; charset=UTF-8",
              accepts: {
                "*": Ht,
                text: "text/plain",
                html: "text/html",
                xml: "application/xml, text/xml",
                json: "application/json, text/javascript"
              },
              contents: {
                xml: /\bxml\b/,
                html: /\bhtml/,
                json: /\bjson\b/
              },
              responseFields: {
                xml: "responseXML",
                text: "responseText",
                json: "responseJSON"
              },
              converters: {
                "* text": String,
                "text html": !0,
                "text json": JSON.parse,
                "text xml": M.parseXML
              },
              flatOptions: {
                url: !0,
                context: !0
              }
            },
            ajaxSetup: function (e, t) {
              return t ? Xt(Xt(e, M.ajaxSettings), t) : Xt(M.ajaxSettings, e)
            },
            ajaxPrefilter: Wt(Rt),
            ajaxTransport: Wt(Ft),
            ajax: function (e, t) {
              "object" == typeof e && (t = e, e = void 0), t = t || {};
              var n, i, o, a, s, l, c, u, f, d, h = M.ajaxSetup({}, t),
                p = h.context || h,
                g = h.context && (p.nodeType || p.jquery) ? M(p) : M.event,
                m = M.Deferred(),
                v = M.Callbacks("once memory"),
                y = h.statusCode || {},
                x = {},
                w = {},
                k = "canceled",
                T = {
                  readyState: 0,
                  getResponseHeader: function (e) {
                    var t;
                    if (c) {
                      if (!a)
                        for (a = {}; t = Pt.exec(o);) a[t[1].toLowerCase() + " "] =
                          (a[t[1].toLowerCase() + " "] || []).concat(t[2]);
                      t = a[e.toLowerCase() + " "]
                    }
                    return null == t ? null : t.join(", ")
                  },
                  getAllResponseHeaders: function () {
                    return c ? o : null
                  },
                  setRequestHeader: function (e, t) {
                    return null == c && (e = w[e.toLowerCase()] = w[e
                    .toLowerCase()] || e, x[e] = t), this
                  },
                  overrideMimeType: function (e) {
                    return null == c && (h.mimeType = e), this
                  },
                  statusCode: function (e) {
                    var t;
                    if (e)
                      if (c) T.always(e[T.status]);
                      else
                        for (t in e) y[t] = [y[t], e[t]];
                    return this
                  },
                  abort: function (e) {
                    var t = e || k;
                    return n && n.abort(t), S(0, t), this
                  }
                };
              if (m.promise(T), h.url = ((e || h.url || Tt.href) + "").replace(qt, Tt
                  .protocol + "//"), h.type = t.method || t.type || h.method || h
                .type, h.dataTypes = (h.dataType || "*").toLowerCase().match(F) || [
                  ""], null == h.crossDomain) {
                l = b.createElement("a");
                try {
                  l.href = h.url, l.href = l.href, h.crossDomain = Bt.protocol +
                    "//" + Bt.host != l.protocol + "//" + l.host
                } catch (e) {
                  h.crossDomain = !0
                }
              }
              if (h.data && h.processData && "string" != typeof h.data && (h.data = M
                  .param(h.data, h.traditional)), _t(Rt, h, t, T), c) return T;
              for (f in (u = M.event && h.global) && 0 == M.active++ && M.event
                .trigger("ajaxStart"), h.type = h.type.toUpperCase(), h.hasContent = !
                Ot.test(h.type), i = h.url.replace(jt, ""), h.hasContent ? h.data && h
                .processData && 0 === (h.contentType || "").indexOf(
                  "application/x-www-form-urlencoded") && (h.data = h.data.replace(Lt,
                  "+")) : (d = h.url.slice(i.length), h.data && (h.processData ||
                    "string" == typeof h.data) && (i += (St.test(i) ? "&" : "?") + h
                    .data, delete h.data), !1 === h.cache && (i = i.replace(It, "$1"),
                    d = (St.test(i) ? "&" : "?") + "_=" + Mt.guid++ + d), h.url = i +
                  d), h.ifModified && (M.lastModified[i] && T.setRequestHeader(
                    "If-Modified-Since", M.lastModified[i]), M.etag[i] && T
                  .setRequestHeader("If-None-Match", M.etag[i])), (h.data && h
                  .hasContent && !1 !== h.contentType || t.contentType) && T
                .setRequestHeader("Content-Type", h.contentType), T.setRequestHeader(
                  "Accept", h.dataTypes[0] && h.accepts[h.dataTypes[0]] ? h.accepts[h
                    .dataTypes[0]] + ("*" !== h.dataTypes[0] ? ", " + Ht +
                    "; q=0.01" : "") : h.accepts["*"]), h.headers) T.setRequestHeader(
                f, h.headers[f]);
              if (h.beforeSend && (!1 === h.beforeSend.call(p, T, h) || c)) return T
                .abort();
              if (k = "abort", v.add(h.complete), T.done(h.success), T.fail(h.error),
                n = _t(Ft, h, t, T)) {
                if (T.readyState = 1, u && g.trigger("ajaxSend", [T, h]), c) return T;
                h.async && h.timeout > 0 && (s = r.setTimeout((function () {
                  T.abort("timeout")
                }), h.timeout));
                try {
                  c = !1, n.send(x, S)
                } catch (e) {
                  if (c) throw e;
                  S(-1, e)
                }
              } else S(-1, "No Transport");

              function S(e, t, a, l) {
                var f, d, b, x, w, k = t;
                c || (c = !0, s && r.clearTimeout(s), n = void 0, o = l || "", T
                  .readyState = e > 0 ? 4 : 0, f = e >= 200 && e < 300 || 304 === e,
                  a && (x = function (e, t, n) {
                    for (var r, i, o, a, s = e.contents, l = e.dataTypes;
                      "*" === l[0];) l.shift(), void 0 === r && (r = e.mimeType ||
                      t.getResponseHeader("Content-Type"));
                    if (r)
                      for (i in s)
                        if (s[i] && s[i].test(r)) {
                          l.unshift(i);
                          break
                        } if (l[0] in n) o = l[0];
                    else {
                      for (i in n) {
                        if (!l[0] || e.converters[i + " " + l[0]]) {
                          o = i;
                          break
                        }
                        a || (a = i)
                      }
                      o = o || a
                    }
                    if (o) return o !== l[0] && l.unshift(o), n[o]
                  }(h, T, a)), !f && M.inArray("script", h.dataTypes) > -1 && M
                  .inArray("json", h.dataTypes) < 0 && (h.converters[
                    "text script"] = function () {}), x = function (e, t, n, r) {
                    var i, o, a, s, l, c = {},
                      u = e.dataTypes.slice();
                    if (u[1])
                      for (a in e.converters) c[a.toLowerCase()] = e.converters[a];
                    for (o = u.shift(); o;)
                      if (e.responseFields[o] && (n[e.responseFields[o]] = t), !l &&
                        r && e.dataFilter && (t = e.dataFilter(t, e.dataType)), l =
                        o, o = u.shift())
                        if ("*" === o) o = l;
                        else if ("*" !== l && l !== o) {
                      if (!(a = c[l + " " + o] || c["* " + o]))
                        for (i in c)
                          if ((s = i.split(" "))[1] === o && (a = c[l + " " + s[
                              0]] || c["* " + s[0]])) {
                            !0 === a ? a = c[i] : !0 !== c[i] && (o = s[0], u
                              .unshift(s[1]));
                            break
                          } if (!0 !== a)
                        if (a && e.throws) t = a(t);
                        else try {
                          t = a(t)
                        } catch (e) {
                          return {
                            state: "parsererror",
                            error: a ? e : "No conversion from " + l + " to " + o
                          }
                        }
                    }
                    return {
                      state: "success",
                      data: t
                    }
                  }(h, x, T, f), f ? (h.ifModified && ((w = T.getResponseHeader(
                      "Last-Modified")) && (M.lastModified[i] = w), (w = T
                      .getResponseHeader("etag")) && (M.etag[i] = w)), 204 === e ||
                    "HEAD" === h.type ? k = "nocontent" : 304 === e ? k =
                    "notmodified" : (k = x.state, d = x.data, f = !(b = x.error))) :
                  (b = k, !e && k || (k = "error", e < 0 && (e = 0))), T.status = e,
                  T.statusText = (t || k) + "", f ? m.resolveWith(p, [d, k, T]) : m
                  .rejectWith(p, [T, k, b]), T.statusCode(y), y = void 0, u && g
                  .trigger(f ? "ajaxSuccess" : "ajaxError", [T, h, f ? d : b]), v
                  .fireWith(p, [T, k]), u && (g.trigger("ajaxComplete", [T, h]), --M
                    .active || M.event.trigger("ajaxStop")))
              }
              return T
            },
            getJSON: function (e, t, n) {
              return M.get(e, t, n, "json")
            },
            getScript: function (e, t) {
              return M.get(e, void 0, t, "script")
            }
          }), M.each(["get", "post"], (function (e, t) {
            M[t] = function (e, n, r, i) {
              return v(n) && (i = i || r, r = n, n = void 0), M.ajax(M.extend({
                url: e,
                type: t,
                dataType: i,
                data: n,
                success: r
              }, M.isPlainObject(e) && e))
            }
          })), M.ajaxPrefilter((function (e) {
            var t;
            for (t in e.headers) "content-type" === t.toLowerCase() && (e
              .contentType = e.headers[t] || "")
          })), M._evalUrl = function (e, t, n) {
            return M.ajax({
              url: e,
              type: "GET",
              dataType: "script",
              cache: !0,
              async: !1,
              global: !1,
              converters: {
                "text script": function () {}
              },
              dataFilter: function (e) {
                M.globalEval(e, t, n)
              }
            })
          }, M.fn.extend({
            wrapAll: function (e) {
              var t;
              return this[0] && (v(e) && (e = e.call(this[0])), t = M(e, this[0]
                  .ownerDocument).eq(0).clone(!0), this[0].parentNode && t
                .insertBefore(this[0]), t.map((function () {
                  for (var e = this; e.firstElementChild;) e = e
                    .firstElementChild;
                  return e
                })).append(this)), this
            },
            wrapInner: function (e) {
              return v(e) ? this.each((function (t) {
                M(this).wrapInner(e.call(this, t))
              })) : this.each((function () {
                var t = M(this),
                  n = t.contents();
                n.length ? n.wrapAll(e) : t.append(e)
              }))
            },
            wrap: function (e) {
              var t = v(e);
              return this.each((function (n) {
                M(this).wrapAll(t ? e.call(this, n) : e)
              }))
            },
            unwrap: function (e) {
              return this.parent(e).not("body").each((function () {
                M(this).replaceWith(this.childNodes)
              })), this
            }
          }), M.expr.pseudos.hidden = function (e) {
            return !M.expr.pseudos.visible(e)
          }, M.expr.pseudos.visible = function (e) {
            return !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length)
          }, M.ajaxSettings.xhr = function () {
            try {
              return new r.XMLHttpRequest
            } catch (e) {}
          };
          var $t = {
              0: 200,
              1223: 204
            },
            Gt = M.ajaxSettings.xhr();
          m.cors = !!Gt && "withCredentials" in Gt, m.ajax = Gt = !!Gt, M.ajaxTransport((
            function (e) {
              var t, n;
              if (m.cors || Gt && !e.crossDomain) return {
                send: function (i, o) {
                  var a, s = e.xhr();
                  if (s.open(e.type, e.url, e.async, e.username, e.password), e
                    .xhrFields)
                    for (a in e.xhrFields) s[a] = e.xhrFields[a];
                  for (a in e.mimeType && s.overrideMimeType && s.overrideMimeType(e
                      .mimeType), e.crossDomain || i["X-Requested-With"] || (i[
                      "X-Requested-With"] = "XMLHttpRequest"), i) s
                    .setRequestHeader(a, i[a]);
                  t = function (e) {
                      return function () {
                        t && (t = n = s.onload = s.onerror = s.onabort = s
                          .ontimeout = s.onreadystatechange = null, "abort" ===
                          e ? s.abort() : "error" === e ? "number" != typeof s
                          .status ? o(0, "error") : o(s.status, s.statusText) :
                          o($t[s.status] || s.status, s.statusText, "text" !== (
                              s.responseType || "text") || "string" != typeof s
                            .responseText ? {
                              binary: s.response
                            } : {
                              text: s.responseText
                            }, s.getAllResponseHeaders()))
                      }
                    }, s.onload = t(), n = s.onerror = s.ontimeout = t("error"),
                    void 0 !== s.onabort ? s.onabort = n : s.onreadystatechange =
                    function () {
                      4 === s.readyState && r.setTimeout((function () {
                        t && n()
                      }))
                    }, t = t("abort");
                  try {
                    s.send(e.hasContent && e.data || null)
                  } catch (e) {
                    if (t) throw e
                  }
                },
                abort: function () {
                  t && t()
                }
              }
            })), M.ajaxPrefilter((function (e) {
            e.crossDomain && (e.contents.script = !1)
          })), M.ajaxSetup({
            accepts: {
              script: "text/javascript, application/javascript, application/ecmascript, application/x-ecmascript"
            },
            contents: {
              script: /\b(?:java|ecma)script\b/
            },
            converters: {
              "text script": function (e) {
                return M.globalEval(e), e
              }
            }
          }), M.ajaxPrefilter("script", (function (e) {
            void 0 === e.cache && (e.cache = !1), e.crossDomain && (e.type = "GET")
          })), M.ajaxTransport("script", (function (e) {
            var t, n;
            if (e.crossDomain || e.scriptAttrs) return {
              send: function (r, i) {
                t = M("<script>").attr(e.scriptAttrs || {}).prop({
                  charset: e.scriptCharset,
                  src: e.url
                }).on("load error", n = function (e) {
                  t.remove(), n = null, e && i("error" === e.type ? 404 : 200,
                    e.type)
                }), b.head.appendChild(t[0])
              },
              abort: function () {
                n && n()
              }
            }
          }));
          var Ut, Yt = [],
            zt = /(=)\?(?=&|$)|\?\?/;
          M.ajaxSetup({
              jsonp: "callback",
              jsonpCallback: function () {
                var e = Yt.pop() || M.expando + "_" + Mt.guid++;
                return this[e] = !0, e
              }
            }), M.ajaxPrefilter("json jsonp", (function (e, t, n) {
              var i, o, a, s = !1 !== e.jsonp && (zt.test(e.url) ? "url" : "string" ==
                typeof e.data && 0 === (e.contentType || "").indexOf(
                  "application/x-www-form-urlencoded") && zt.test(e.data) && "data");
              if (s || "jsonp" === e.dataTypes[0]) return i = e.jsonpCallback = v(e
                  .jsonpCallback) ? e.jsonpCallback() : e.jsonpCallback, s ? e[s] = e[
                  s].replace(zt, "$1" + i) : !1 !== e.jsonp && (e.url += (St.test(e
                  .url) ? "&" : "?") + e.jsonp + "=" + i), e.converters[
                "script json"] = function () {
                  return a || M.error(i + " was not called"), a[0]
                }, e.dataTypes[0] = "json", o = r[i], r[i] = function () {
                  a = arguments
                }, n.always((function () {
                  void 0 === o ? M(r).removeProp(i) : r[i] = o, e[i] && (e
                      .jsonpCallback = t.jsonpCallback, Yt.push(i)), a && v(o) &&
                    o(a[0]), a = o = void 0
                })), "script"
            })), m.createHTMLDocument = ((Ut = b.implementation.createHTMLDocument("").body)
              .innerHTML = "<form></form><form></form>", 2 === Ut.childNodes.length), M
            .parseHTML = function (e, t, n) {
              return "string" != typeof e ? [] : ("boolean" == typeof t && (n = t, t = !1),
                t || (m.createHTMLDocument ? ((r = (t = b.implementation
                    .createHTMLDocument("")).createElement("base")).href = b.location
                  .href, t.head.appendChild(r)) : t = b), o = !n && [], (i = L.exec(e)) ?
                [t.createElement(i[1])] : (i = Te([e], t, o), o && o.length && M(o)
                  .remove(), M.merge([], i.childNodes)));
              var r, i, o
            }, M.fn.load = function (e, t, n) {
              var r, i, o, a = this,
                s = e.indexOf(" ");
              return s > -1 && (r = vt(e.slice(s)), e = e.slice(0, s)), v(t) ? (n = t, t =
                  void 0) : t && "object" == typeof t && (i = "POST"), a.length > 0 && M
                .ajax({
                  url: e,
                  type: i || "GET",
                  dataType: "html",
                  data: t
                }).done((function (e) {
                  o = arguments, a.html(r ? M("<div>").append(M.parseHTML(e)).find(r) :
                    e)
                })).always(n && function (e, t) {
                  a.each((function () {
                    n.apply(this, o || [e.responseText, t, e])
                  }))
                }), this
            }, M.expr.pseudos.animated = function (e) {
              return M.grep(M.timers, (function (t) {
                return e === t.elem
              })).length
            }, M.offset = {
              setOffset: function (e, t, n) {
                var r, i, o, a, s, l, c = M.css(e, "position"),
                  u = M(e),
                  f = {};
                "static" === c && (e.style.position = "relative"), s = u.offset(), o = M
                  .css(e, "top"), l = M.css(e, "left"), ("absolute" === c || "fixed" ===
                    c) && (o + l).indexOf("auto") > -1 ? (a = (r = u.position()).top, i =
                    r.left) : (a = parseFloat(o) || 0, i = parseFloat(l) || 0), v(t) && (
                    t = t.call(e, n, M.extend({}, s))), null != t.top && (f.top = t.top -
                    s.top + a), null != t.left && (f.left = t.left - s.left + i),
                  "using" in t ? t.using.call(e, f) : u.css(f)
              }
            }, M.fn.extend({
              offset: function (e) {
                if (arguments.length) return void 0 === e ? this : this.each((function (
                  t) {
                  M.offset.setOffset(this, e, t)
                }));
                var t, n, r = this[0];
                return r ? r.getClientRects().length ? (t = r.getBoundingClientRect(),
                  n = r.ownerDocument.defaultView, {
                    top: t.top + n.pageYOffset,
                    left: t.left + n.pageXOffset
                  }) : {
                  top: 0,
                  left: 0
                } : void 0
              },
              position: function () {
                if (this[0]) {
                  var e, t, n, r = this[0],
                    i = {
                      top: 0,
                      left: 0
                    };
                  if ("fixed" === M.css(r, "position")) t = r.getBoundingClientRect();
                  else {
                    for (t = this.offset(), n = r.ownerDocument, e = r.offsetParent || n
                      .documentElement; e && (e === n.body || e === n
                      .documentElement) && "static" === M.css(e, "position");) e = e
                      .parentNode;
                    e && e !== r && 1 === e.nodeType && ((i = M(e).offset()).top += M
                      .css(e, "borderTopWidth", !0), i.left += M.css(e,
                        "borderLeftWidth", !0))
                  }
                  return {
                    top: t.top - i.top - M.css(r, "marginTop", !0),
                    left: t.left - i.left - M.css(r, "marginLeft", !0)
                  }
                }
              },
              offsetParent: function () {
                return this.map((function () {
                  for (var e = this.offsetParent; e && "static" === M.css(e,
                      "position");) e = e.offsetParent;
                  return e || ae
                }))
              }
            }), M.each({
              scrollLeft: "pageXOffset",
              scrollTop: "pageYOffset"
            }, (function (e, t) {
              var n = "pageYOffset" === t;
              M.fn[e] = function (r) {
                return G(this, (function (e, r, i) {
                  var o;
                  if (y(e) ? o = e : 9 === e.nodeType && (o = e.defaultView),
                    void 0 === i) return o ? o[t] : e[r];
                  o ? o.scrollTo(n ? o.pageXOffset : i, n ? i : o.pageYOffset) :
                    e[r] = i
                }), e, r, arguments.length)
              }
            })), M.each(["top", "left"], (function (e, t) {
              M.cssHooks[t] = Ge(m.pixelPosition, (function (e, n) {
                if (n) return n = $e(e, t), Be.test(n) ? M(e).position()[t] +
                  "px" : n
              }))
            })), M.each({
              Height: "height",
              Width: "width"
            }, (function (e, t) {
              M.each({
                padding: "inner" + e,
                content: t,
                "": "outer" + e
              }, (function (n, r) {
                M.fn[r] = function (i, o) {
                  var a = arguments.length && (n || "boolean" != typeof i),
                    s = n || (!0 === i || !0 === o ? "margin" : "border");
                  return G(this, (function (t, n, i) {
                    var o;
                    return y(t) ? 0 === r.indexOf("outer") ? t["inner" +
                        e] : t.document.documentElement["client" + e] :
                      9 === t.nodeType ? (o = t.documentElement, Math.max(
                        t.body["scroll" + e], o["scroll" + e], t.body[
                          "offset" + e], o["offset" + e], o["client" +
                          e])) : void 0 === i ? M.css(t, n, s) : M.style(
                        t, n, i, s)
                  }), t, a ? i : void 0, a)
                }
              }))
            })), M.each(["ajaxStart", "ajaxStop", "ajaxComplete", "ajaxError",
              "ajaxSuccess", "ajaxSend"
            ], (function (e, t) {
              M.fn[t] = function (e) {
                return this.on(t, e)
              }
            })), M.fn.extend({
              bind: function (e, t, n) {
                return this.on(e, null, t, n)
              },
              unbind: function (e, t) {
                return this.off(e, null, t)
              },
              delegate: function (e, t, n, r) {
                return this.on(t, e, n, r)
              },
              undelegate: function (e, t, n) {
                return 1 === arguments.length ? this.off(e, "**") : this.off(t, e ||
                  "**", n)
              },
              hover: function (e, t) {
                return this.mouseenter(e).mouseleave(t || e)
              }
            }), M.each(
              "blur focus focusin focusout resize scroll click dblclick mousedown mouseup mousemove mouseover mouseout mouseenter mouseleave change select submit keydown keypress keyup contextmenu"
              .split(" "), (function (e, t) {
                M.fn[t] = function (e, n) {
                  return arguments.length > 0 ? this.on(t, null, e, n) : this.trigger(t)
                }
              }));
          var Vt = /^[\s\uFEFF\xA0]+|[\s\uFEFF\xA0]+$/g;
          M.proxy = function (e, t) {
              var n, r, i;
              if ("string" == typeof t && (n = e[t], t = e, e = n), v(e)) return r = s.call(
                arguments, 2), i = function () {
                return e.apply(t || this, r.concat(s.call(arguments)))
              }, i.guid = e.guid = e.guid || M.guid++, i
            }, M.holdReady = function (e) {
              e ? M.readyWait++ : M.ready(!0)
            }, M.isArray = Array.isArray, M.parseJSON = JSON.parse, M.nodeName = E, M
            .isFunction = v, M.isWindow = y, M.camelCase = V, M.type = k, M.now = Date.now,
            M.isNumeric = function (e) {
              var t = M.type(e);
              return ("number" === t || "string" === t) && !isNaN(e - parseFloat(e))
            }, M.trim = function (e) {
              return null == e ? "" : (e + "").replace(Vt, "")
            }, void 0 === (n = function () {
              return M
            }.apply(t, [])) || (e.exports = n);
          var Jt = r.jQuery,
            Kt = r.$;
          return M.noConflict = function (e) {
            return r.$ === M && (r.$ = Kt), e && r.jQuery === M && (r.jQuery = Jt), M
          }, void 0 === i && (r.jQuery = r.$ = M), M
        }))
      }
    },
    t = {};

  function n(r) {
    var i = t[r];
    if (void 0 !== i) return i.exports;
    var o = t[r] = {
      exports: {}
    };
    return e[r].call(o.exports, o, o.exports, n), o.exports
  }
  n.n = e => {
    var t = e && e.__esModule ? () => e.default : () => e;
    return n.d(t, {
      a: t
    }), t
  }, n.d = (e, t) => {
    for (var r in t) n.o(t, r) && !n.o(e, r) && Object.defineProperty(e, r, {
      enumerable: !0,
      get: t[r]
    })
  }, n.o = (e, t) => Object.prototype.hasOwnProperty.call(e, t), (() => {
    "use strict";
    var e = n(755),
      t = n.n(e);

    function r(endpoint, data = {}, token = false, method = "GET") {
      return localRaceApi(endpoint, data, method);
    }

// Local leaderboard storage (offline-only).
function loadLocalLeaderboard() {
  try {
    return JSON.parse(localStorage.getItem("local_leaderboard") || "{}") || {};
  } catch (e) {
    return {};
  }
}

async function syncLocalLeaderboardFromDisk() {
  try {
    const e = await r("local-leaderboard", {}, !1, "GET", 2e3);
    e && "object" == typeof e && localStorage.setItem("local_leaderboard", JSON.stringify(e));
  } catch (e) {}
}

function saveLocalLeaderboard(lb) {
  try {
    localStorage.setItem("local_leaderboard", JSON.stringify(lb));
    r("local-leaderboard", {
      data: JSON.stringify(lb)
    }, !1, "POST", 1500).catch((() => {}));
  } catch (e) {}
}

function clearLeaderboardsOnce() {
  const marker = "leaderboards_cleared_20260312_global_wipe_v4";
  try {
    if (localStorage.getItem(marker) === "1") return;
    localStorage.removeItem("best");
    localStorage.removeItem("best_model_track_v2");
    localStorage.removeItem("savedState1");
    localStorage.removeItem("drag");
    localStorage.removeItem("local_leaderboard");
    localStorage.removeItem("model_leaderboard");
    const remove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      if (
        key.startsWith("best__") ||
        key.startsWith("best_model_track_v2__") ||
        key.startsWith("savedState1__") ||
        key.startsWith("drag__") ||
        key.startsWith("local_leaderboard__") ||
        key.startsWith("model_leaderboard__")
      ) remove.push(key);
    }
    remove.forEach((k => localStorage.removeItem(k)));
    r("local-leaderboard/clear", {}, !1, "POST", 1500).catch((() => {}));
    r("model-leaderboard/clear", {}, !1, "POST", 1500).catch((() => {}));
    localStorage.setItem(marker, "1");
  } catch (e) {}
}

let __customSessionLoaded = !1;
let __activeSessionModelId = null;

function __num(v, d = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : d;
}

function __activeSessionPhotoRefToImg(ref) {
  const r = (ref || "").trim();
  if (!r) return "../assets/images/realcar/F1.jpg";
  if (/^https?:\/\//i.test(r)) return r;
  if (/^data:image\/(?:png|jpeg|webp|gif);base64,/i.test(r)) return r;
  return "../" + r.replace(/^\.?\//, "");
}

function __matDensity(name, fallback = 2700) {
  const s = String(name || "").toLowerCase();
  if (s.includes("compacted graphite")) return 7100;
  if (s.includes("cast iron") || s.includes(" iron")) return 7200;
  if (s.includes("carbon")) return 1600;
  if (s.includes("aluminum") || s.includes("aluminium")) return 2700;
  if (s.includes("magnesium")) return 1800;
  if (s.includes("titanium")) return 4500;
  if (s.includes("powdered metal")) return 7600;
  if (s.includes("steel")) return 7800;
  if (s.includes("ferrite")) return 5200;
  if (s.includes("ndfeb")) return 7500;
  if (s.includes("copper")) return 8960;
  return __num(fallback, 2700);
}

function __estimatePowerUnitMassKg(spec, unit) {
  const s = spec || {};
  const eng = s.engine || {};
  const ueRaw = unit && unit.unitEngine ? unit.unitEngine : eng;
  const mode = String(eng.builderUiMode || "standard").toLowerCase();
  const unitCount = Array.isArray(eng.powerUnits) ? eng.powerUnits.length : 0;
  const preferGlobalEngineMaterials = mode !== "multi-motor" && unitCount <= 1;
  const ue = preferGlobalEngineMaterials
    ? Object.assign({}, ueRaw, {
        materials: Object.assign({}, (ueRaw && ueRaw.materials) || {}, eng.materials || {})
      })
    : ueRaw;
  const type = String((unit && unit.type) || ((ue.configuration || {}).layout || "") || "piston").toLowerCase();
  const cfg = ue.configuration || eng.configuration || {};
  const layout = String(cfg.layout || ((eng.configuration || {}).layout) || "i").toLowerCase();
  const cyl = Math.max(1, Math.round(__num(cfg.cylinders, __num((eng.configuration || {}).cylinders, 4))));
  const dispL = Math.max(.001, __num(ue.displacementL, __num(eng.displacementL, 2.0)));
  const mats = ue.materials || eng.materials || {};
  const blockDensity = __matDensity(mats.block || mats.primary, 3200);
  const headDensity = __matDensity(mats.head, 2700);
  const pistonDensity = __matDensity(mats.pistons, 2700);
  const rodDensity = __matDensity(mats.connectingRods, 7600);
  const crankDensity = __matDensity(mats.crankshaft, 7800);
  const primaryDensity = __matDensity(mats.primary, blockDensity);
  function __inductionHardwareMassKg(dispForInduction) {
    const inductionType = String((ue.induction && ue.induction.type) || (eng.induction && eng.induction.type) || "").toLowerCase();
    const turboCountRaw = __num((ue.induction && ue.induction.turboCount), __num((eng.induction && eng.induction.turboCount), 1));
    const turboCount = Math.max(1, Math.round(Number(turboCountRaw) || 1));
    const accessoryScale = Math.max(.3, Math.min(2.0, __num((ue.massModel && ue.massModel.accessoryMassScale01), __num((eng.massModel && eng.massModel.accessoryMassScale01), 1.0))));
    if (inductionType.indexOf("super") >= 0) return (28.0 + 1.8 * dispForInduction) * accessoryScale;
    if (inductionType.indexOf("turbo") >= 0) return (10.0 + 6.0 * turboCount + 1.3 * dispForInduction) * accessoryScale;
    return 0.0;
  }
  function __archMassFactor(layoutName, kind, workingCount) {
    const layoutLc = String(layoutName || "").toLowerCase();
    const count = Math.max(1, Math.round(Number(workingCount) || 1));
    let factor = 1.0;
    if (kind.indexOf("rot") >= 0) factor *= 0.72 + 0.06 * Math.min(6, count);
    else if (layoutLc.indexOf("w") >= 0) factor *= 1.10;
    else if (layoutLc.indexOf("v") >= 0) factor *= 1.04;
    else if (layoutLc.indexOf("flat") >= 0 || layoutLc.indexOf("boxer") >= 0) factor *= 1.02;
    else if (layoutLc.indexOf("i") >= 0) factor *= 1.00;
    return factor;
  }
  function __structuralCombustionMassKg(dispVal, workingCount, layoutName, kind) {
    const disp = Math.max(.001, Number(dispVal) || .001);
    const count = Math.max(1, Math.round(Number(workingCount) || 1));
    const arch = __archMassFactor(layoutName, kind, count);
    const structureScale = Math.max(.3, Math.min(2.0, __num((ue.massModel && ue.massModel.structureMassScale01), __num((eng.massModel && eng.massModel.structureMassScale01), 1.0))));
    const accessoryScale = Math.max(.3, Math.min(2.0, __num((ue.massModel && ue.massModel.accessoryMassScale01), __num((eng.massModel && eng.massModel.accessoryMassScale01), 1.0))));
    if (kind.indexOf("rot") >= 0) {
      const core = 24.0 + 24.0 * disp + 6.8 * count + 7.0 * Math.pow(disp, 1.08);
      const ancillaries = 5.0 + 0.5 * disp;
      return Math.max(12.0, core * arch * structureScale + ancillaries * accessoryScale + __inductionHardwareMassKg(disp));
    }
    const core = 30.0 + 18.0 * disp + 5.4 * count + 4.2 * Math.sqrt(Math.max(0.0, disp * count));
    const ancillaries = 19.0 + 1.4 * disp + 0.7 * count;
    let out = core * arch * structureScale + ancillaries * accessoryScale + __inductionHardwareMassKg(disp);
    if (count <= 2 && disp <= 1.2) {
      const smallDisp01 = Math.max(0.0, Math.min(1.0, disp / 1.2));
      const smallEngineScale = 0.24 + 0.76 * Math.pow(smallDisp01, 0.62);
      out *= smallEngineScale;
    }
    return Math.max(8.0, out);
  }
  const baseEngineKg = __structuralCombustionMassKg(dispL, cyl, layout, type);
  const compositeDensity = .42 * blockDensity + .17 * headDensity + .09 * pistonDensity + .13 * rodDensity + .15 * crankDensity + .04 * primaryDensity;
  const densityRatio = compositeDensity / 5000;
  const densityAdjust = .82 + .13 * densityRatio;
  const singleCombustionKg = baseEngineKg * Math.max(.78, Math.min(1.18, densityAdjust));
  const ev = ue.ev || eng.ev || {};
  const evDiaMm = Math.max(1, __num(ev.motorOuterDiameterMm, __num((eng.ev || {}).motorOuterDiameterMm, 280)));
  const evLenMm = Math.max(1, __num(ev.motorStackLengthMm, __num((eng.ev || {}).motorStackLengthMm, 180)));
  const evMotorMaterial = String(ev.motorMaterial || (eng.ev || {}).motorMaterial || "silicon steel + NdFeB");
  const evDensity = __matDensity(evMotorMaterial, 7600);
  const evRadiusM = .5 * evDiaMm / 1000;
  const evVolM3 = Math.PI * evRadiusM * evRadiusM * (evLenMm / 1000);
  const singleEvKg = Math.max(18, Math.min(260, evVolM3 * evDensity * 1.20 + 14));
  if (type.indexOf("elec") >= 0 || type.indexOf("ev") >= 0 || type.indexOf("motor") >= 0) return singleEvKg;
  if (type.indexOf("rot") >= 0) return Math.max(20, singleCombustionKg * .82);
  return singleCombustionKg;
}

function __customSpecDisplayStats(spec) {
  const s = spec || {};
  const eng = s.engine || {};
  const ev = eng.ev || {};
  const tq = eng.powerTorque || {};
  const ch = s.chassisGeometry || {};
  const mass = ch.mass || {};
  const units = Array.isArray(eng.powerUnits) && eng.powerUnits.length ? eng.powerUnits : [{
    type: String((eng.configuration || {}).layout || "").toLowerCase().indexOf("electric") >= 0 ? "electric" : "piston",
    count: 1
  }];
  const standardSingleUnit = String(eng.builderUiMode || "standard").toLowerCase() !== "multi-motor" && units.length <= 1;
  const readKw = (obj, kwPath, hpPath) => {
    const kw = Math.max(0, __num(obj && obj[kwPath], 0));
    if (kw > 0) return kw;
    const hp = Math.max(0, __num(obj && obj[hpPath], 0));
    return hp > 0 ? (hp / 1.34102209) : 0;
  };
  let sumKw = 0;
  const globalCombKw = readKw(tq, "peakPowerKw", "peakPowerHp");
  const globalEvKw = Math.max(0,
    readKw(ev, "derivedPeakMotorPowerKw", "derivedPeakMotorPowerHp") ||
    readKw(ev, "peakMotorPowerKw", "peakMotorPowerHp")
  );
  for (let i = 0; i < units.length; i++) {
    const u = units[i] || {};
    const c = Math.max(1, Math.round(__num(u.count, 1)));
    const t = String(u.type || "piston").toLowerCase();
    const ue = u.unitEngine || {};
    const utq = ue.powerTorque || {};
    const uev = ue.ev || {};
    const combKw = standardSingleUnit && i === 0
      ? globalCombKw
      : Math.max(0, readKw(utq, "peakPowerKw", "peakPowerHp") || globalCombKw);
    const evKw = standardSingleUnit && i === 0
      ? globalEvKw
      : Math.max(0,
        readKw(uev, "derivedPeakMotorPowerKw", "derivedPeakMotorPowerHp") ||
        readKw(uev, "peakMotorPowerKw", "peakMotorPowerHp") ||
        globalEvKw
      );
    sumKw += c * (t.indexOf("elec") >= 0 || t.indexOf("ev") >= 0 || t.indexOf("motor") >= 0 ? evKw : combKw);
  }
  const hp = Math.max(0, Math.round(sumKw * 1.34102209));
  const kgField = Math.max(0, Math.round(__num(mass.curbMassKg, __num(mass.dinEmptyKg, __num(mass.dryMassKg, 0)))));
  let kgAdjusted = kgField;
  if (window.__pttmSharedMass && typeof window.__pttmSharedMass.deriveDisplayMassKg === "function") {
    kgAdjusted = Math.round(__num(window.__pttmSharedMass.deriveDisplayMassKg(s), kgField));
  } else {
    let engineTotalEstKg = 0,
      firstUnitEstKg = 0;
    for (let i = 0; i < units.length; i++) {
      const u = units[i] || {};
      const c = Math.max(1, Math.round(__num(u.count, 1)));
      const mkg = Math.max(1, __estimatePowerUnitMassKg(s, u));
      if (i === 0) firstUnitEstKg = mkg;
      engineTotalEstKg += c * mkg;
    }
    kgAdjusted = kgField > 0 ? Math.round(Math.max(0, kgField + Math.max(0, engineTotalEstKg - firstUnitEstKg))) : Math.round(engineTotalEstKg);
  }
  const kg = Math.max(0, kgAdjusted);
  return {
    hp: hp,
    kg: kg
  };
}

function __applyActiveSessionSpecToRuntime(data) {
  if (!data || !data.spec || !data.model_name) return !1;
  const s = data.spec || {};
  const slot = 7;
  const eng = s.engine || {};
  const cfg = eng.configuration || {};
  const tq = eng.powerTorque || {};
  const tr = s.transmissionDriveline || {};
  const ch = s.chassisGeometry || {};
  const mass = ch.mass || {};
  const wd = ch.weightDistributionFrontRear || {};
  const tw = s.tiresWheels || {};
  const rear = tw.rear || {};
  const aero = s.aero || {};
  const bodyVisual = (s.bodyworkVisual && typeof s.bodyworkVisual === "object") ? s.bodyworkVisual : ((s.body && typeof s.body === "object") ? s.body : {});
  const spriteBase = String(bodyVisual.spriteBase || "").trim() || "Ferrari F1";
  const gearRatios = Array.isArray(tr.gearRatios) ? tr.gearRatios.filter((x => Number.isFinite(Number(x)))).map((x => Number(x))) : [];
  const safeGears = gearRatios.length ? gearRatios.slice(0, 8) : [2.7, 1.95, 1.59, 1.32, 1.13, 1];

  h[slot].called = String(data.model_name);
  h[slot].img = __activeSessionPhotoRefToImg(data.model_photo_ref);
  h[slot].spriteBase = spriteBase;
  h[slot].gears = safeGears;
  h[slot].finalDrive = Math.max(.1, __num(tr.finalDriveRatio, h[slot].finalDrive));
  h[slot].wheelRadius = Math.max(.2, __num(rear.effectiveRadiusM, h[slot].wheelRadius));
  h[slot].wheelbase = Math.max(1.6, __num(ch.wheelbaseM, h[slot].wheelbase));
  h[slot].centerOfGravityHeight = Math.max(.1, __num(ch.cgHeightM, h[slot].centerOfGravityHeight));
  h[slot].weightDistribution = Math.max(.3, Math.min(.75, __num(wd.rearFrac, h[slot].weightDistribution)));
  h[slot].cdrag = Math.max(.15, __num(aero.dragCoefficientCd, h[slot].cdrag));
  h[slot].frontarea = Math.max(1, __num(aero.frontalAreaM2, h[slot].frontarea));
  h[slot].tireGrip = Math.max(.6, __num(tw.muPeakDry, h[slot].tireGrip));
  h[slot].exhaustPreset = String((s.exhaust && s.exhaust.system) || (s.sound && s.sound.exhaustPreset) || eng.exhaustPreset || (eng.exhaust && eng.exhaust.system) || (eng.sound && eng.sound.exhaustPreset) || s.exhaustPreset || "stock resonated");
  h[slot].exhaustDepth01 = Math.max(.5, Math.min(1.8, __num((eng.exhaust && eng.exhaust.depth01) || (s.sound && s.sound.exhaustDepth01), 1)));
  h[slot].exhaustRing01 = Math.max(.2, Math.min(2.0, __num((eng.exhaust && eng.exhaust.ring01) || (s.sound && s.sound.exhaustRing01), 1)));
  h[slot].exhaustSpace01 = Math.max(0, Math.min(2.0, __num((eng.exhaust && eng.exhaust.space01) || (s.sound && s.sound.exhaustSpace01), 1)));
  h[slot].bodyc = 1;
  h[slot].features = 1;
  h[slot].seats = 2;
  h[slot].engine = 8;

  f[8].name = "Custom Build";
  f[8].torque = Math.max(50, __num(tq.peakTorqueNm, f[8].torque));
  const ev = eng.ev || {};
  const layout = String(cfg.layout || "").toLowerCase();
  const mode = String(ev.powertrainMode || "").toLowerCase();
  const isElectric = layout.indexOf("electric") >= 0 || mode === "electric";
  const redlineCfg = isElectric
    ? (ev.maxRpm || ev.baseRpm || eng.redlineRpm || eng.limiterRpm)
    : (eng.redlineRpm || eng.limiterRpm || ev.maxRpm || ev.baseRpm);
  f[8].redline = Math.max(2e3, __num(redlineCfg, f[8].redline));
  const units = Array.isArray(eng.powerUnits) && eng.powerUnits.length ? eng.powerUnits : [{
    type: isElectric ? "electric" : "piston",
    count: 1,
    unitEngine: eng
  }];
  const firstUnit = units[0] || {};
  const firstUnitMassKg = Math.max(1, __estimatePowerUnitMassKg(s, firstUnit));
  // Do not use inertia proxy (kg*m^2) as mass (kg); keep runtime fallback mass in real kg units.
  f[8].mass = Math.max(40, firstUnitMassKg);

  d[1].mass = Math.max(40, __num(mass.curbMassKg || mass.dinEmptyKg || mass.dryMassKg, d[1].mass));
  const ds = __customSpecDisplayStats(s);
  h[slot].customDisplayHp = ds.hp;
  h[slot].customDisplayMassKg = ds.kg;
  __activeSessionModelId = data.model_id ? String(data.model_id) : null;
  __customSessionLoaded = !0;
  return !0
}

function __preferActiveSessionModelOnStartup(state) {
  if (!state) return;
  // Always launch to Bugatti per product rule; never auto-select custom on startup.
  state.activeModel = 1;
  state.customModelId = null;
  state.showBestFor = 1;
  __customSessionLoaded = !1;
  __activeSessionModelId = null;
}

async function __loadActiveSessionSpecForRuntime() {
  try {
    const s = await r("active-model", {}, !1, "GET", 1200);
    const modelId = s && s.model_id ? String(s.model_id).trim() : "";
    __activeSessionModelId = modelId || null;
    if (!modelId) return;
    const lowerModelId = modelId.toLowerCase();
    if (lowerModelId.startsWith("engine_template_") || lowerModelId.startsWith("shell_template_") || lowerModelId.startsWith("import_engine_") || lowerModelId.startsWith("import_shell_")) {
      __activeSessionModelId = null;
      __customSessionLoaded = !1;
      return;
    }
    if (!lowerModelId.startsWith("oem:")) {
      const customId = modelId.startsWith("custom:") ? modelId.substring(7) : modelId;
      const rec = await r("specs/" + encodeURIComponent(customId), {}, !1, "GET", 1200);
      __applyActiveSessionSpecToRuntime(rec || {});
      return;
    }
    __customSessionLoaded = !1;
  } catch (e) {
    try {
      console.warn("active-model apply failed:", e && e.message ? e.message : e);
    } catch (_) {}
  }
}

const __bgm = {
  tracks: [],
  idx: 0,
  loaded: !1,
  enabled: !0,
  hooks: !1,
  audio: null,
  ctx: null,
  source: null,
  gain: null,
  bassEq: null,
  trebleEq: null,
  comp: null,
  limiter: null,
  analyser: null,
  sampleBuf: null,
  statsByTrack: {},
  riderTimer: null,
  riderGain: 1,
  riderTargetDb: -20,
  riderCurrentDb: -60,
  riderMinGain: .55,
  riderMaxGain: 1.55,
  riderAttackPerSec: .55,
  riderReleasePerSec: .16,
  riderEnabled: !0,
  measureTimer: null,
  measureTrack: "",
  measureCount: 0,
  measureDbSum: 0,
  gainByTrack: {},
  currentTrack: "",
  baseGain: .55,
  targetDb: -20,
  bassBoostDb: 3.5,
  trebleCutDb: -1.75
};

async function __bgmLoadPlaylist() {
  if (__bgm.loaded) return;
  try {
    const out = await r("playlist", {}, !1, "GET", 1500);
    const arr = out && Array.isArray(out.tracks) ? out.tracks : [];
    __bgm.tracks = arr.map((t => t && t.url ? String(t.url) : "")).filter((u => !!u));
  } catch (e) {
    __bgm.tracks = [];
  }
  __bgm.loaded = !0;
}

function __bgmEnsureAudio() {
  if (__bgm.audio) return __bgm.audio;
  const a = new Audio;
  a.preload = "auto";
  a.loop = !1;
  a.volume = .6;
  a.crossOrigin = "anonymous";
  a.addEventListener("ended", (function () {
    __bgmStopMeasure();
    if (!__bgm.tracks.length) return;
    __bgm.idx = (__bgm.idx + 1) % __bgm.tracks.length;
    __bgmPlayCurrent()
  }));
  a.addEventListener("playing", (function () {
    const u = __bgm.currentTrack;
    if (!u) return;
    __bgmApplyTrackGain(u);
    if (!Object.prototype.hasOwnProperty.call(__bgm.gainByTrack, u)) __bgmStartMeasure(u)
  }));
  __bgm.audio = a;
  __bgmInitAudioGraph();
  return a;
}

function __bgmInitAudioGraph() {
  if (__bgm.ctx) return !0;
  const AC = "undefined" != typeof window ? window.AudioContext || window.webkitAudioContext : null;
  if (!AC) return !1;
  try {
    const ctx = new AC,
      src = ctx.createMediaElementSource(__bgm.audio),
      gain = ctx.createGain(),
      bassEq = ctx.createBiquadFilter(),
      trebleEq = ctx.createBiquadFilter(),
      comp = ctx.createDynamicsCompressor(),
      lim = ctx.createDynamicsCompressor(),
      an = ctx.createAnalyser();
    an.fftSize = 2048;
    an.smoothingTimeConstant = .55;
    gain.gain.value = __bgm.baseGain;
    bassEq.type = "lowshelf";
    bassEq.frequency.value = 120;
    bassEq.gain.value = __bgm.bassBoostDb;
    trebleEq.type = "highshelf";
    trebleEq.frequency.value = 3600;
    trebleEq.gain.value = __bgm.trebleCutDb;
    comp.threshold.value = -18;
    comp.knee.value = 18;
    comp.ratio.value = 3;
    comp.attack.value = .02;
    comp.release.value = .20;
    lim.threshold.value = -3;
    lim.knee.value = 0;
    lim.ratio.value = 20;
    lim.attack.value = .003;
    lim.release.value = .08;
    src.connect(gain);
    gain.connect(bassEq);
    bassEq.connect(trebleEq);
    trebleEq.connect(comp);
    comp.connect(lim);
    lim.connect(an);
    an.connect(ctx.destination);
    __bgm.ctx = ctx;
    __bgm.source = src;
    __bgm.gain = gain;
    __bgm.bassEq = bassEq;
    __bgm.trebleEq = trebleEq;
    __bgm.comp = comp;
    __bgm.limiter = lim;
    __bgm.analyser = an;
    __bgm.sampleBuf = new Float32Array(an.fftSize);
    return !0
  } catch (e) {
    return !1
  }
}

function __bgmStopMeasure() {
  __bgm.measureTimer && (clearInterval(__bgm.measureTimer), __bgm.measureTimer = null);
  __bgm.measureTrack = "";
  __bgm.measureCount = 0;
  __bgm.measureDbSum = 0;
}

function __bgmStopPlayback() {
  __bgmStopMeasure();
  __bgmStopRider();
  if (__bgm.audio) try {
    __bgm.audio.pause();
    __bgm.audio.currentTime = 0;
  } catch (e) {}
  if (__bgm.gain && __bgm.ctx) try {
    __bgm.gain.gain.setTargetAtTime(0, __bgm.ctx.currentTime, .05);
  } catch (e) {} else if (__bgm.audio) __bgm.audio.volume = 0;
}

function __bgmApplyTrackGain(u) {
  const trim = Object.prototype.hasOwnProperty.call(__bgm.gainByTrack, u) ? __bgm.gainByTrack[u] : 1;
  const rider = __bgm.riderEnabled ? __bgm.riderGain : 1;
  const finalGain = __bgm.enabled ? Math.max(.16, Math.min(1.6, __bgm.baseGain * trim * rider)) : 0;
  if (!__bgm.statsByTrack[u]) __bgm.statsByTrack[u] = {};
  __bgm.statsByTrack[u].trim = trim;
  __bgm.statsByTrack[u].riderGain = rider;
  __bgm.statsByTrack[u].finalGain = finalGain;
  if (__bgm.gain && __bgm.ctx) {
    __bgm.gain.gain.setTargetAtTime(finalGain, __bgm.ctx.currentTime, .08);
  } else if (__bgm.audio) {
    __bgm.audio.volume = finalGain;
  }
}

function __bgmMeasureDbNow() {
  if (!__bgm.analyser || !__bgm.sampleBuf) return null;
  const b = __bgm.sampleBuf;
  __bgm.analyser.getFloatTimeDomainData(b);
  let s = 0;
  for (let i = 0; i < b.length; i++) s += b[i] * b[i];
  const rms = Math.sqrt(s / Math.max(1, b.length));
  const db = 20 * Math.log10(Math.max(1e-7, rms));
  return Number.isFinite(db) ? db : null;
}

function __bgmStopRider() {
  __bgm.riderTimer && (clearInterval(__bgm.riderTimer), __bgm.riderTimer = null);
}

function __bgmStartRider() {
  if (__bgm.riderTimer || !__bgm.audio || !__bgm.analyser || !__bgm.riderEnabled || !__bgm.enabled) return;
  __bgm.riderTimer = setInterval((function () {
    if (!__bgm.audio || __bgm.audio.paused) return;
    const u = __bgm.currentTrack;
    if (!u) return;
    const db = __bgmMeasureDbNow();
    if (!Number.isFinite(db)) return;
    __bgm.riderCurrentDb = db;
    const targetGain = Math.max(__bgm.riderMinGain, Math.min(__bgm.riderMaxGain, Math.pow(10, (__bgm.riderTargetDb - db) / 20)));
    const rise = targetGain > __bgm.riderGain;
    const rate = rise ? __bgm.riderAttackPerSec : __bgm.riderReleasePerSec;
    const dt = .25;
    const a = 1 - Math.exp(-rate * dt);
    __bgm.riderGain += (targetGain - __bgm.riderGain) * a;
    __bgm.riderGain = Math.max(__bgm.riderMinGain, Math.min(__bgm.riderMaxGain, __bgm.riderGain));
    __bgmApplyTrackGain(u);
    if (!__bgm.statsByTrack[u]) __bgm.statsByTrack[u] = {};
    __bgm.statsByTrack[u].riderDb = db;
  }), 250);
}

function __bgmStartMeasure(u) {
  if (!u || !__bgm.audio || !__bgm.analyser || !__bgm.enabled) return;
  __bgmStopMeasure();
  __bgm.measureTrack = u;
  __bgm.measureTimer = setInterval((function () {
    if (!__bgm.audio || __bgm.measureTrack !== __bgm.currentTrack) return void __bgmStopMeasure();
    if (__bgm.audio.paused) return;
    const db = __bgmMeasureDbNow();
    if (Number.isFinite(db)) {
      __bgm.measureDbSum += db;
      __bgm.measureCount++;
    }
    if (__bgm.measureCount >= 45) {
      const avgDb = __bgm.measureDbSum / Math.max(1, __bgm.measureCount);
      const trim = Math.pow(10, (__bgm.targetDb - avgDb) / 20);
      __bgm.gainByTrack[u] = Math.max(.35, Math.min(2.2, trim));
      if (!__bgm.statsByTrack[u]) __bgm.statsByTrack[u] = {};
      __bgm.statsByTrack[u].avgDb = avgDb;
      __bgm.statsByTrack[u].targetDb = __bgm.targetDb;
      __bgmApplyTrackGain(u);
      try {
        const g = __bgm.statsByTrack[u].finalGain;
        console.info("[BGM] normalized", u, "avgDb=", avgDb.toFixed(1), "targetDb=", __bgm.targetDb.toFixed(1), "trim=", __bgm.gainByTrack[u].toFixed(3), "rider=", __bgm.riderGain.toFixed(3), "finalGain=", Number.isFinite(g) ? g.toFixed(3) : "n/a", "eq(low/hi dB)=", __bgm.bassBoostDb.toFixed(2), "/", __bgm.trebleCutDb.toFixed(2));
      } catch (e) {}
      __bgmStopMeasure();
    }
  }), 100);
}

function __bgmPlayCurrent() {
  if (!__bgm.enabled || !__bgm.tracks.length) return;
  const a = __bgmEnsureAudio();
  const u = __bgm.tracks[__bgm.idx];
  if (!u) return;
  if (__bgm.currentTrack !== u) {
    __bgm.currentTrack = u;
    a.src = u;
  }
  __bgmApplyTrackGain(u);
  __bgmStartRider();
  const p = a.play();
  p && p.catch && p.catch((() => {}));
}

function __bgmNextTrack() {
  if (!__bgm.enabled || !__bgm.tracks.length) return;
  __bgmStopMeasure();
  __bgm.idx = (__bgm.idx + 1) % __bgm.tracks.length;
  __bgmPlayCurrent();
}

function __bgmPrevTrack() {
  if (!__bgm.enabled || !__bgm.tracks.length) return;
  __bgmStopMeasure();
  __bgm.idx = (__bgm.idx - 1 + __bgm.tracks.length) % __bgm.tracks.length;
  __bgmPlayCurrent();
}

async function __bgmPrime() {
  if (!__bgm.enabled) return;
  __bgmEnsureAudio();
  __bgm.ctx && "running" !== __bgm.ctx.state && __bgm.ctx.resume && __bgm.ctx.resume().catch((() => {}));
  __bgmLoadPlaylist().then((() => {
    if (__bgm.tracks.length) __bgmPlayCurrent()
  }))
}

function __bgmInstallHooks() {
  if (__bgm.hooks || "undefined" == typeof document) return;
  __bgm.hooks = !0;
  const h = () => __bgmPrime();
  document.addEventListener("keydown", h, !0);
  document.addEventListener("mousedown", h, !0);
  document.addEventListener("touchstart", h, {
    passive: !0,
    capture: !0
  });
  __bgmLoadPlaylist();
}

function getLocalUser(n) {
  let name = n && n.username ? n.username : localStorage.getItem("username");
  if (!name || !name.trim()) name = "LocalPlayer";
  localStorage.setItem("username", name);
  const key = "local_user_id_" + name.trim().toLowerCase();
  let uid = localStorage.getItem(key);
  if (!uid) {
    uid = "local-" + name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_");
    localStorage.setItem(key, uid);
  }
  return {
    user_id: uid,
    name
  };
}

function getModelTrackKey(trackId, modelId) {
  return trackId + ":" + modelId;
}

function getBestModelTrackKeyForState(gameState) {
  const trackId = Number.isFinite(Number(gameState && gameState.activeTrack)) ? (gameState.activeTrack | 0) : 0;
  const modelKey = leaderboardModelKeyForState(gameState, !1);
  return getModelTrackKey(trackId, modelKey);
}

function parseModelTrackKey(key) {
  const k = String(key || "");
  const i = k.indexOf(":");
  if (i < 0) return {
    track_id: "",
    model_id: ""
  };
  return {
    track_id: k.substring(0, i),
    model_id: k.substring(i + 1)
  };
}

const __customWeightClasses = [{
    id: "go_kart",
    label: "Go-Kart",
    maxKg: 250
  },
  {
    id: "ultralight",
    label: "Ultralight",
    maxKg: 600
  },
  {
    id: "light",
    label: "Lightweight",
    maxKg: 1000
  },
  {
    id: "mid_size",
    label: "Mid-Size",
    maxKg: 1600
  },
  {
    id: "full_size",
    label: "Full-Size",
    maxKg: 2400
  },
  {
    id: "heavy_duty",
    label: "Heavy Duty",
    maxKg: 5000
  },
  {
    id: "industrial_vehicle",
    label: "Industrial Vehicle",
    maxKg: 1 / 0
  }
];

function __customLbWeightClassById(classId) {
  const id = String(classId || "");
  for (let i = 0; i < __customWeightClasses.length; i++) {
    if (__customWeightClasses[i].id === id) return __customWeightClasses[i];
  }
  return null;
}

function __customLbMassKgForState(gameState) {
  const idx = Number.isFinite(Number(gameState && gameState.activeModel)) ? (Number(gameState.activeModel) | 0) : -1;
  if (idx >= 0 && h[idx]) {
    const customKg = __num(h[idx].customDisplayMassKg, 0);
    if (customKg > 0) return customKg;
  }
  try {
    const legacyKg = __num(z(gameState), 0);
    if (legacyKg > 0) return legacyKg;
  } catch (e) {}
  return 0;
}

function __customLbWeightClassForMassKg(massKg) {
  const kg = Math.max(0, __num(massKg, 0));
  for (let i = 0; i < __customWeightClasses.length; i++) {
    const cls = __customWeightClasses[i];
    if (kg <= cls.maxKg) {
      return {
        id: cls.id,
        label: cls.label,
        massKg: Math.round(kg)
      };
    }
  }
  const last = __customWeightClasses[__customWeightClasses.length - 1];
  return {
    id: last.id,
    label: last.label,
    massKg: Math.round(kg)
  };
}

function __customLbWeightClassForState(gameState) {
  return __customLbWeightClassForMassKg(__customLbMassKgForState(gameState));
}

function __customLbWeightClassRangeText(classInfo) {
  const cls = classInfo && classInfo.id ? __customLbWeightClassById(classInfo.id) : null;
  if (!cls) return "Unknown";
  let idx = -1;
  for (let i = 0; i < __customWeightClasses.length; i++) {
    if (__customWeightClasses[i].id === cls.id) {
      idx = i;
      break;
    }
  }
  const minKg = idx <= 0 ? 0 : Math.round(__customWeightClasses[idx - 1].maxKg + 1);
  if (!Number.isFinite(cls.maxKg)) return cls.label + " (" + minKg + "+ kg)";
  const maxKg = Math.round(cls.maxKg);
  return cls.label + " (" + minKg + "-" + maxKg + " kg)";
}

function __customLbWeightClassModelKey(classId) {
  return "custom:all:wc:" + String(classId || "mid_size");
}

function __customLbWeightClassIdFromModelKey(modelKey) {
  const k = String(modelKey || "");
  const p = "custom:all:wc:";
  if (!k.startsWith(p)) return "";
  return k.substring(p.length).trim();
}

function __customLbInferClassIdForEntry(lb, trackId, classFilterId, entry) {
  const e = entry && "object" == typeof entry ? entry : {};
  const directId = String(e.weight_class_id || "").trim();
  if (directId) return directId;
  const massKg = Number(e.weight_class_mass_kg);
  if (Number.isFinite(massKg) && massKg > 0) {
    const byMass = __customLbWeightClassForMassKg(massKg);
    if (byMass && byMass.id) return byMass.id;
  }
  const mid = String(e.model_id || "");
  const uid = String(e.user_id || "");
  if (mid.startsWith("custom:") && !mid.startsWith("custom:all") && lb && "object" == typeof lb) {
    const perModel = getLocalModelTrackList(lb, trackId, mid);
    if (Array.isArray(perModel)) {
      for (let i = 0; i < perModel.length; i++) {
        const p = perModel[i];
        if (!p || "object" != typeof p) continue;
        if (uid && String(p.user_id || "") !== uid) continue;
        const cid = String(p.weight_class_id || "").trim();
        if (cid) return cid;
        const m3 = Number(p.weight_class_mass_kg);
        if (Number.isFinite(m3) && m3 > 0) {
          const byMass = __customLbWeightClassForMassKg(m3);
          if (byMass && byMass.id) return byMass.id;
        }
      }
    }
    const src = getLocalModelTrackList(lb, trackId, "custom:all");
    if (Array.isArray(src)) {
      for (let i = 0; i < src.length; i++) {
        const a = src[i];
        if (!a || "object" != typeof a) continue;
        if (String(a.model_id || "") !== mid) continue;
        if (uid && String(a.user_id || "") !== uid) continue;
        const cid = String(a.weight_class_id || "").trim();
        if (cid) return cid;
        const m2 = Number(a.weight_class_mass_kg);
        if (Number.isFinite(m2) && m2 > 0) {
          const byMass = __customLbWeightClassForMassKg(m2);
          if (byMass && byMass.id) return byMass.id;
        }
      }
    }
  }
  if (mid.startsWith("custom:") && !mid.startsWith("custom:all") && lb && "object" == typeof lb) {
    const inferredModelClass = __customLbInferClassIdForModel(lb, mid);
    if (inferredModelClass) return inferredModelClass;
  }
  return "";
}

function __customLbModelIdFromState(gameState) {
  if (gameState && gameState.customModelId) {
    const raw = String(gameState.customModelId).trim();
    if (raw) return raw.startsWith("custom:") ? raw : ("custom:" + raw);
  }
  if (gameState && Number.isFinite(Number(gameState.activeModel)) && (Number(gameState.activeModel) | 0) === 7) {
    const raw = String(__activeSessionModelId || "").trim();
    if (raw) return raw.startsWith("custom:") ? raw : ("custom:" + raw);
  }
  return "";
}

function __customLbInferClassIdForModel(lb, modelId) {
  const target = String(modelId || "").trim();
  if (!target || !target.startsWith("custom:") || target.startsWith("custom:all")) return "";
  if (!lb || "object" != typeof lb || !lb.byModelTrack || "object" != typeof lb.byModelTrack) return "";
  const classCounts = Object.create(null);
  const bump = (cid) => {
    const id = String(cid || "").trim();
    if (!id) return;
    classCounts[id] = (Number(classCounts[id]) || 0) + 1;
  };
  const keys = Object.keys(lb.byModelTrack);
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    const parsed = parseModelTrackKey(key);
    const keyModel = String(parsed.model_id || "");
    const rows = lb.byModelTrack[key];
    if (!Array.isArray(rows) || rows.length === 0) continue;
    for (let j = 0; j < rows.length; j++) {
      const e = rows[j];
      if (!e || "object" != typeof e) continue;
      const rowModel = String(e.model_id || "");
      const matches = (rowModel && rowModel === target) || (!rowModel && keyModel === target);
      if (!matches) continue;
      const direct = String(e.weight_class_id || "").trim();
      if (direct) {
        bump(direct);
        continue;
      }
      const massKg = Number(e.weight_class_mass_kg);
      if (Number.isFinite(massKg) && massKg > 0) {
        const cls = __customLbWeightClassForMassKg(massKg);
        if (cls && cls.id) bump(cls.id);
      }
    }
  }
  let bestId = "";
  let bestCount = 0;
  const ids = Object.keys(classCounts);
  for (let i = 0; i < ids.length; i++) {
    const id = ids[i];
    const count = Number(classCounts[id]) || 0;
    if (count > bestCount) {
      bestCount = count;
      bestId = id;
    }
  }
  return bestId;
}

function leaderboardModelKeyForState(gameState, aggregateCustom = !1) {
  if (gameState && gameState.customModelId) {
    const raw = String(gameState.customModelId).trim();
    const normalized = raw.startsWith("custom:") ? raw : ("custom:" + raw);
    return aggregateCustom ? "custom:all" : normalized;
  }
  if (gameState && Number.isFinite(Number(gameState.activeModel)) && (Number(gameState.activeModel) | 0) === 7) {
    const raw = String(__activeSessionModelId || "").trim();
    if (raw) {
      const normalized = raw.startsWith("custom:") ? raw : ("custom:" + raw);
      return aggregateCustom ? "custom:all" : normalized;
    }
  }
  if (gameState && Number.isFinite(Number(gameState.activeModel)) && Number(gameState.activeModel) !== m) return "oem:" + String(gameState.activeModel | 0);
  return "oem:1";
}

function leaderboardModelLabel(modelKey) {
  const k = String(modelKey || "");
  if (k === "custom:all") return "All Custom Models";
  const weightClassId = __customLbWeightClassIdFromModelKey(k);
  if (weightClassId) {
    const cls = __customLbWeightClassById(weightClassId);
    if (cls) return "Customs - " + __customLbWeightClassRangeText(cls);
  }
  if (k.startsWith("custom:")) {
    const id = k.substring(7);
    if (__activeSessionModelId && id === String(__activeSessionModelId) && h[7] && h[7].called) return h[7].called;
    return "Custom " + id.substring(0, 12);
  }
  if (k.startsWith("oem:")) {
    const idx = parseInt(k.substring(4), 10);
    if (Number.isFinite(idx) && h[idx] && h[idx].called) return h[idx].called;
  }
  return k || "Unknown Model";
}

function getLocalModelTrackList(lb, trackId, modelId) {
  if (!lb.byModelTrack) lb.byModelTrack = {};
  const key = getModelTrackKey(trackId, modelId);
  if (!lb.byModelTrack[key]) lb.byModelTrack[key] = [];
  return lb.byModelTrack[key];
}

function localLeaderboardCreate(gameState, trackId, modelId, timeMs) {
  const t = Number(timeMs);
  if (!Number.isFinite(t) || t <= 0) return {
    ranked: 0
  };
  let effectiveModelId = String(modelId || "");
  if ((!effectiveModelId.startsWith("custom:") || effectiveModelId.startsWith("custom:all"))
      && gameState
      && Number.isFinite(Number(gameState.activeModel))
      && (Number(gameState.activeModel) | 0) === 7) {
    const sid = String(gameState.customModelId || __activeSessionModelId || "").trim();
    if (sid) effectiveModelId = sid.startsWith("custom:") ? sid : ("custom:" + sid);
  }
  const lb = loadLocalLeaderboard();
  const user = getLocalUser(gameState);
  const list = getLocalModelTrackList(lb, trackId, effectiveModelId);
  const isCustomModel = String(effectiveModelId).startsWith("custom:") && !String(effectiveModelId).startsWith("custom:all");
  const classInfoForRun = isCustomModel ? __customLbWeightClassForState(gameState) : null;
  for (let i = list.length - 1; i >= 0; i--) {
    const v = Number(list[i] && list[i].time);
    if (!Number.isFinite(v) || v <= 0) list.splice(i, 1);
  }

  let entry = list.find(e => e.user_id === user.user_id);
  if (!entry) {
    entry = {
      user_id: user.user_id,
      name: user.name,
      time: t
    };
    if (classInfoForRun && classInfoForRun.id) {
      entry.weight_class_id = classInfoForRun.id;
      entry.weight_class_label = classInfoForRun.label;
      entry.weight_class_mass_kg = classInfoForRun.massKg;
    }
    list.push(entry);
  } else if (t < entry.time) {
    entry.time = t;
    entry.name = user.name;
    if (classInfoForRun && classInfoForRun.id) {
      entry.weight_class_id = classInfoForRun.id;
      entry.weight_class_label = classInfoForRun.label;
      entry.weight_class_mass_kg = classInfoForRun.massKg;
    }
  }

  list.sort((a, b) => a.time - b.time);
  // Maintain aggregate custom-model board separately from per-custom-model boards.
  if (isCustomModel) {
    const modelLabel = leaderboardModelLabel(effectiveModelId);
    const upsertAggregate = (aggKey, classInfo = null) => {
      const agg = getLocalModelTrackList(lb, trackId, aggKey);
      let aEntry = agg.find(e => e.user_id === user.user_id && String(e.model_id || "") === String(effectiveModelId));
      if (!aEntry) {
        aEntry = {
          user_id: user.user_id,
          name: user.name,
          time: t,
          model_id: String(effectiveModelId),
          model_label: modelLabel
        };
        agg.push(aEntry);
      } else if (t < aEntry.time) {
        aEntry.time = t;
        aEntry.name = user.name;
        aEntry.model_id = String(effectiveModelId);
        aEntry.model_label = modelLabel;
      }
      if (classInfo && classInfo.id) {
        aEntry.weight_class_id = classInfo.id;
        aEntry.weight_class_label = classInfo.label;
        aEntry.weight_class_mass_kg = classInfo.massKg;
      }
      agg.sort((a, b) => a.time - b.time);
    };
    upsertAggregate("custom:all", classInfoForRun);
    upsertAggregate(__customLbWeightClassModelKey(classInfoForRun.id), classInfoForRun);
  }
  saveLocalLeaderboard(lb);

  const rank = list.findIndex(e => e.user_id === user.user_id) + 1;
  return {
    ranked: rank
  };
}

function localLeaderboardGetModelTrack(trackId, modelId) {
  const lb = loadLocalLeaderboard();
  let src = getLocalModelTrackList(lb, trackId, modelId);
  const modelKey = String(modelId || "");
  const classFilterId = __customLbWeightClassIdFromModelKey(modelKey);
  if (classFilterId) {
    const allRows = getLocalModelTrackList(lb, trackId, "custom:all");
    const best = new Map();
    if (Array.isArray(allRows) && allRows.length > 0) {
      for (let i = 0; i < allRows.length; i++) {
        const e = allRows[i];
        if (!e || "object" != typeof e) continue;
        const t = Number(e.time);
        if (!Number.isFinite(t) || t <= 0) continue;
        const mid = String(e.model_id || "");
        if (!mid.startsWith("custom:") || mid.startsWith("custom:all")) continue;
        const cid = __customLbInferClassIdForEntry(lb, trackId, classFilterId, e);
        if (String(cid) !== classFilterId) continue;
        const uid = String(e.user_id || "");
        const key = uid + "|" + mid;
        const cur = best.get(key);
        if (!cur || t < Number(cur.time)) {
          const copy = Object.assign({}, e);
          copy.weight_class_id = classFilterId;
          if (!copy.weight_class_label || !String(copy.weight_class_label).trim()) {
            const cls = __customLbWeightClassById(classFilterId);
            copy.weight_class_label = cls ? cls.label : classFilterId;
          }
          best.set(key, copy);
        }
      }
    }
    const rebuilt = Array.from(best.values()).sort(((a, b) => Number(a.time) - Number(b.time)));
    const toSig = (arr) => (Array.isArray(arr) ? arr : []).map((e => `${String(e && e.user_id || "")}|${String(e && e.model_id || "")}|${Number(e && e.time) || 0}|${String(e && e.weight_class_id || "")}`)).join("||");
    const prevSig = toSig(src);
    const nextSig = toSig(rebuilt);
    lb.byModelTrack[getModelTrackKey(trackId, modelId)] = rebuilt;
    src = rebuilt;
    if (prevSig !== nextSig) saveLocalLeaderboard(lb);
  }
  if ((modelKey === "custom:all" || classFilterId) && Array.isArray(src)) {
    let changed = !1;
    const cleaned = [];
    for (let i = 0; i < src.length; i++) {
      const e = src[i];
      if (!e || "object" != typeof e) {
        changed = !0;
        continue;
      }
      const mid = String(e.model_id || "");
      if (!mid.startsWith("custom:") || mid.startsWith("custom:all")) {
        // Legacy malformed aggregate rows can render as "unknown model"; drop them.
        changed = !0;
        continue;
      }
      if (!e.model_label || !String(e.model_label).trim()) {
        e.model_label = leaderboardModelLabel(mid);
        changed = !0;
      }
      if (classFilterId) {
        if (!e.weight_class_id) {
          const inferredId = __customLbInferClassIdForEntry(lb, trackId, classFilterId, e);
          if (!inferredId) {
            changed = !0;
            continue;
          }
          e.weight_class_id = inferredId;
          changed = !0;
        }
        if (String(e.weight_class_id) !== classFilterId) {
          changed = !0;
          continue;
        }
        if (!e.weight_class_label || !String(e.weight_class_label).trim()) {
          const cls = __customLbWeightClassById(classFilterId);
          e.weight_class_label = cls ? cls.label : classFilterId;
          changed = !0;
        }
      }
      cleaned.push(e);
    }
    if (changed) {
      lb.byModelTrack[getModelTrackKey(trackId, modelId)] = cleaned;
      saveLocalLeaderboard(lb);
    }
  }
  const list = getLocalModelTrackList(lb, trackId, modelId).slice().filter(e => Number.isFinite(Number(e && e.time)) && Number(e.time) > 0);
  list.sort((a, b) => a.time - b.time);
  return list;
}

function localLeaderboardGetUser(userId) {
  const lb = loadLocalLeaderboard();
  const byModelTrack = lb.byModelTrack || {};
  const entries = [];
  Object.keys(byModelTrack).forEach(k => {
    byModelTrack[k].forEach(e => {
      const parts = parseModelTrackKey(k);
      const trackNum = parseInt(parts.track_id, 10);
      entries.push({
        track_id: Number.isFinite(trackNum) ? trackNum : -1,
        model_id: parts.model_id,
        user_id: e.user_id,
        name: e.name,
        time: e.time
      });
    });
  });

  const users = new Map();
  entries.forEach(e => {
    if (!users.has(e.user_id)) users.set(e.user_id, e.name || e.user_id);
  });

  const bestPerUserModel = {};
  const bestPerUserTrack = {};
  users.forEach((_, uid) => {
    bestPerUserModel[uid] = {};
    bestPerUserTrack[uid] = {};
  });

  entries.forEach(e => {
    if (!bestPerUserModel[e.user_id]) {
      bestPerUserModel[e.user_id] = {};
      bestPerUserTrack[e.user_id] = {};
    }
    if (!Number.isFinite(bestPerUserModel[e.user_id][e.model_id]) || e.time < bestPerUserModel[e.user_id][e.model_id]) {
      bestPerUserModel[e.user_id][e.model_id] = e.time;
    }
    if (e.track_id >= 0 && (!Number.isFinite(bestPerUserTrack[e.user_id][e.track_id]) || e.time < bestPerUserTrack[e.user_id][e.track_id])) {
      bestPerUserTrack[e.user_id][e.track_id] = e.time;
    }
  });

  const modelIds = new Set();
  entries.forEach(e => modelIds.add(e.model_id));
  const model_ranks = {};
  modelIds.forEach((mId => {
    const ranked = [];
    Object.keys(bestPerUserModel).forEach(uid => {
      const t = Number(bestPerUserModel[uid][mId]);
      if (isFinite(t)) ranked.push({
        uid,
        time: t
      });
    });
    ranked.sort((a, b) => a.time - b.time);
    ranked.forEach((r, idx) => {
      if (r.uid === userId) model_ranks[mId] = idx + 1;
    });
  }));

  const trackIds = new Set();
  entries.forEach(e => {
    if (e.track_id >= 0) trackIds.add(e.track_id);
  });
  const track_ranks = {};
  trackIds.forEach((tId => {
    const ranked = [];
    Object.keys(bestPerUserTrack).forEach(uid => {
      const t = Number(bestPerUserTrack[uid][tId]);
      if (isFinite(t)) ranked.push({
        uid,
        time: t
      });
    });
    ranked.sort((a, b) => a.time - b.time);
    ranked.forEach((r, idx) => {
      if (r.uid === userId) track_ranks[tId] = idx + 1;
    });
  }));

  const overallScores = [];
  Object.keys(bestPerUserTrack).forEach(uid => {
    const vals = Object.values(bestPerUserTrack[uid] || {});
    const total = vals.length ? vals.reduce(((sum, t) => sum + (isFinite(t) ? t : 1e12)), 0) : 1e12;
    overallScores.push({
      uid,
      total
    });
  });
  overallScores.sort((a, b) => a.total - b.total);
  let overall_rank = 0;
  overallScores.forEach((r, idx) => {
    if (r.uid === userId) overall_rank = idx + 1;
  });

  return {
    overall_rank,
    model_ranks,
    track_ranks
  };
}
async function i(e, t, n = !1) {
      var i = {
        name: e,
        password: t
      };
      n && (i.email = n);
      try {
        return await r("user/create", i, !1, "POST"), !0
      } catch (e) {
        return e
      }
    }
    async function o(e, t) {
      try {
        return await r("user/edit", t, e, "POST"), !0
      } catch (e) {
        return e
      }
    }
    async function a(e, t) {
      return await o(e, {
        name: t
      })
    }
    async function s(e, t) {
      return await o(e, {
        email: t
      })
    }
    async function l(e, t) {
      return await o(e, {
        password: t
      })
    }
    const c = stockTimeTargets,
      u = structuredClone(stockTracks),
      f = enginePresets,
      d = bodyMaterials,
      h = structuredClone(stockCars),
      p = brakePresets,
      g = motorPresets,
      m = h.length,
      v = document.getElementById("ctx") || ("undefined" != typeof window && window.__PISTON_AUDIO_ONLY__ ? document.createElement("canvas") : null),
      y = v.width,
      b = v.height,
      x = v.getContext("2d");

    const stockTrackLayer = lightweightRaceGraphics ? new StockTrackLayer(v) : null;
    const __BASE_TRACK_COUNT = u.length;

    function __reloadCustomTracksCatalog() {
      for (; u.length > __BASE_TRACK_COUNT;) u.pop();
      const e = readTracks();
      for (let t = 0; t < e.length; t++) {
        const n = normalizeTrack(e[t], t);
        n && u.push(n)
      }
    }

    function __isCustomTrackIndex(e) {
      return !!(u[e] && u[e].customTrack && u[e].customGeometry)
    }

    function __initCustomTrackLapState(state) {
      resetCheckpoints(state, u[state.activeTrack]);
    }

    function __customTrackUpdateCheckpoints(state, previousX, previousY, x, y) {
      updateCheckpoints(state, u[state.activeTrack], { x: previousX, y: previousY }, { x, y });
    }

    function __customTrackBoundaryTouched(state) {
      const track = u[state.activeTrack];
      return Boolean(track?.customTrack && touchesBoundary(state, track, _(state)));
    }

    __reloadCustomTracksCatalog();

    function w(e) {
      return e / 600 * b
    }

    function k(e) {
      return e / 1e3 * y
    }
    x.lineJoin = "round";
    class T {
      constructor(e, t = -1) {
        t >= 0 ? (this.version = 1, this.model = t, this.loopsPerRecord = 4, this.data =
          e) : (this.version = e.version, this.model = e.model, this.data = e.data, this
            .loopsPerRecord = e.loopsPerRecord), this.img = new Image, this.img.src =
          "../assets/images/" + ((h[this.model] && h[this.model].spriteBase) ? h[this.model].spriteBase : h[this.model].called) + ".png"
      }
      toObj() {
        return {
          version: this.version,
          model: this.model,
          loopsPerRecord: this.loopsPerRecord,
          data: this.data
        }
      }
      getCurrentLoopInfo(e, t) {
        if (120 == t) var n = Math.round(e / 2),
          r = Math.floor(n / 4);
        else {
          n = e, r = Math.floor(e / 4 / 2);
          var i = Math.floor(e / 4)
        }
        var c = 0,
          u = 0,
          f = 0;
        var g = Array.isArray(this.data) ? this.data : [];
        var p = Math.max(1, Math.round(4 / Math.max(1, this.loopsPerRecord)));
        var o = r * p,
          a = (r + 1) * p;
        var s = Array.isArray(g[o]) ? g[o] : null,
          l = Array.isArray(g[a]) ? g[a] : null;
        if (!s && g.length > 0) s = Array.isArray(g[g.length - 1]) ? g[g.length - 1] : [0, 0, 0];
        if (!l && s) l = [s[0], s[1], s[2]];
        if (s && l && s.length >= 3 && l.length >= 3) {
          if (120 != t)
            if (i % 2 == 0) l = [(s[0] + l[0]) / 2, (s[1] + l[1]) / 2, (s[2] + l[2]) / 2];
            else s = [(s[0] + l[0]) / 2, (s[1] + l[1]) / 2, (s[2] + l[2]) / 2];
          Math.abs(l[2] - s[2]) > Math.abs(l[2] + 2 * Math.PI - s[2]) && (l[2] += 2 * Math.PI), Math.abs(l[2] - s[2]) > Math.abs(l[2] - 2 * Math.PI - s[2]) && (l[2] -= 2 * Math.PI);
          c = ((4 - n % 4) * s[2] + n % 4 * l[2]) / 4, u = ((4 - n % 4) * s[0] + n % 4 * l[0]) / 4, f = ((4 - n % 4) * s[1] + n % 4 * l[1]) / 4
        }
        return {
          dir: c,
          x: u,
          y: f,
          img: this.img
        }
      }
    }

    function __pistonRenderDragSplits(e) {
      if (!e || (e.activeTrack | 0) !== dragStripTrackIndex) return;
      const t = e.__dragStripSplits || {};
      x.save();
      x.fillStyle = "rgba(0,0,0,.86)";
      x.fillRect(k(10), w(110), k(245), w(160));
      x.strokeStyle = "#552020";
      x.lineWidth = k(2);
      x.strokeRect(k(10), w(110), k(245), w(160));
      x.fillStyle = "#FFFFFF";
      x.font = k(13).toString() + "px courier";
      x.fillText("DRAG SPLITS", k(22), w(132));
      x.font = k(11).toString() + "px courier";
      const n = [
        ["0-60 mph", formatDragSplit(t.mph60Ms)],
        ["0-100 mph", formatDragSplit(t.mph100Ms)],
        ["100-200 kph", formatDragSplit(t.kph100to200Ms)],
        ["1/4 mile", formatDragSplit(t.quarterMs)],
        ["1/2 mile", formatDragSplit(t.halfMs)],
        ["1 km", formatDragSplit(t.kmMs)]
      ];
      for (let r = 0; r < n.length; r++) {
        const i = 154 + 16 * r;
        x.fillStyle = "#FFFFFF";
        x.fillText(n[r][0], k(22), w(i));
        x.fillStyle = "#cc4b4b";
        x.fillText(n[r][1], k(145), w(i))
      }
      x.fillStyle = "#cfcfcf";
      x.font = k(9).toString() + "px courier";
      x.fillText(t.started ? "start: first movement" : "waiting for movement", k(22), w(256));
      x.restore()
    }
    let careerRun = null;

    function handleFinishCrossing(state, user) {
      if (careerRun) return;
      const result = finishLap(state, user);
      if (!result) return;
      const { valid, trackId, lapTimeMs, personalBest } = result;
      __pistonSend({
        type: "replay_lap_result",
        track_id: trackId,
        lap_time_ms: lapTimeMs,
        personal_best: personalBest,
      });
      if (!valid) return;
      const { ranked } = localLeaderboardCreate(
        state, state.activeTrack, leaderboardModelKeyForState(state, false), lapTimeMs
      );
      if (!ranked) return;
      const ordinal = ["", "1ST", "2ND", "3RD"][ranked] || ranked + "TH";
      state.timeshow = "RANKED " + ordinal + "!";
      state.bigTimeShowing = state.loop + 120;
      se("leaderboard", state, user);
      se("overall", state, user);
    }

    const A = (document.getElementById("ctx2") || ("undefined" != typeof window && window.__PISTON_AUDIO_ONLY__ ? document.createElement("canvas") : null)).getContext("2d");
    const E = new Image;
    E.src = "../assets/images/rpm.png";
    const L = new Image;
    L.src = "../assets/images/red.png";
    const j = new Image;
    j.src = "../assets/images/yellow.png";
    const I = new Image;
    I.src = "../assets/images/green.png";
    const P = new Image;
    P.src = "../assets/images/false.png";
    var O = [];
    O.push(new Image), O[0].src = "../assets/images/banner.png", O.push(new Image), O[1].src =
      "../assets/images/banner2.png";
    var q = {};

    function F(e, t, n) {
      return e - n < t && t < e + n
    }
    function __pistonHudAvg(e, t, n, r = .5) {
      if (!Number.isFinite(n)) return n;
      e.__pistonHudAvgState || (e.__pistonHudAvgState = {});
      const i = e.__pistonHudAvgState[t];
      if (!Number.isFinite(i)) return e.__pistonHudAvgState[t] = n, n;
      const o = 1 / 120,
        a = 1 - Math.exp(-o / Math.max(.05, r)),
        s = i + (n - i) * Math.max(0, Math.min(1, a));
      return e.__pistonHudAvgState[t] = s, s
    }

    function H(e, t = !1) {
      ! function (e) {
        if (stockTrackLayer?.draw(e.tiledTrack, k(e.x), w(e.y), y, b)) {
          x.clearRect(0, 0, y, b);
        } else {
          x.fillStyle = "#818286";
          x.fillRect(0, 0, y, b);
          if (e.tiledTrack.loaded) e.tiledTrack.draw(e, x);
        }
        x.fillStyle = "#000000";
      }(e), function (e) {
          if (lightweightRaceGraphics || !(e.showMiniMap && e.activeModel != m)) return;
          const t = .03,
            n = u[e.activeTrack] || {},
            r = !!(n.customTrack && n.customGeometry);
          if (!r && n.file) q[e.activeTrack] || (q[e.activeTrack] = new Image, q[e.activeTrack].src = n.file);
          if (A.fillStyle = "#818286", A.fillRect(0, 0, 150, 90), r) {
            const n = e.activeTrack,
              r0 = u[n] && u[n].customGeometry ? u[n].customGeometry : {},
              m0 = u[n] && u[n].customMask ? u[n].customMask : null,
              i = Array.isArray(r0.boundarySegments) ? r0.boundarySegments : [],
              o = r0.startFinishSegment || null,
              a = Array.isArray(r0.checkpointSegments) ? r0.checkpointSegments : [];
            m0 && m0.dataUrl && !m0.ready && !m0.loading && ensureMaskLoaded(u[n]);
            const s = (n, r) => ({
              x: 75 + (n - e.x) * t,
              y: 45 + (r - e.y) * t
            });
            const l = (e, n, r) => {
              for (let i = 0; i < r.length; i++) {
                const o = s(r[i].p1.x, r[i].p1.y),
                  a = s(r[i].p2.x, r[i].p2.y);
                A.strokeStyle = e, A.lineWidth = n, A.beginPath(), A.moveTo(o.x, o.y), A.lineTo(a.x, a.y), A.stroke()
              }
            };
            if (m0 && m0.ready && m0.image) {
              const e = s(0, 0),
                t = s(u[n].width, u[n].height);
              A.save(), A.globalAlpha = .85, A.imageSmoothingEnabled = !1, A.drawImage(m0.image, e.x, e.y, t.x - e.x, t.y - e.y), A.restore()
            }
            l("#f9e49c", 1.2, i), l("#4db4ff", 1.2, a), o && l("#ff5a5a", 1.8, [o]), A.fillStyle = "#000000", A.fillRect(72.5, 42.5, 5, 5)
          } else q[e.activeTrack] && (A.drawImage(q[e.activeTrack], 75 - e.x *
            t, 45 - e.y * t, n.width * t, n.height * t), A
            .fillStyle = "#000000", A.fillRect(72.5, 42.5, 5, 5))
        }(e),
        function (e) {
          x.strokeStyle = "rgb(120,120,120)", !lightweightRaceGraphics && e.maxDriftLength > 0 && (B(e.driftMarks.fr, e.x,
            e.y), B(e.driftMarks.fl, e.x, e.y), B(e.driftMarks.br, e.x, e.y), B(e
            .driftMarks.bl, e.x, e.y))
        }(e),
        function (e) {
          if (lightweightRaceGraphics || !e.smokeGraphics || e.maxSmokeVolume <= 0) {
            e.smokes.length = 0;
            return;
          }
          if (!e.smokes.length) return;
          x.globalAlpha = .5;
          for (var t = 0, n = 0; n < e.smokes.length; n++) e.smokes[n].render(e, x) || n === t && t++;
          t > 0 && e.smokes.splice(0, t), x.fillStyle = "#000000"
        }(e), x.translate(k(500), w(300)), x.globalAlpha = .5,
        function (e, t, n) {
          try {
            W(n[0].x - e, n[0].y - t, n[0].dir, n[0].img)
          } catch (e) {}
          try {
            W(n[1].x - e, n[1].y - t, n[1].dir, n[1].img)
          } catch (e) {}
        }(e.x, e.y, e.loopGhostInfo(e.loop)), x.globalAlpha = 1, e.activeModel == m ? (x
          .translate(k(-500), w(-300)), $(e)) : (function (e, t) {
            const i0 = __carSpriteWheelDims(e);
            var n = i0.height,
              r = i0.width;
            X(t.fl.x, t.fl.y, r, n, e), X(t.fr.x, t.fr.y, r, n, e)
          }(e, _(e)), W(0, 0, e.dir, e.carImg), x.translate(k(-500), w(-300)), $(e),
          function (e) {
            var t, n, r, i, o;
            x.fillStyle = "#000000", x.font = k(20).toString() + "px georgia",
              function (e) {
                x.translate(k(910), w(470)), x.fillRect(0, 0, k(80), w(50)), x.fillStyle =
                  "#FFFFFF", x.fillText(formatLapTime(e.timermili), k(17), w(20)), x.translate(k(-910), w(
                    -470))
              }(e),
              function (e) {
                x.fillStyle = "#000000", x.fillRect(k(10), w(10), k(200), w(40)), x.fillRect(
                    k(10), w(60), k(200), w(40)), x.fillStyle = "#FFFFFF",
                  function (e) {
                    9999999 == e.bestLap.time ? x.fillText("Best            NA", k(20), w(
                      37)) : x.fillText("Best            " + formatLapResult(e.bestLap.time, e.bestLap
                        .invalid), k(20), w(37))
                  }(e),
                  function (e) {
                    9999999 == e.previousLap.time ? x.fillText("Prev            NA", k(20), w(
                      87)) : x.fillText("Prev            " + formatLapResult(e.previousLap.time, e
                      .previousLap.invalid), k(20), w(87))
                  }(e)
              }(e), __pistonRenderDragSplits(e),
              function (e) {
                e.online ? x.fillStyle = "#00FF00" : x.fillStyle = "#FF0000", x.fillRect(k(
                    800), w(580), k(150), w(10)), x.font = k(10).toString() + "px courier", x
                  .fillStyle = "#000000", e.online ? x.fillText("Online", k(842), w(588)) : x
                  .fillText("Offline", k(842), w(588))
              }(e),
              function (e) {
                const t0 = e.__physicsConnected && Number.isFinite(e.__pistonSpeedMps) ? e.__pistonSpeedMps : V(e)[0],
                  n0 = J(e),
                  t = t0,
                  n = __pistonHudAvg(e, "rpm", n0),
                  rModel = f[h[e.activeModel].engine].redline,
                  r = Number.isFinite(e.__pistonHudRedline) && e.__pistonHudRedline > 1200 ? e.__pistonHudRedline : rModel;
                x.translate(k(900), w(500)), x.fillRect(k(-100), w(20), k(150), w(60)), x
                  .fillRect(k(30), w(50), k(40), w(50)),
                  function (e, t, n) {
                    x.fillStyle = e > .9 * t ? "#FF0000" : "#FFFFFF", x.fillText(n, k(45), w(
                      95))
                  }(n, r, e.gear),
                  function (e) {
                    x.font = k(40).toString() + "px courier", x.fillStyle = "#FFFFFF", x
                      .fillText(Math.abs(Math.round(2.2369362921 * e)), k(-90), w(65))
                  }(t),
                  function (e, t) {
                    x.fillStyle = "#000000", x.drawImage(E, 0, 0, k(100), w(100)), x
                      .translate(k(49.25), w(53)),
                      function (e, t) {
                        var n = 4 * e / t - 200;
                        x.rotate(n), x.fillRect(0, 0, k(3), w(35)), x.rotate(-n)
                      }(e, t),
                      function (e) {
                        var t = e / 1e3;
                        if (x.font = "bold " + k(10).toString() + "px georgia", t < 10)
                          for (var n = 0; n <= t; n++) {
                            var r = 4 * n / t - 475;
                            x.fillText(n, Math.cos(r) * w(36) - 2, Math.sin(r) * w(36))
                          } else
                            for (n = 0; n <= t; n += 2) r = 4 * n / t - 475, x.fillText(n,
                              Math.cos(r) * w(36) - 4, Math.sin(r) * w(36))
                      }(t), x.translate(k(-49.25), w(-53))
                  }(n, r, e.gear), x.translate(k(-900), w(-500))
              }(e), o = e.tractionControlLevel, x.font = k(15).toString() + "px georgia", x
              .fillRect(k(910), w(451), k(80), w(20)), x.fillStyle = "#FFFFFF", x.fillText(
                "TCS Lvl:" + ((o - 1) / .25 - 1), k(917), w(466)), x.fillRect(k(914), w(455),
                k(18 * ((o - 1) / .25 - 1)), w(12)), n = e.brakePressed, r = e.ebrakePressed,
              i = e.acceleratorPressed, n || r ? (x.fillStyle = "#FF0000", x.fillRect(k(910),
                w(440), k(80), w(10))) : 1 == i && (x.fillStyle = 1 == r ? "#FFFF00" :
                "#00FF00", x.fillRect(k(910), w(440), k(80), w(10))), x.fillStyle = "#000000",
              function (e) {
                "drag" != e.timeshow.substring(0, 4) && (x.font = k(100).toString() +
                  "px georgia", x.fillText(e.timeshow, k(310), w(330)))
              }(e), t = e.touched, x.font = k(20).toString() + "px georgia", t && (x
                .fillStyle = "rgb(150,0,0)", x.fillRect(k(10), w(110), k(200), w(40)), x
                .fillStyle = "#FFFFFF", x.fillText("Lap invalidated", k(37), w(137))), e
              .checkpoint2 && (x.fillStyle = "rgb(0,150,0)", x.fillRect(k(210), w(10), k(40),
                w(40)), x.fillStyle = "#FFFFFF", x.fillText("2", k(224), w(35)))
          }(e),
          function (e) {
            "drag" == e.timeshow.substring(0, 4) && ("dragred" == e.timeshow && x.drawImage(L,
              k(880), w(20), k(100), w(100)), "dragyellow" == e.timeshow && x.drawImage(j,
              k(880), w(20), k(100), w(100)), "draggreen" == e.timeshow && x.drawImage(I,
              k(880), w(20), k(100), w(100)), "dragfalse" == e.timeshow && x.drawImage(P,
              k(880), w(20), k(100), w(100)))
          }(e), __pistonRenderSharedUi(e))
    }

    function B(e, t, n) {
      for (var r = -1, i = 0, o = e.length; i < o; i++) r == e[i].loop - 1 ? x.lineTo(k(e[i]
        .x - t), w(e[i].y - n)) : (x.stroke(), x.moveTo(k(e[i].x - t), w(e[i].y - n)), x
        .beginPath()), r = e[i].loop
    }

    function W(e, t, n, r, i = 43, o = 20) {
      if (!r) return;
      if (void 0 !== r.complete && !r.complete) return;
      if (void 0 !== r.naturalWidth && r.naturalWidth <= 0) return;
      try {
        x.translate(k(e), w(t)), x.rotate(n), x.drawImage(r, k(-i / 2), w(-o / 2), k(i), w(o)),
          x.rotate(-n), x.translate(k(-e), w(-t))
      } catch (e) {}
    }

    function _(e) {
      const t = Math.sin(e.dir),
        n = Math.cos(e.dir);
      if (0 == e.activeModel) var r = 9,
        i = 5.625;
      else r = 7.5, i = 5.25;
      return {
        fl: {
          x: n * r + Math.cos(e.dir + Math.PI / 2) * i,
          y: t * r + Math.sin(e.dir + Math.PI / 2) * i
        },
        fr: {
          x: n * r - Math.cos(e.dir + Math.PI / 2) * i,
          y: t * r - Math.sin(e.dir + Math.PI / 2) * i
        },
        bl: {
          x: n * -r + Math.cos(e.dir + Math.PI / 2) * i,
          y: t * -r + Math.sin(e.dir + Math.PI / 2) * i
        },
        br: {
          x: n * -r - Math.cos(e.dir + Math.PI / 2) * i,
          y: t * -r - Math.sin(e.dir + Math.PI / 2) * i
        }
      }
    }

    function X(e, t, n, r, i) {
      x.translate(e, t), x.rotate(i.dir + i.wheelAngle), x.fillRect(k(-n / 2), w(-r / 2), k(
        n), w(r)), x.rotate(-(i.dir + i.wheelAngle)), x.translate(-e, -t)
    }

    function __carSpriteWheelDims(e) {
      const t = h[e.activeModel] || h[0] || {};
      const n = String(t.spriteBase || t.called || "").toLowerCase();
      // Tire rectangle rendering is intentionally fixed by sprite category.
      // Do not derive from builder/runtime tire size variables.
      if (n.indexOf("f1") >= 0 || n.indexOf("formula") >= 0) return {
        width: 7,
        height: 4
      };
      if (n.indexOf("truck") >= 0 || n.indexOf("industrial") >= 0) return {
        width: 6,
        height: 3.5
      };
      if (n.indexOf("kart") >= 0 || n.indexOf("go kart") >= 0) return {
        width: 4,
        height: 2.5
      };
      if (n.indexOf("motorcycle") >= 0 || n.indexOf("bike") >= 0) return {
        width: 3,
        height: 2
      };
      if (e && e.customModelId) return {
        width: 4,
        height: 2.5
      };
      return {
        width: 5,
        height: 3
      }
    }

    function $(e) {
      u[e.activeTrack].bannerList.forEach((function (t) {
        W(t.x - e.x, t.y - e.y, t.dir * Math.PI / 180, O[t.type], t.width, t.height)
      }))
    }
    const G = 2 * Math.random() * Math.PI;

    function U(e, t) {
      e.length > t && e.splice(0, e.length - t)
    }
    class Y {
      constructor(e, t, n, r, i = !0) {
        .8 == r.grip ? (this.offroad = 1, i && (e.smokes.push(new Y(e, t, n, r, !1)), e
            .smokes.push(new Y(e, t, n, r, !1)), e.smokes.push(new Y(e, t, n, r, !
              1))), this.color = r.str) : (this.offroad = .5, this.color = r.str), this.x =
          t + 40 * Math.random() * this.offroad - 20 * this.offroad, this.y = n + 40 * Math
          .random() * this.offroad - 20 * this.offroad, this.d = e.dir - Math.PI, this.d <
          G ? this.hit = 1 : this.hit = -1, this.size = 3, this.speed = .5 * Math.random() +
          .2
      }
      render(e, t) {
        this.speed *= .99;
        if (F(500, this.x - e.x, 500) && F(300, this.y - e.y, 300)) {
          t.fillStyle = this.color;
          t.fillRect(k(this.x - e.x), w(this.y - e.y), this.size, this.size);
        }
        if (e.pause) return;
        if ((this.d > G && this.hit === 1) || (this.d < G && this.hit === -1)) this.hit = 0;
        this.x += Math.cos(this.d) * this.speed;
        this.y += Math.sin(this.d) * this.speed;
        if (this.size <= .5) return false;
        this.size -= 1 / this.offroad / 200;
        return true;
      }
    }

    function z(e) {
      const customSlot = h[e.activeModel];
      const customKg = customSlot ? __num(customSlot.customDisplayMassKg, 0) : 0;
      if (customKg > 0) return customKg;
      const t = f[h[e.activeModel].engine],
        n = g[h[e.activeModel].motor];
      return t.mass * h[e.activeModel].engineUsedCheck + d[h[e.activeModel].bodyc].mass + 50 *
        h[e.activeModel].features + 50 * h[e.activeModel].seats + h[e.activeModel].seats * h[e
          .activeModel].features * 10 + n.mass * h[e.activeModel].numOfMotors
    }

    function V(e) {
      var t = Math.sin(e.dir),
        n = Math.cos(e.dir);
      return [n * e.vlat + t * e.v, -t * e.vlat + n * e.v]
    }

    function J(e, t = !1, n = !1) {
      if (!t && !n && e.__physicsConnected && Number.isFinite(e.__pistonHudRpm)) return e.__pistonHudRpm;
      if (!t && !n && e.__physicsConnected && Number.isFinite(e.__pistonRpm)) return e.__pistonRpm;
      t || (t = V(e)[0]);
      const r = t / h[e.activeModel].wheelRadius,
        i = r * h[e.activeModel].gears[e.gear - 1] * h[e.activeModel].finalDrive * 60 / (2 *
          Math.PI);
      return n ? [r, i] : i
    }

    function K(e) {
      const [t, n] = V(e), r = h[e.activeModel].wheelbase, i = r * h[e.activeModel]
        .weightDistribution, o = r * (1 - h[e.activeModel].weightDistribution);
      return [Math.atan2(n + e.turnv * i, Math.abs(t)) - e.wheelAngle * Math.sign(t), Math
        .atan2(n - e.turnv * o, Math.abs(t))
      ]
    }

    function Q(e, t, n) {
      const r = f[h[e.activeModel].engine].redline;
      return t + e.gear > 0 && t + e.gear < h[e.activeModel].gears.length + 1 && (n = n * h[e
          .activeModel].gears[e.gear + t - 1] / h[e.activeModel].gears[e.gear - 1], e
        .gear += t, n > r && (n = r)), n
    }

    const __pistonWs = {
      ws: null,
      connected: !1,
      lastState: null,
      lastStateClientMs: 0,
      lastCar: "",
      initSeq: 0,
      needsRaceInit: !0,
      pausedShutdown: !1
    };
    const __pistonFrameDebug = {
      lastLoopMs: 0,
      lastGapLogMs: 0,
      lastLongTaskLogMs: 0,
      lastAudioLogMs: 0,
      lastWsGapLogMs: 0,
      gapThresholdMs: 90,
      workThresholdMs: 32
    };

    function __pistonNowMs() {
      return "undefined" != typeof performance && performance.now ? performance.now() : Date.now()
    }

    function __pistonFrameDebugPageHidden() {
      return "undefined" != typeof document && ("hidden" === document.visibilityState || !0 === document.hidden)
    }

    function __pistonFrameDebugPageFocused() {
      return "undefined" == typeof document || "function" != typeof document.hasFocus || document.hasFocus()
    }

    function __pistonFrameDebugIsActiveRace(e) {
      if (!e || e.pause || __pistonWs.pausedShutdown) return !1;
      const s = __pistonWs.lastState || {};
      const speed = Number.isFinite(s.speed_mps) ? Math.abs(Number(s.speed_mps)) : Number.isFinite(e.__pistonSpeedMps) ? Math.abs(Number(e.__pistonSpeedMps)) : Number.isFinite(e.v) ? Math.abs(Number(e.v)) : 0;
      return speed > 1 || !!(e.acceleratorPressed || e.brakePressed || e.leftPressed || e.rightPressed || e.ebrakePressed)
    }

    function __pistonFrameDebugIgnoreGap(gapMs, e) {
      if (__pistonFrameDebugPageHidden()) return !0;
      if (!__pistonFrameDebugIsActiveRace(e)) return !0;
      if (!__pistonFrameDebugPageFocused() && gapMs > 450) return !0;
      return gapMs > 850 && gapMs < 1150 && !__pistonFrameDebugPageFocused()
    }

    function __pistonFrameDebugResetClock() {
      __pistonFrameDebug.lastLoopMs = 0;
      __pistonFrameDebug.lastWsGapLogMs = 0
    }

    if ("undefined" != typeof document && !__pistonFrameDebug.visibilityHooksInstalled) {
      __pistonFrameDebug.visibilityHooksInstalled = !0;
      try {
        document.addEventListener("visibilitychange", __pistonFrameDebugResetClock);
        "undefined" != typeof window && (window.addEventListener("focus", __pistonFrameDebugResetClock), window.addEventListener("pageshow", __pistonFrameDebugResetClock))
      } catch (e) {}
    }

    function __pistonFrameDebugSnapshot(e) {
      const s = __pistonWs.lastState || {};
      const speed = Number.isFinite(s.speed_mps) ? Number(s.speed_mps) : Number.isFinite(e && e.__pistonSpeedMps) ? Number(e.__pistonSpeedMps) : Number.isFinite(e && e.v) ? Number(e.v) : 0;
      return {
        car: __pistonWs.lastCar || s.car || "",
        model: e && Number.isFinite(e.activeModel) ? e.activeModel : null,
        track: e && Number.isFinite(e.activeTrack) ? e.activeTrack : null,
        loop: e && Number.isFinite(e.loop) ? e.loop : null,
        speed_mph: Math.round(10 * speed * 2.2369362920544) / 10,
        throttle: e && e.acceleratorPressed ? 1 : 0,
        brake: e && e.brakePressed ? 1 : 0,
        steer_left: !!(e && e.leftPressed),
        steer_right: !!(e && e.rightPressed),
        steer_cmd: Math.round(1000 * keyboardControls.steering) / 1000,
        smoke_count: e && Array.isArray(e.smokes) ? e.smokes.length : null,
        drift_count: e && e.driftMarks ? ((e.driftMarks.fr && e.driftMarks.fr.length || 0) + (e.driftMarks.fl && e.driftMarks.fl.length || 0) + (e.driftMarks.br && e.driftMarks.br.length || 0) + (e.driftMarks.bl && e.driftMarks.bl.length || 0)) : null,
        ghost_count: e && Array.isArray(e.currentGhostData) ? e.currentGhostData.length : null,
        physics_age_ms: __pistonWs.lastStateClientMs ? Math.round(__pistonNowMs() - __pistonWs.lastStateClientMs) : null,
        sim_t: Number.isFinite(s.t) ? Math.round(1000 * s.t) / 1000 : null,
        yaw_rate: Number.isFinite(s.yaw_rate) ? Math.round(1000 * s.yaw_rate) / 1000 : null,
        abs_active: !!s.abs_active,
        tc_active: !!s.tc_active,
        boost_bar: Number.isFinite(s.boost_bar) ? Math.round(1000 * s.boost_bar) / 1000 : null
      }
    }

    function __pistonFrameDebugStart(e) {
      const now = __pistonNowMs();
      const gap = __pistonFrameDebug.lastLoopMs ? now - __pistonFrameDebug.lastLoopMs : 0;
      __pistonFrameDebug.lastLoopMs = now;
      if (gap > __pistonFrameDebug.gapThresholdMs && !__pistonFrameDebugIgnoreGap(gap, e) && now - __pistonFrameDebug.lastGapLogMs > 1000) {
        __pistonFrameDebug.lastGapLogMs = now;
        console.error("[PistonFrameGap] browser race loop stalled", Object.assign({
          gap_ms: Math.round(10 * gap) / 10
        }, __pistonFrameDebugSnapshot(e)))
      }
      return now
    }

    function __pistonFrameDebugWork(label, startMs, e) {
      const elapsed = __pistonNowMs() - startMs;
      if (elapsed > __pistonFrameDebug.workThresholdMs) {
        console.error("[PistonFrameGap] slow race-loop work: " + label, Object.assign({
          work_ms: Math.round(10 * elapsed) / 10
        }, __pistonFrameDebugSnapshot(e)))
      }
    }

    function __pistonInstallLongTaskObserver() {
      if ("undefined" == typeof PerformanceObserver || __pistonFrameDebug.longTaskObserver) return;
      try {
        const obs = new PerformanceObserver((list) => {
          const now = __pistonNowMs();
          if (now - __pistonFrameDebug.lastLongTaskLogMs < 750) return;
          const entries = list.getEntries();
          for (let i = 0; i < entries.length; i++) {
            const entry = entries[i];
            if (!entry || entry.duration < 50) continue;
            if (__pistonFrameDebugPageHidden()) continue;
            __pistonFrameDebug.lastLongTaskLogMs = now;
            const attribution = Array.isArray(entry.attribution) ? entry.attribution.map((a => ({
              name: a && a.name || "",
              type: a && a.entryType || "",
              container: a && a.containerType || ""
            }))) : [];
            console.error("[PistonFrameGap] browser long task", {
              duration_ms: Math.round(10 * entry.duration) / 10,
              start_ms: Math.round(10 * entry.startTime) / 10,
              attribution: attribution,
              physics_age_ms: __pistonWs.lastStateClientMs ? Math.round(now - __pistonWs.lastStateClientMs) : null,
              car: __pistonWs.lastCar || (__pistonWs.lastState && __pistonWs.lastState.car) || ""
            });
            break
          }
        });
        obs.observe({
          entryTypes: ["longtask"]
        });
        __pistonFrameDebug.longTaskObserver = obs
      } catch (e) {}
    }

    __pistonInstallLongTaskObserver();
    const __pistonBoostDebug = {
      initSeq: -1,
      globalPrevBar: 0,
      motorPrevBar: {},
      printedInitInfo: !1
    };
    function __pistonResetBoostDebug(t) {
      __pistonBoostDebug.initSeq = Number.isFinite(t) ? (t | 0) : -1, __pistonBoostDebug.globalPrevBar = 0, __pistonBoostDebug.motorPrevBar = {}, __pistonBoostDebug.printedInitInfo = !1
    }
    function __pistonCheckBoostStartNotification(t) {
      if (!t || "state" !== t.type) return;
      const eps = 1e-4;
      const seq = Number.isFinite(t.init_seq) ? (t.init_seq | 0) : -1;
      seq !== __pistonBoostDebug.initSeq && __pistonResetBoostDebug(seq);
      const car = "string" == typeof t.car ? t.car : "unknown";
      const rpm = Number.isFinite(t.rpm) ? t.rpm : 0;
      const th = Number.isFinite(t.throttle_eff) ? t.throttle_eff : Number.isFinite(t.throttle_in) ? t.throttle_in : 0;
      if (!__pistonBoostDebug.printedInitInfo) try {
        const ind = "string" == typeof t.induction_type ? t.induction_type : "unknown";
        const mb = Number.isFinite(t.max_boost_bar) ? Math.max(0, t.max_boost_bar) : 0;
        console.info("[PistonDebug] Engine init | car=%s induction=%s max_boost=%.3f bar (%.1f psi)", car, ind, mb, 14.5037738 * mb), __pistonBoostDebug.printedInitInfo = !0
      } catch (e) {}
      const gNow = Number.isFinite(t.boost_bar) ? Math.max(0, t.boost_bar) : 0;
      const gPrev = Number.isFinite(__pistonBoostDebug.globalPrevBar) ? Math.max(0, __pistonBoostDebug.globalPrevBar) : 0;
      if (gNow > eps && gPrev <= eps) try {
        console.info("[PistonDebug] Boost started | car=%s boost=%.3f bar (%.1f psi) rpm=%.0f throttle=%.2f", car, gNow, 14.5037738 * gNow, rpm, th)
      } catch (e) {}
      __pistonBoostDebug.globalPrevBar = gNow;
      const motors = Array.isArray(t.motor_states) ? t.motor_states : [];
      for (let i = 0; i < motors.length; i++) {
        const ms = motors[i] || {};
        const idx = Number.isFinite(ms.index) ? (ms.index | 0) : i + 1;
        const key = String(idx);
        const mNow = Number.isFinite(ms.boost_bar) ? Math.max(0, ms.boost_bar) : 0;
        const mPrev = Number.isFinite(__pistonBoostDebug.motorPrevBar[key]) ? Math.max(0, __pistonBoostDebug.motorPrevBar[key]) : 0;
        if (mNow > eps && mPrev <= eps) try {
          const mType = "string" == typeof ms.type ? ms.type : "unknown";
          const mRpm = Number.isFinite(ms.rpm) ? ms.rpm : rpm;
          console.info("[PistonDebug] Motor boost started | car=%s motor=%d type=%s boost=%.3f bar (%.1f psi) rpm=%.0f throttle=%.2f", car, idx, mType, mNow, 14.5037738 * mNow, mRpm, th)
        } catch (e) {}
        __pistonBoostDebug.motorPrevBar[key] = mNow
      }
    }
    const __pistonPanel = {
      root: null,
      canvas: null,
      ctx: null,
      smooth: {},
      lastTsMs: 0,
      digitalTsSec: 0,
      digital: null
    };
    const __pistonStrip = {
      root: null,
      canvas: null,
      ctx: null,
      lastTsMs: 0,
      slowPos: null,
      slowFire: null,
      slowCycleRad: 0,
      slotOrder: null,
      mapInitSeq: -1
    };
    const __pistonFailureUi = {
      root: null,
      hideTimer: null,
      seen: {},
      initSeq: -1
    };
    const __PISTON_AUDIO_SYSTEM_ENABLED = !1;
    const __pistonAudio = {
      ctx: null,
      proc: null,
      master: null,
      limiter: null,
      enabled: !0,
      rpm: 0,
      throttle: 0,
      carName: "",
      compression: 10,
      cylinders: 8,
      displacementL: 2.0,
      displacementPerCylL: 0.25,
      active: !1,
      firePhase: 0,
      bankToggle: 0,
      fireIndex: 0,
      carrierPhase: 0,
      rumblePhase: 0,
      mechPhase: 0,
      mechTickPhase: 0,
      intakePhase: 0,
      turboPhase: 0,
      pulseEnvL: 0,
      pulseEnvR: 0,
      overrunEnv: 0,
      mechTickEnvL: 0,
      mechTickEnvR: 0,
      mechThrumEnv: 0,
      exhaustGrowlEnvL: 0,
      exhaustGrowlEnvR: 0,
      exhaustGrowlPhase: 0,
      exhaustPreset: "stock_resonated",
      exhaustLoudness: 1.0,
      exhaustPulseGain: 1,
      exhaustPulseDecay: 1,
      exhaustPulseNoise: .33,
      exhaustPulseSharpness: 1,
      exhaustPulseSampleGain: 1,
      exhaustNoiseSmooth: .14,
      exhaustNoiseLp: 0,
      exhaustHarmonicWeights: [1, 0, 0, 0, 0, 0],
      transientAttackMs: 5.5,
      transientReleaseMs: 14.0,
      highHarmTilt: 1.0,
      noiseBandwidth01: .60,
      exhaustGrowlGain: 1,
      exhaustGrowlLow: .96,
      exhaustGrowlMid: .18,
      exhaustGrowlSub: .10,
      exhaustDepth01: 1.0,
      exhaustRing01: 1.0,
      exhaustSpace01: 1.0,
      exhaustDamping01: .55,
      exhaustDriveWhineGain: .82,
      exhaustStereoSkew: .02,
      exhaustIrregularity: .10,
      cycleJitterAmp: 0,
      cycleJitterTime: 0,
      bankDriftL: 0,
      bankDriftR: 0,
      torsionBurstEnv: 0,
      exhaustTurbLp: 0,
      prevSmoothThrottle: 0,
      pulseSlewL: 0,
      pulseSlewR: 0,
      pureToneDrift: 0,
      smoothRpm: 0,
      smoothThrottle: 0,
      smoothCompression: 10,
      smoothCylinders: 8,
      smoothDisplacementL: 2.0,
      smoothDisplacementPerCylL: 0.25,
      smoothEngineFiringHz: 0,
      smoothExhaustPulseHz: 0,
      smoothExhaustResHz: 0,
      filtLpL: 0,
      filtLpR: 0,
      filtBpL: 0,
      filtBpR: 0,
      intakeLpL: 0,
      intakeLpR: 0,
      turboLpL: 0,
      turboLpR: 0,
      mechLpL: 0,
      mechLpR: 0,
      turboSpool: 0,
      inductionType: "NA",
      maxBoostBar: 0,
      boostBar: 0,
      turboSpoolTarget: 0,
      fuelCut: !1,
      ecuThrottle: 0,
      speedMps: 0,
      gear: 1,
      lastGear: 1,
      clutchEngagement: 1,
      slipAbs: 0,
      tractionUtil: 0,
      lateralForceN: 0,
      tcReduction: 0,
      absReduction: 0,
      pistonCycleHz: 0,
      engineFiringHz: 0,
      exhaustPulseHz: 0,
      exhaustResHz: 0,
      exhaustEgtK: 850,
      exhaustBackpressurePa: 0,
      turboFailureOpenHeaderActive: !1,
      lastRpm: 0,
      lastThrottle: 0,
      popBurst: 0,
      popEnvL: 0,
      popEnvR: 0,
      popLpL: 0,
      popLpR: 0,
      samplePulse: null,
      samplePop: null,
      sampleRate: 44100,
      samplesRequested: !1,
      voices: [],
      driveWhinePhase: 0,
      driveWhineLpL: 0,
      driveWhineLpR: 0,
      exhaustMode2Phase: 0,
      exhaustMode3Phase: 0,
      crankTorsionPhase: 0,
      crankTorsionEnv: 0,
      blockRingEnvL: 0,
      blockRingEnvR: 0,
      blockRingPhase1: 0,
      blockRingPhase2: 0,
      envDelayBufL: null,
      envDelayBufR: null,
      envDelayIdx: 0,
      envDelayLenA: 0,
      envDelayLenB: 0,
      envDelayLenG: 0,
      envRefLpL: 0,
      envRefLpR: 0,
      exhaustCoreLpL: 0,
      exhaustCoreLpR: 0,
      shiftThunkEnv: 0,
      clutchChatterEnv: 0,
      tireNoisePhase: 0,
      tireTonePhase: 0,
      tireNoiseLpL: 0,
      tireNoiseLpR: 0,
      tireColorLpL: 0,
      tireColorLpR: 0,
      tireScrubEnv: 0,
      tireSquealEnv: 0,
      primed: !1,
      hooks: !1
    };
    function __pistonAudioShutdown(keepEnabled = !1) {
      const prevEnabled = !!__pistonAudio.enabled;
      try {
        if (__pistonAudio.master && __pistonAudio.ctx) {
          __pistonAudio.master.gain.setTargetAtTime(0, __pistonAudio.ctx.currentTime, .01);
        }
      } catch (e) {}
      try {
        if (__pistonAudio.proc && __pistonAudio.proc.disconnect) __pistonAudio.proc.disconnect();
      } catch (e) {}
      try {
        if (__pistonAudio.limiter && __pistonAudio.limiter.disconnect) __pistonAudio.limiter.disconnect();
      } catch (e) {}
      try {
        if (__pistonAudio.master && __pistonAudio.master.disconnect) __pistonAudio.master.disconnect();
      } catch (e) {}
      try {
        if (__pistonAudio.ctx && __pistonAudio.ctx.close) __pistonAudio.ctx.close();
      } catch (e) {}
      __pistonAudio.ctx = null;
      __pistonAudio.proc = null;
      __pistonAudio.master = null;
      __pistonAudio.limiter = null;
      __pistonAudio.active = !1;
      __pistonAudio.enabled = keepEnabled ? prevEnabled : !1;
      __pistonAudio.primed = !1;
      __pistonAudio.voices = [];
      __pistonAudio.popBurst = 0;
      __pistonAudio.popEnvL = 0;
      __pistonAudio.popEnvR = 0;
      __pistonAudio.crankTorsionEnv = 0;
      __pistonAudio.torsionBurstEnv = 0;
      __pistonAudio.blockRingEnvL = 0;
      __pistonAudio.blockRingEnvR = 0;
      __pistonAudio.cycleJitterAmp = 0;
      __pistonAudio.cycleJitterTime = 0;
      __pistonAudio.bankDriftL = 0;
      __pistonAudio.bankDriftR = 0;
      __pistonAudio.exhaustTurbLp = 0;
      __pistonAudio.prevSmoothThrottle = 0;
      __pistonAudio.pulseSlewL = 0;
      __pistonAudio.pulseSlewR = 0;
      __pistonAudio.pureToneDrift = 0;
      __pistonAudio.samplePulse = null;
      __pistonAudio.samplePop = null;
      __pistonAudio.samplesRequested = !1;
      __pistonAudio.envDelayBufL = null;
      __pistonAudio.envDelayBufR = null;
      __pistonAudio.envDelayIdx = 0;
      __pistonAudio.envDelayLenA = 0;
      __pistonAudio.envDelayLenB = 0;
      __pistonAudio.envDelayLenG = 0;
      __pistonAudio.exhaustCoreLpL = 0;
      __pistonAudio.exhaustCoreLpR = 0;
    }

    function __pistonEnsurePanel() {
      if (__pistonPanel.root || "undefined" == typeof document || !document.body) return;
      const e = document.createElement("div");
      e.id = "piston-shared-panel", e.style.position = "fixed", e.style.right = "8px", e.style.top = "8px", e.style.width = "500px", e.style.height = "430px", e.style.overflowY = "auto", e.style.overflowX = "hidden", e.style.zIndex = "2147483646", e.style.pointerEvents = "auto", e.style.border = "1px solid #4a5668", e.style.background = "rgba(22,26,36,.92)", e.style.boxShadow = "0 8px 24px rgba(0,0,0,.35)";
      const t = document.createElement("canvas");
      t.width = 500, t.height = 430, t.style.width = "100%", t.style.height = "auto", t.style.display = "block", t.style.pointerEvents = "none", e.appendChild(t), document.body.appendChild(e), __pistonPanel.root = e, __pistonPanel.canvas = t, __pistonPanel.ctx = t.getContext("2d")
    }
    function __pistonEnsureStrip() {
      if (__pistonStrip.root || "undefined" == typeof document || !document.body) return;
      const e = document.createElement("div");
      e.id = "piston-firing-strip", e.style.position = "fixed", e.style.left = "8px", e.style.right = "8px", e.style.bottom = "8px", e.style.height = "128px", e.style.zIndex = "2147483645", e.style.pointerEvents = "none", e.style.border = "1px solid #3b4657", e.style.background = "rgba(14,18,26,.94)", e.style.boxShadow = "0 8px 24px rgba(0,0,0,.30)";
      const t = document.createElement("canvas");
      t.style.width = "100%", t.style.height = "100%", e.appendChild(t), document.body.appendChild(e), __pistonStrip.root = e, __pistonStrip.canvas = t, __pistonStrip.ctx = t.getContext("2d")
    }
    function __pistonEnsureFailureToast() {
      if (__pistonFailureUi.root || "undefined" == typeof document || !document.body) return;
      const e = document.createElement("div");
      e.id = "piston-failure-toast", e.style.position = "fixed", e.style.left = "50%", e.style.top = "18px", e.style.transform = "translateX(-50%)", e.style.minWidth = "320px", e.style.maxWidth = "70vw", e.style.padding = "10px 14px", e.style.border = "1px solid #8f2f2f", e.style.background = "rgba(58,12,12,.95)", e.style.color = "#ffe3e3", e.style.font = "bold 14px Sans-Serif", e.style.letterSpacing = ".2px", e.style.textAlign = "center", e.style.boxShadow = "0 8px 20px rgba(0,0,0,.35)", e.style.pointerEvents = "none", e.style.opacity = "0", e.style.transition = "opacity .15s linear", e.style.zIndex = "2147483647", document.body.appendChild(e), __pistonFailureUi.root = e
    }
    function __pistonShowFailureToast(e) {
      __pistonEnsureFailureToast();
      if (!__pistonFailureUi.root || !e) return;
      const t = __pistonFailureUi.root;
      t.textContent = e, t.style.opacity = "1", __pistonFailureUi.hideTimer && clearTimeout(__pistonFailureUi.hideTimer), __pistonFailureUi.hideTimer = setTimeout((() => {
        t.style.opacity = "0"
      }), 2400)
    }
    function __pistonCheckBreakNotifications(e) {
      if (!e) return;
      const t = Number.isFinite(e.init_seq) ? e.init_seq | 0 : -1;
      t !== __pistonFailureUi.initSeq && (__pistonFailureUi.initSeq = t, __pistonFailureUi.seen = {});
      const n = [
        ["dur_tire_fl_broken", "Front-left tire failed"],
        ["dur_tire_fr_broken", "Front-right tire failed"],
        ["dur_tire_rl_broken", "Rear-left tire failed"],
        ["dur_tire_rr_broken", "Rear-right tire failed"],
        ["dur_susp_front_broken", "Front suspension failed"],
        ["dur_susp_rear_broken", "Rear suspension failed"],
        ["dur_chassis_broken", "Chassis failure detected"],
        ["dur_clutch_broken", "Clutch failed"],
        ["dur_gearbox_broken", "Gearbox failed"],
        ["dur_differential_broken", "Differential failed"],
        ["dur_driveshaft_broken", "Driveshaft failed"],
        ["dur_axle_front_broken", "Front axle failed"],
        ["dur_axle_rear_broken", "Rear axle failed"],
        ["dur_bearing_front_broken", "Front wheel bearing failed"],
        ["dur_bearing_rear_broken", "Rear wheel bearing failed"],
        ["dur_brake_front_broken", "Front brake system failed"],
        ["dur_brake_rear_broken", "Rear brake system failed"]
      ];
      for (let r = 0; r < n.length; r++) {
        const i = n[r][0],
          o = n[r][1];
        !0 === e[i] && !__pistonFailureUi.seen[i] && (__pistonFailureUi.seen[i] = !0, __pistonShowFailureToast("Part failure: " + o))
      }
      const r = Array.isArray(e.motor_states) ? e.motor_states : [];
      for (let i = 0; i < r.length; i++) {
        const o = r[i] || {};
        if (!0 === o.fi_failed) {
          const e = Number.isFinite(o.index) ? Math.max(1, Math.round(o.index)) : i + 1,
            t = "motor_fi_failed_" + e;
          if (!__pistonFailureUi.seen[t]) {
            __pistonFailureUi.seen[t] = !0;
            const n = "string" == typeof o.fi_failed_part && o.fi_failed_part.trim() ? o.fi_failed_part.trim() : "FORCED_INDUCTION";
            __pistonShowFailureToast("Motor " + e + " forced-induction failure: " + n)
          }
        }
        if (!0 !== o.mech_failed) continue;
        const a = Number.isFinite(o.index) ? Math.max(1, Math.round(o.index)) : i + 1,
          s = "motor_mech_failed_" + a;
        if (__pistonFailureUi.seen[s]) continue;
        __pistonFailureUi.seen[s] = !0;
        const l = "string" == typeof o.mech_failed_part && o.mech_failed_part.trim() ? o.mech_failed_part.trim() : "UNKNOWN";
        __pistonShowFailureToast("Motor " + a + " mechanical failure: " + l)
      }
    }
    function __pistonCheckFallbackNotification(e) {
      if (!e || !0 !== e.fallback_active) return;
      const t = Number.isFinite(e.init_seq) ? e.init_seq | 0 : -1,
        n = "string" == typeof e.fallback_reason && e.fallback_reason.trim() ? e.fallback_reason.trim() : "Custom model fallback triggered; using Bugatti Chiron.",
        r = "fallback:" + t + ":" + n;
      __pistonFailureUi.seen || (__pistonFailureUi.seen = {});
      if (__pistonFailureUi.seen[r]) return;
      __pistonFailureUi.seen[r] = !0, __pistonShowFailureToast("Engine fallback: " + n)
    }
    function __pistonCheckMotorRecoveryNotifications(e) {
      if (!e) return;
      const t = Number.isFinite(e.init_seq) ? e.init_seq | 0 : -1;
      t !== __pistonFailureUi.initSeq && (__pistonFailureUi.initSeq = t, __pistonFailureUi.seen = {}, __pistonFailureUi.recoveryActive = {});
      const n = Array.isArray(e.motor_states) ? e.motor_states : [];
      __pistonFailureUi.recoveryActive || (__pistonFailureUi.recoveryActive = {});
      for (let r = 0; r < n.length; r++) {
        const i = n[r] || {},
          o = Number.isFinite(i.index) ? Math.max(1, Math.round(i.index)) : r + 1,
          a = !0 === i.recovery_active;
        a && !__pistonFailureUi.recoveryActive[o] && __pistonShowFailureToast("Motor " + o + " recovery active: clutch escape + re-sync shifting"), __pistonFailureUi.recoveryActive[o] = a
      }
    }
    function __pistonAudioInstallHooks() {
      if (!__PISTON_AUDIO_SYSTEM_ENABLED) return;
      if (__pistonAudio.hooks || "undefined" == typeof document) return;
      __pistonAudio.hooks = !0;
      const e = () => __pistonAudioPrime();
      document.addEventListener("keydown", e, !0), document.addEventListener("mousedown", e, !0), document.addEventListener("touchstart", e, {
        passive: !0,
        capture: !0
      })
    }
    function __pistonAudioLayout(e, t) {
      const n = (e || "").toLowerCase();
      if (/bugatti|chiron/.test(n)) return {
        banks: [0, 1, 0, 1, 1, 0, 1, 0],
        cadence: 1
      };
      if (/huracan|lamborghini/.test(n)) return {
        banks: [0, 1, 0, 1, 0],
        cadence: 1
      };
      if (/corolla|toyota/.test(n)) return {
        banks: [0, 1],
        cadence: 1
      };
      if (/porsche 919/.test(n)) return {
        banks: [0, 1, 1, 0],
        cadence: 1
      };
      if (/aston martin vantage|gte/.test(n)) return {
        banks: [0, 1, 0, 1],
        cadence: 1
      };
      return {
        banks: [0, 1],
        cadence: 1
      }
    }

    function __pistonNormalizeHarmonics(e) {
      const inW = Array.isArray(e) ? e : [];
      const w = [];
      let s = 0;
      for (let i = 0; i < inW.length; i++) {
        const v = Math.max(0, Number(inW[i]) || 0);
        w.push(v);
        s += v;
      }
      if (s <= 1e-9) return [1, 0, 0, 0, 0, 0];
      return w.map((v => v / s));
    }
    function __pistonFiniteClamp(e, t, n, r) {
      const i = Number(e);
      if (!Number.isFinite(i)) return Number.isFinite(r) ? r : t;
      return Math.max(t, Math.min(n, i))
    }
    function __pistonSafeHz(e, t = 0, n = 12e3) {
      return __pistonFiniteClamp(e, 0, n, t)
    }

    // "Sharpness" is modeled as edge speed + high-harmonic tilt.
    // Lower sharpness => slower attack/release and lower odd/high harmonic energy.
    function __pistonSoftSharpKernel(sharp01) {
      const x = Math.max(0, Math.min(1, Number(sharp01) || 0));
      const attackMs = 8.5 - 6.0 * x;
      const releaseMs = 26.0 - 17.0 * x;
      const highHarmTilt = 0.55 + 0.95 * x;
      const noiseBandwidth01 = 0.35 + 0.55 * x;
      return {
        attackMs: attackMs,
        releaseMs: releaseMs,
        highHarmTilt: highHarmTilt,
        noiseBandwidth01: noiseBandwidth01
      };
    }

    function __pistonAudioResolveExhaustProfile(e) {
      const t = String(e || "stock resonated").toLowerCase().replace(/[_\-]+/g, " ").replace(/\s+/g, " ").trim();
      const n = {
        "stock resonated": {
          preset: "stock_resonated",
          loudness: 1.00,
          pulseGain: 1,
          pulseDecay: 1,
          pulseNoise: .33,
          pulseSharpness: 1,
          pulseSampleGain: 1,
          noiseSmooth: .14,
          harmonicWeights: __pistonNormalizeHarmonics([1.00, 0.52, 0.30, 0.18, 0.11, 0.07]),
          sharpness01: 0.44,
          growlGain: 1,
          growlLow: .96,
          growlMid: .18,
          growlSub: .10,
          damping01: .56,
          driveWhineGain: .82,
          stereoSkew: .02,
          irregularity: .10
        },
        stock: {
          preset: "stock_resonated",
          loudness: 1.00,
          pulseGain: 1,
          pulseDecay: 1,
          pulseNoise: .33,
          pulseSharpness: 1,
          pulseSampleGain: 1,
          noiseSmooth: .14,
          harmonicWeights: __pistonNormalizeHarmonics([1.00, 0.52, 0.30, 0.18, 0.11, 0.07]),
          sharpness01: 0.44,
          growlGain: 1,
          growlLow: .96,
          growlMid: .18,
          growlSub: .10,
          damping01: .56,
          driveWhineGain: .82,
          stereoSkew: .02,
          irregularity: .10
        },
        "performance resonated": {
          preset: "performance_resonated",
          loudness: 1.10,
          pulseGain: .95,
          pulseDecay: 1.02,
          pulseNoise: .28,
          pulseSharpness: .92,
          pulseSampleGain: .86,
          noiseSmooth: .12,
          harmonicWeights: __pistonNormalizeHarmonics([1.00, 0.48, 0.28, 0.16, 0.10, 0.06]),
          sharpness01: 0.40,
          growlGain: 1.06,
          growlLow: .98,
          growlMid: .16,
          growlSub: .08,
          damping01: .50,
          driveWhineGain: .72,
          stereoSkew: .03,
          irregularity: .08
        },
        "chambered muscle": {
          preset: "chambered_muscle",
          loudness: 1.22,
          pulseGain: .88,
          pulseDecay: 1.12,
          pulseNoise: .08,
          pulseSharpness: .48,
          pulseSampleGain: .22,
          noiseSmooth: .10,
          harmonicWeights: __pistonNormalizeHarmonics([1.00, 0.42, 0.24, 0.10, 0.05, 0.02]),
          sharpness01: 0.14,
          growlGain: 1.68,
          growlLow: 1.34,
          growlMid: .24,
          growlSub: .36,
          damping01: .66,
          driveWhineGain: .34,
          stereoSkew: .03,
          irregularity: .16
        },
        "open headers": {
          preset: "open_headers",
          loudness: 1.55,
          pulseGain: 1.18,
          pulseDecay: .86,
          pulseNoise: .42,
          pulseSharpness: 1.06,
          pulseSampleGain: 1.14,
          noiseSmooth: .16,
          harmonicWeights: __pistonNormalizeHarmonics([1.00, 0.42, 0.33, 0.26, 0.20, 0.14]),
          sharpness01: 0.82,
          growlGain: 1.30,
          growlLow: .90,
          growlMid: .23,
          growlSub: .06,
          damping01: .20,
          driveWhineGain: .54,
          stereoSkew: .10,
          irregularity: .22
        },
        "straight pipe": {
          preset: "straight_pipe",
          loudness: 1.35,
          pulseGain: 1.15,
          pulseDecay: .90,
          pulseNoise: .38,
          pulseSharpness: 1.02,
          pulseSampleGain: 1.05,
          noiseSmooth: .15,
          harmonicWeights: __pistonNormalizeHarmonics([1.00, 0.46, 0.30, 0.22, 0.16, 0.11]),
          sharpness01: 0.70,
          growlGain: 1.18,
          growlLow: .94,
          growlMid: .19,
          growlSub: .08,
          damping01: .28,
          driveWhineGain: .58,
          stereoSkew: .05,
          irregularity: .14
        },
        "side exit": {
          preset: "side_exit",
          loudness: 1.20,
          pulseGain: 1.08,
          pulseDecay: .95,
          pulseNoise: .34,
          pulseSharpness: .98,
          pulseSampleGain: .95,
          noiseSmooth: .13,
          harmonicWeights: __pistonNormalizeHarmonics([1.00, 0.50, 0.31, 0.20, 0.13, 0.08]),
          sharpness01: 0.58,
          growlGain: 1.14,
          growlLow: .95,
          growlMid: .18,
          growlSub: .09,
          damping01: .36,
          driveWhineGain: .66,
          stereoSkew: .14,
          irregularity: .16
        },
        muffled: {
          preset: "muffled",
          loudness: 0.62,
          pulseGain: .78,
          pulseDecay: 1.10,
          pulseNoise: .18,
          pulseSharpness: .84,
          pulseSampleGain: .52,
          noiseSmooth: .08,
          harmonicWeights: __pistonNormalizeHarmonics([1.00, 0.38, 0.18, 0.10, 0.05, 0.03]),
          sharpness01: 0.18,
          growlGain: .84,
          growlLow: .92,
          growlMid: .10,
          growlSub: .14,
          damping01: .86,
          driveWhineGain: .36,
          stereoSkew: .00,
          irregularity: .06
        }
      };
      const p = n[t] || n["stock resonated"];
      const softSharp = __pistonSoftSharpKernel(p.sharpness01);
      const loudness = Math.max(.40, Math.min(1.80, Number.isFinite(p.loudness) ? p.loudness : 1.0));
      return {
        ...p,
        loudness: loudness,
        transientAttackMs: softSharp.attackMs,
        transientReleaseMs: softSharp.releaseMs,
        highHarmTilt: softSharp.highHarmTilt,
        noiseBandwidth01: softSharp.noiseBandwidth01
      };
    }
    function __pistonAudioQueueVoice(e, t, n, r) {
      const i = __pistonAudio,
        o = "pop" === e ? i.samplePop : i.samplePulse;
      if (!o || !o.length) return;
      i.voices.push({
        buf: o,
        idx: 0,
        step: Math.max(.35, Math.min(3.2, Number.isFinite(t) ? t : 1)),
        gainL: Math.max(0, Number.isFinite(n) ? n : 0),
        gainR: Math.max(0, Number.isFinite(r) ? r : 0)
      }), i.voices.length > 64 && i.voices.splice(0, i.voices.length - 64)
    }
    function __pistonAudioLoadSamples(e) {
      const t = __pistonAudio;
      if (t.samplesRequested || !e || "undefined" == typeof fetch) return;
      t.samplesRequested = !0;
      const n = (n0, r0) => {
        fetch(n0).then((e => e.ok ? e.arrayBuffer() : Promise.reject())).then((n0 => e.decodeAudioData(n0))).then((e => {
          const n0 = e.numberOfChannels > 1 ? e.getChannelData(0) : e.getChannelData(0);
          t[r0] = new Float32Array(n0), t.sampleRate = e.sampleRate || t.sampleRate
        })).catch((() => {}))
      };
      n("audio/engine_pulse.wav", "samplePulse"), n("audio/overrun_pop.wav", "samplePop")
    }
    function __pistonAudioPrime() {
      if (!__PISTON_AUDIO_SYSTEM_ENABLED) return __pistonAudioShutdown(), !1;
      if (__pistonAudio.ctx) return "running" !== __pistonAudio.ctx.state && __pistonAudio.ctx.resume && __pistonAudio.ctx.resume().catch((() => {})), !0;
      const e = "undefined" != typeof window ? window.AudioContext || window.webkitAudioContext : null;
      if (!e) return !1;
      try {
        const t = new e,
          n = t.createScriptProcessor(4096, 0, 2),
          r = t.createDynamicsCompressor(),
          i = t.createGain();
        r.threshold.value = -10, r.knee.value = 18, r.ratio.value = 10, r.attack.value = .003, r.release.value = .08, i.gain.value = .68, __pistonAudioLoadSamples(t), __pistonAudio.envDelayLenA = Math.max(8, Math.round(.013 * t.sampleRate)), __pistonAudio.envDelayLenB = Math.max(8, Math.round(.023 * t.sampleRate)), __pistonAudio.envDelayLenG = Math.max(8, Math.round(.007 * t.sampleRate));
        const envBufLen = Math.max(64, __pistonAudio.envDelayLenB + 16);
        __pistonAudio.envDelayBufL = new Float32Array(envBufLen), __pistonAudio.envDelayBufR = new Float32Array(envBufLen), __pistonAudio.envDelayIdx = 0, n.onaudioprocess = function(e) {
          const audioStartMs = __pistonNowMs();
          const n = e.outputBuffer.getChannelData(0),
            o0 = e.outputBuffer.getChannelData(1),
            r = __pistonFiniteClamp(t.sampleRate, 8e3, 192e3, 44100),
            i = __pistonAudio;
          for (let e = 0; e < n.length; e++) {
            i.smoothRpm += .0025 * (__pistonFiniteClamp(i.rpm, 0, 5e4, 0) - i.smoothRpm), i.smoothThrottle += .0035 * (__pistonFiniteClamp(i.throttle, 0, 1, 0) - i.smoothThrottle), i.smoothCompression += .002 * (__pistonFiniteClamp(i.compression, 1, 30, 10) - i.smoothCompression), i.smoothCylinders += .002 * (__pistonFiniteClamp(i.cylinders, 1, 64, 8) - i.smoothCylinders), i.smoothDisplacementL += .002 * (__pistonFiniteClamp(i.displacementL, .05, 200, 2) - i.smoothDisplacementL), i.smoothDisplacementPerCylL += .002 * (__pistonFiniteClamp(i.displacementPerCylL, .005, 20, .25) - i.smoothDisplacementPerCylL);
            i.smoothEngineFiringHz += .004 * (__pistonSafeHz(i.engineFiringHz, 0, 12e3) - i.smoothEngineFiringHz), i.smoothExhaustPulseHz += .004 * (__pistonSafeHz(i.exhaustPulseHz, 0, 16e3) - i.smoothExhaustPulseHz), i.smoothExhaustResHz += .004 * (__pistonSafeHz(i.exhaustResHz, 60, 5e3) - i.smoothExhaustResHz);
            const t = Math.max(4, Math.round(i.smoothCylinders)),
              o = Math.max(6, i.smoothCompression),
              a = Math.max(0, i.smoothRpm),
              s = Math.max(0, Math.min(1, i.smoothThrottle)),
              dispL = Math.max(.1, i.smoothDisplacementL),
              dispPerCylL = Math.max(.03, i.smoothDisplacementPerCylL > 0 ? i.smoothDisplacementPerCylL : dispL / Math.max(1, t)),
              sizeBias01 = Math.max(0, Math.min(1, (dispPerCylL - .24) / .96)),
              massBias01 = Math.max(0, Math.min(1, (dispL - 2.0) / 10.0)),
              q = Math.max(0, 1 - 1.6 * s) * Math.min(1, a / 6500),
              N0 = __pistonAudioLayout(i.carName, t),
              physFiringHz = __pistonSafeHz(i.smoothEngineFiringHz > 1e-3 ? i.smoothEngineFiringHz : a * t / 120, 0, .45 * r),
              physPulseHz = __pistonSafeHz(i.smoothExhaustPulseHz > 1e-3 ? i.smoothExhaustPulseHz : physFiringHz, physFiringHz, .47 * r),
              physResHz = __pistonSafeHz(i.smoothExhaustResHz > 1e-3 ? i.smoothExhaustResHz : (18 + 2.2 * o + (104 - 20 * sizeBias01 - 8 * massBias01) / t + .024 * a), 120, .40 * r),
              l = i.active ? physFiringHz : 0,
              exhaustPulseGain = Math.max(.5, Number.isFinite(i.exhaustPulseGain) ? i.exhaustPulseGain : 1),
              exhaustPulseDecay = Math.max(.8, Math.min(1.15, Number.isFinite(i.exhaustPulseDecay) ? i.exhaustPulseDecay : 1)),
              exhaustPulseSharpness = Math.max(.65, Math.min(1.15, Number.isFinite(i.exhaustPulseSharpness) ? i.exhaustPulseSharpness : 1)),
              exhaustPulseSampleGain = Math.max(0, Math.min(1.4, Number.isFinite(i.exhaustPulseSampleGain) ? i.exhaustPulseSampleGain : 1)),
              exhaustGrowlGain = Math.max(.6, Number.isFinite(i.exhaustGrowlGain) ? i.exhaustGrowlGain : 1),
              exhaustGrowlLow = Math.max(.4, Number.isFinite(i.exhaustGrowlLow) ? i.exhaustGrowlLow : .96),
              exhaustGrowlMid = Math.max(.05, Number.isFinite(i.exhaustGrowlMid) ? i.exhaustGrowlMid : .18),
              exhaustGrowlSub = Math.max(.03, Number.isFinite(i.exhaustGrowlSub) ? i.exhaustGrowlSub : .10),
              exhaustDriveWhineGain = Math.max(.2, Number.isFinite(i.exhaustDriveWhineGain) ? i.exhaustDriveWhineGain : .82),
              exhaustPulseNoise = Math.max(0, Math.min(.52, Number.isFinite(i.exhaustPulseNoise) ? i.exhaustPulseNoise : .26)),
              exhaustNoiseSmooth = Math.max(.03, Math.min(.30, Number.isFinite(i.exhaustNoiseSmooth) ? i.exhaustNoiseSmooth : .14)),
              exhaustDepth01 = Math.max(.5, Math.min(1.8, Number.isFinite(i.exhaustDepth01) ? i.exhaustDepth01 : 1.0)),
              exhaustRing01 = Math.max(.2, Math.min(2.0, Number.isFinite(i.exhaustRing01) ? i.exhaustRing01 : 1.0)),
              exhaustSpace01 = Math.max(0, Math.min(2.0, Number.isFinite(i.exhaustSpace01) ? i.exhaustSpace01 : 1.0)),
              exhaustDamping01 = Math.max(0, Math.min(1.0, Number.isFinite(i.exhaustDamping01) ? i.exhaustDamping01 : .55)),
              exhaustLoudness = Math.max(.40, Math.min(1.80, Number.isFinite(i.exhaustLoudness) ? i.exhaustLoudness : 1.0)),
              exhaustStereoSkew = Math.max(0, Math.min(.35, Number.isFinite(i.exhaustStereoSkew) ? i.exhaustStereoSkew : .02)),
              exhaustIrregularity = Math.max(0, Math.min(.35, Number.isFinite(i.exhaustIrregularity) ? i.exhaustIrregularity : .10)),
              d = Math.max(.08, Math.min(.82, ((.18 + .035 * (o - 8)) * (1.0 - .18 * exhaustPulseNoise) + .12 * exhaustPulseNoise) * exhaustPulseSharpness)),
              p = 1 - d;
            const throttleStep01 = Math.max(0, Math.min(1, 40 * Math.abs(i.smoothThrottle - i.prevSmoothThrottle)));
            i.prevSmoothThrottle = i.smoothThrottle;
            i.bankDriftL += .0009 * ((.16 * (2 * Math.random() - 1)) - i.bankDriftL);
            i.bankDriftR += .0009 * ((.16 * (2 * Math.random() - 1)) - i.bankDriftR);
            i.bankDriftL = Math.max(-.08, Math.min(.08, i.bankDriftL));
            i.bankDriftR = Math.max(-.08, Math.min(.08, i.bankDriftR));
            i.cycleJitterAmp += .08 * ((2 * Math.random() - 1) - i.cycleJitterAmp);
            i.cycleJitterTime += .08 * ((2 * Math.random() - 1) - i.cycleJitterTime);
            const transientTarget01 = Math.max(0, Math.min(1, 1.25 * throttleStep01 + .75 * Math.max(0, i.shiftThunkEnv)));
            i.torsionBurstEnv += .03 * (transientTarget01 - i.torsionBurstEnv);
            i.exhaustTurbLp += .015 * ((2 * Math.random() - 1) - i.exhaustTurbLp);
            i.pureToneDrift += .004 * ((2 * Math.random() - 1) - i.pureToneDrift);
            i.firePhase += l / r;
            let c = 0;
            if (i.firePhase >= 1) {
              c = Math.floor(i.firePhase), i.firePhase -= c;
              for (let e0 = 0; e0 < c; e0++) {
                const ampJitter = 1.0 + (.010 + .030 * (1.0 - s)) * i.cycleJitterAmp,
                  timeJitter = 1.0 + (.006 + .020 * (1.0 - s)) * i.cycleJitterTime,
                  bankImbalance = 0 === (N0.banks[i.fireIndex % N0.banks.length]) ? (1.0 + i.bankDriftL) : (1.0 + i.bankDriftR),
                  t0 = ((.10 + .16 * Math.min(1, a / 7000) + .46 * s) * (1.0 + .34 * sizeBias01) * exhaustPulseGain * (1.0 + .05 * exhaustIrregularity * Math.sin(.84 * i.fireIndex))) * ampJitter * bankImbalance;
                const n0 = N0.banks[i.fireIndex % N0.banks.length];
                const pulseVoiceStep = (.38 + a / 7600) * (0.92 + 0.22 * exhaustPulseSharpness) * timeJitter;
                const fireExcite = t0 * (0.62 + .44 * sizeBias01);
                if (0 === n0) {
                  i.pulseEnvL += t0 * (1.0 + .18 * exhaustStereoSkew), i.pulseEnvR += t0 * (.08 + .08 * exhaustStereoSkew), i.blockRingEnvL += .36 * fireExcite, i.blockRingEnvR += .09 * fireExcite, __pistonAudioQueueVoice("pulse", pulseVoiceStep, (.20 + .15 * s) * exhaustPulseSampleGain, (.05 + .04 * s) * exhaustPulseSampleGain)
                } else {
                  i.pulseEnvR += t0 * (1.0 + .18 * exhaustStereoSkew), i.pulseEnvL += t0 * (.08 + .08 * exhaustStereoSkew), i.blockRingEnvR += .36 * fireExcite, i.blockRingEnvL += .09 * fireExcite, __pistonAudioQueueVoice("pulse", pulseVoiceStep, (.05 + .04 * s) * exhaustPulseSampleGain, (.20 + .15 * s) * exhaustPulseSampleGain)
                }
                i.crankTorsionEnv += .18 * fireExcite;
                i.fireIndex++
              }
            }
            const u = Math.max(12, Math.min(2200, physResHz)),
              f = Math.max(5, Math.min(900, 0.42 * physResHz + 0.10 * physPulseHz)),
              w0 = Math.max(6, a / 60),
              V0 = Math.max(20, a * t / 120),
              g0 = Math.max(.004, Math.min(.16, (90 + 16 * o + .018 * a) / r)),
              y0 = Math.max(.008, Math.min(.22, (180 + 28 * t + .03 * a) / r)),
              z0 = Math.max(.01, Math.min(.24, (420 + .08 * a) / r)),
              I0 = "TURBO" === i.inductionType || "SUPERCHARGER" === i.inductionType ? 1 : 0,
              speedMps0 = Math.max(0, i.speedMps),
              speed01 = Math.max(0, Math.min(1, speedMps0 / 90)),
              gear0 = Math.max(1, i.gear | 0),
              clutchEng0 = Math.max(0, Math.min(1, i.clutchEngagement));
            i.carrierPhase += 6.283185307179586 * u / r, i.rumblePhase += 6.283185307179586 * f / r, i.mechPhase += 6.283185307179586 * w0 / r, i.mechTickPhase += V0 / r, i.intakePhase += 6.283185307179586 * (.55 * u + .012 * a) / r, i.turboPhase += 6.283185307179586 * (320 + .05 * a + 180 * i.turboSpool) / r;
            const driveFreq0 = __pistonSafeHz(Math.max(35, .85 * a / 60 * gear0 + 1.8 * speedMps0), 80, .45 * r);
            const driveFreqJitter = 1.0 + (.010 + .010 * (1.0 - s)) * i.cycleJitterTime + (.006 + .008 * (1.0 - s)) * i.exhaustTurbLp;
            i.driveWhinePhase += 6.283185307179586 * driveFreq0 / r, i.driveWhinePhase > 6.283185307179586 && (i.driveWhinePhase -= 6.283185307179586);
            if (i.gear !== i.lastGear) {
              i.shiftThunkEnv += .18 + .28 * speed01, i.lastGear = i.gear
            }
            i.shiftThunkEnv *= .962, i.clutchChatterEnv += .08 * ((1 - clutchEng0) * Math.min(1, a / 4500) - i.clutchChatterEnv), i.tireScrubEnv = 0, i.tireSquealEnv = 0;
            const growlFreq0 = __pistonSafeHz(Math.max(10, Math.min(600, 0.48 * physResHz + 0.06 * physPulseHz)), 80, .40 * r);
            i.exhaustGrowlPhase += 6.283185307179586 * growlFreq0 / r, i.exhaustGrowlPhase > 6.283185307179586 && (i.exhaustGrowlPhase -= 6.283185307179586);
            i.exhaustMode2Phase += 6.283185307179586 * __pistonSafeHz(Math.max(20, 2.0 * physResHz + .16 * physPulseHz), 220, .45 * r) / r, i.exhaustMode2Phase > 6.283185307179586 && (i.exhaustMode2Phase -= 6.283185307179586);
            i.exhaustMode3Phase += 6.283185307179586 * __pistonSafeHz(Math.max(30, 2.95 * physResHz + .22 * physPulseHz), 330, .45 * r) / r, i.exhaustMode3Phase > 6.283185307179586 && (i.exhaustMode3Phase -= 6.283185307179586);
            i.crankTorsionPhase += 6.283185307179586 * __pistonSafeHz(Math.max(8, .52 * driveFreq0 + .28 * physPulseHz), 120, .45 * r) / r, i.crankTorsionPhase > 6.283185307179586 && (i.crankTorsionPhase -= 6.283185307179586);
            i.blockRingPhase1 += 6.283185307179586 * __pistonSafeHz(Math.max(70, 160 + .026 * a + 95 * sizeBias01), 220, .45 * r) / r, i.blockRingPhase1 > 6.283185307179586 && (i.blockRingPhase1 -= 6.283185307179586);
            i.blockRingPhase2 += 6.283185307179586 * __pistonSafeHz(Math.max(160, 380 + .055 * a + 160 * (1 - sizeBias01)), 480, .45 * r) / r, i.blockRingPhase2 > 6.283185307179586 && (i.blockRingPhase2 -= 6.283185307179586);
            const exhaustExcite = Math.max(0, (.42 * (i.pulseEnvL + i.pulseEnvR) + .26 * i.mechThrumEnv + .18 * i.overrunEnv + .08 * s + .06 * Math.max(0, i.turboSpool)) * exhaustGrowlGain);
            i.exhaustGrowlEnvL += .018 * ((exhaustExcite * (1.0 + .55 * sizeBias01)) - i.exhaustGrowlEnvL), i.exhaustGrowlEnvR += .018 * ((exhaustExcite * (1.0 + .55 * sizeBias01)) - i.exhaustGrowlEnvR);
            if (i.mechTickPhase >= 1) {
              const e0 = Math.floor(i.mechTickPhase);
              i.mechTickPhase -= e0;
              for (let t0 = 0; t0 < e0; t0++) {
                const n0 = N0.banks[i.fireIndex % N0.banks.length];
                0 === n0 ? i.mechTickEnvL += .18 + .12 * Math.min(1, a / 7000) : i.mechTickEnvR += .18 + .12 * Math.min(1, a / 7000), i.fireIndex++
              }
            }
            const pulseAttack01 = Math.max(0.05, Math.min(1.0, 2.5 / Math.max(2.0, Number(i.transientAttackMs) || 5.5)));
            i.carrierPhase > 6.283185307179586 && (i.carrierPhase -= 6.283185307179586), i.rumblePhase > 6.283185307179586 && (i.rumblePhase -= 6.283185307179586), i.mechPhase > 6.283185307179586 && (i.mechPhase -= 6.283185307179586), i.intakePhase > 6.283185307179586 && (i.intakePhase -= 6.283185307179586), i.turboPhase > 6.283185307179586 && (i.turboPhase -= 6.283185307179586), i.pulseEnvL *= i.active ? Math.max(.84, Math.min(.997, ((.982 + .01 * sizeBias01) * exhaustPulseDecay) + 0.012 * (1.0 - pulseAttack01))) : .95, i.pulseEnvR *= i.active ? Math.max(.84, Math.min(.997, ((.982 + .01 * sizeBias01) * exhaustPulseDecay) + 0.012 * (1.0 - pulseAttack01))) : .95, i.mechTickEnvL *= i.active ? .94 : .88, i.mechTickEnvR *= i.active ? .94 : .88, i.mechThrumEnv += .02 * ((.16 + .14 * Math.min(1, a / 7000) + .10 * sizeBias01) - i.mechThrumEnv), i.overrunEnv += .01 * (q - i.overrunEnv), i.turboSpool += .01 * ((I0 ? Math.max(0, Math.min(1, Math.max(i.turboSpoolTarget, .6 * Math.max(0, i.boostBar / Math.max(.001, i.maxBoostBar))))) : 0) - i.turboSpool), i.crankTorsionEnv += .03 * ((.02 + .28 * Math.min(1, Math.abs(i.pulseEnvL + i.pulseEnvR))) - i.crankTorsionEnv), i.blockRingEnvL *= i.active ? .986 : .95, i.blockRingEnvR *= i.active ? .986 : .95;
            const g = Math.sin(i.carrierPhase),
              y = Math.sin(i.rumblePhase),
              M = Math.sin(i.mechPhase),
              intakeFund = Math.sin(i.intakePhase),
              intakeOver2 = Math.sin(2 * i.intakePhase + .14),
              intakeOver3 = Math.sin(3 * i.intakePhase + .23),
              turboFund = Math.sin(i.turboPhase),
              turboOver2 = Math.sin(2.07 * i.turboPhase + .11 + .4 * i.turboSpool),
              turboOver3 = Math.sin(3.11 * i.turboPhase + .37),
              egt01 = Math.max(0, Math.min(1, (i.exhaustEgtK - 500) / 800)),
              backpressure01 = Math.max(0, Math.min(1, i.exhaustBackpressurePa / 12e4)),
              bRaw = 2 * Math.random() - 1,
              noiseBw = Math.max(.2, Math.min(1.0, Number(i.noiseBandwidth01) || .6)),
              b = (i.exhaustNoiseLp += (exhaustNoiseSmooth * noiseBw) * (bRaw - i.exhaustNoiseLp)),
              noiseGate01 = Math.max(0, Math.min(1, (a - 1600) / 2200)),
              bGated = b * noiseGate01 * (0.25 + .75 * s),
              harm = Array.isArray(i.exhaustHarmonicWeights) && i.exhaustHarmonicWeights.length >= 6 ? i.exhaustHarmonicWeights : [1, 0, 0, 0, 0, 0],
              tilt = Math.max(.45, Math.min(1.8, Number(i.highHarmTilt) || 1.0)),
              highDamp = 1.0 - .40 * Math.min(1, a / 7e3) * s,
              hiPhaseDiff = (.05 + .07 * (1.0 - s)) * i.cycleJitterTime + .03 * i.exhaustTurbLp,
              intakeTilt = Math.max(.6, Math.min(1.5, .82 + .34 * s + .12 * sizeBias01)),
              h1 = harm[0] * Math.sin(i.carrierPhase),
              h2 = harm[1] * Math.pow(2.0, tilt - 1.0) * Math.sin(2 * i.carrierPhase),
              h3 = harm[2] * Math.pow(3.0, tilt - 1.0) * Math.sin(3 * i.carrierPhase),
              h4 = harm[3] * highDamp * Math.pow(4.0, tilt - 1.0) * Math.sin(4 * i.carrierPhase + hiPhaseDiff),
              h5 = harm[4] * (.82 * highDamp) * Math.pow(5.0, tilt - 1.0) * Math.sin(5 * i.carrierPhase + 1.6 * hiPhaseDiff),
              h6 = harm[5] * (.72 * highDamp) * Math.pow(6.0, tilt - 1.0) * Math.sin(6 * i.carrierPhase + 2.0 * hiPhaseDiff),
              harmonicCarrier = h1 + h2 + h3 + h4 + h5 + h6,
              intakeStackL = intakeFund + .46 * Math.pow(2, intakeTilt - 1) * intakeOver2 + .24 * Math.pow(3, intakeTilt - 1) * intakeOver3,
              intakeStackR = Math.sin(i.intakePhase + .18) + .46 * Math.pow(2, intakeTilt - 1) * Math.sin(2 * i.intakePhase + .22) + .24 * Math.pow(3, intakeTilt - 1) * Math.sin(3 * i.intakePhase + .37),
              turboBlade = turboFund + .42 * turboOver2 + .22 * turboOver3,
              k = ((.56 * harmonicCarrier + .16 * y) * (1.0 - .26 * sizeBias01) + (.08 + .06 * i.pureToneDrift) * Math.sin(.517 * i.rumblePhase + .11 * i.pureToneDrift)) * (.12 + .15 * s + .05 * Math.min(1, a / 7000)),
              vRaw = i.pulseEnvL * (.66 + .42 * s) * ((p * (1.0 - .28 * exhaustPulseNoise)) * g + (d * (.56 + .34 * exhaustPulseNoise) * exhaustPulseSharpness) * bGated) * (1.0 - .16 * sizeBias01),
              mRaw = i.pulseEnvR * (.66 + .42 * s) * ((p * (1.0 - .28 * exhaustPulseNoise)) * g - (d * (.56 + .34 * exhaustPulseNoise) * exhaustPulseSharpness) * bGated) * (1.0 - .16 * sizeBias01),
              hRaw = i.overrunEnv * (.10 * y + .10 * bGated + .05 * Math.sin(.5 * i.carrierPhase)),
              jRaw = i.overrunEnv * (.10 * y - .10 * bGated + .05 * Math.sin(.5 * i.carrierPhase + .35)),
              A = i.mechThrumEnv * (.72 * M + .19 * Math.sin(2 * i.mechPhase) + .09 * Math.sin(3.1 * i.mechPhase + .21)) * (1.0 + .18 * sizeBias01),
              B = i.mechThrumEnv * (.72 * Math.sin(i.mechPhase + .55) + .19 * Math.sin(2 * i.mechPhase + .4) + .09 * Math.sin(3.1 * i.mechPhase + .58)) * (1.0 + .18 * sizeBias01),
              K = i.mechTickEnvL * (.65 * (2 * Math.random() - 1) + .35 * Math.sin(3 * i.mechPhase)),
              L = i.mechTickEnvR * (.65 * (2 * Math.random() - 1) + .35 * Math.sin(3 * i.mechPhase + .6)),
              Q0 = (.06 + .22 * s * Math.min(1, a / 7000)) * intakeStackL,
              R0 = (.06 + .22 * s * Math.min(1, a / 7000)) * intakeStackR,
              U0 = I0 ? i.turboSpool * (.04 + .08 * Math.min(1, a / 7000)) * (.72 * turboBlade + .28 * bGated) : 0,
              X0 = I0 ? i.turboSpool * (.04 + .08 * Math.min(1, a / 7000)) * (.72 * (Math.sin(i.turboPhase + .1) + .42 * Math.sin(2.07 * i.turboPhase + .29) + .22 * Math.sin(3.11 * i.turboPhase + .54)) + .28 * (2 * Math.random() - 1)) : 0;
            const pulseSlewK = .04 + .08 * Math.min(1, a / 4500);
            i.pulseSlewL += pulseSlewK * ((vRaw + hRaw) - i.pulseSlewL), i.pulseSlewR += pulseSlewK * ((mRaw + jRaw) - i.pulseSlewR);
            const v = i.pulseSlewL,
              m = i.pulseSlewR;
            const flow01 = Math.max(0, Math.min(1, .42 * s + .36 * Math.min(1, a / 6500) + .22 * i.overrunEnv)),
              turbMod = 1.0 + (.04 + .20 * flow01) * i.exhaustTurbLp,
              hotResLift = .12 * egt01 + .10 * backpressure01,
              exhaustGrowlL = i.exhaustGrowlEnvL * ((exhaustGrowlLow + .08 * backpressure01) * Math.sin(i.exhaustGrowlPhase) + (exhaustGrowlMid + hotResLift) * Math.sin(2 * i.exhaustGrowlPhase + .31) + exhaustGrowlSub * Math.sin(.5 * i.exhaustGrowlPhase + .77) + .08 * (1 - sizeBias01) * Math.sin(3.3 * i.exhaustGrowlPhase + .16)) * (0.72 + 0.44 * exhaustDepth01) * turbMod,
              exhaustGrowlR = i.exhaustGrowlEnvR * ((exhaustGrowlLow + .08 * backpressure01) * Math.sin(i.exhaustGrowlPhase + .18) + (exhaustGrowlMid + hotResLift) * Math.sin(2 * i.exhaustGrowlPhase + .49) + exhaustGrowlSub * Math.sin(.5 * i.exhaustGrowlPhase + .97) + .08 * (1 - sizeBias01) * Math.sin(3.3 * i.exhaustGrowlPhase + .36)) * (0.72 + 0.44 * exhaustDepth01) * turbMod,
              exhaustModesL = i.exhaustGrowlEnvL * (.22 * Math.sin(i.exhaustMode2Phase + .09) + .11 * Math.sin(i.exhaustMode3Phase + .27)) * turbMod,
              exhaustModesR = i.exhaustGrowlEnvR * (.22 * Math.sin(i.exhaustMode2Phase + .24) + .11 * Math.sin(i.exhaustMode3Phase + .43)) * turbMod,
              crankBurstL = i.torsionBurstEnv * (.18 * (2 * Math.random() - 1) + .12 * Math.sin(3.7 * i.crankTorsionPhase + .12)),
              crankBurstR = i.torsionBurstEnv * (.18 * (2 * Math.random() - 1) + .12 * Math.sin(3.7 * i.crankTorsionPhase + .36)),
              crankTorsionL = i.crankTorsionEnv * ((.52 + .28 * sizeBias01) * Math.sin(i.crankTorsionPhase) + .22 * Math.sin(2.08 * i.crankTorsionPhase + .16)) + crankBurstL,
              crankTorsionR = i.crankTorsionEnv * ((.52 + .28 * sizeBias01) * Math.sin(i.crankTorsionPhase + .08) + .22 * Math.sin(2.08 * i.crankTorsionPhase + .31)) + crankBurstR,
              blockRingL = i.blockRingEnvL * (.58 * Math.sin(i.blockRingPhase1) + .36 * Math.sin(i.blockRingPhase2 + .17)),
              blockRingR = i.blockRingEnvR * (.58 * Math.sin(i.blockRingPhase1 + .09) + .36 * Math.sin(i.blockRingPhase2 + .29)),
              drivePhase = i.driveWhinePhase * driveFreqJitter,
              driveToneBase = (.46 * Math.sin(drivePhase) + .19 * Math.sin(2.03 * drivePhase + .07) + .10 * Math.sin(3.17 * drivePhase + .19) + .05 * Math.sin(4.31 * drivePhase + .31) + .02 * Math.sin(5.27 * drivePhase + .42)),
              driveTone = driveToneBase * ((.010 + .04 * speed01) * (.35 + .55 * s) * (.28 + .72 * clutchEng0)) * (1.0 - .25 * sizeBias01) * exhaustDriveWhineGain * .56,
              driveChatter = (1 - clutchEng0) * (.02 + .08 * Math.min(1, a / 5e3)) * (2 * Math.random() - 1),
              thunkNoise = i.shiftThunkEnv * (.7 * (2 * Math.random() - 1) + .2 * Math.sin(.45 * i.driveWhinePhase) + .1 * Math.sin(.9 * i.driveWhinePhase + .2));
            i.filtLpL += g0 * ((k + v) - i.filtLpL), i.filtLpR += g0 * ((k + m) - i.filtLpR);
            const x = k + v - i.filtLpL,
              S = k + m - i.filtLpR;
            i.filtBpL += y0 * (x - i.filtBpL), i.filtBpR += y0 * (S - i.filtBpR);
            i.mechLpL += z0 * ((A + K) - i.mechLpL), i.mechLpR += z0 * ((B + L) - i.mechLpR), i.intakeLpL += .08 * (Q0 - i.intakeLpL), i.intakeLpR += .08 * (R0 - i.intakeLpR), i.turboLpL += .12 * (U0 - i.turboLpL), i.turboLpR += .12 * (X0 - i.turboLpR), i.driveWhineLpL += .10 * ((driveTone + driveChatter + thunkNoise) - i.driveWhineLpL), i.driveWhineLpR += .10 * ((.95 * driveTone + driveChatter + .92 * thunkNoise) - i.driveWhineLpR), i.tireNoiseLpL *= .92, i.tireNoiseLpR *= .92;
            if (i.popBurst > 0 && Math.random() < .0012 + .0018 * Math.min(1, a / 7000)) {
              const e0 = .45 + .35 * Math.min(1, i.popBurst / 4),
                t0 = i.fireIndex++ & 1;
              0 === t0 ? (i.popEnvL += e0, __pistonAudioQueueVoice("pop", .8 + .35 * Math.random(), .35 + .1 * e0, .1)) : (i.popEnvR += e0, __pistonAudioQueueVoice("pop", .8 + .35 * Math.random(), .1, .35 + .1 * e0)), i.popBurst = Math.max(0, i.popBurst - .75)
            }
            i.popEnvL *= .976, i.popEnvR *= .976;
            const Y0 = i.popEnvL * (.42 * noiseGate01 * (2 * Math.random() - 1) + .34 * Math.sin(3.8 * i.carrierPhase + .08) + .16 * Math.sin(6.1 * i.carrierPhase + .22)),
              Z0 = i.popEnvR * (.42 * noiseGate01 * (2 * Math.random() - 1) + .34 * Math.sin(3.8 * i.carrierPhase + .31) + .16 * Math.sin(6.1 * i.carrierPhase + .55));
            i.popLpL += .22 * (Y0 - i.popLpL), i.popLpR += .22 * (Z0 - i.popLpR);
            let H0 = 0,
              J0 = 0;
            if (i.voices.length > 0) {
              const e0 = Math.max(1e-9, t.sampleRate);
              for (let n0 = i.voices.length - 1; n0 >= 0; n0--) {
                const r0 = i.voices[n0],
                  o1 = r0.idx | 0;
                if (!r0.buf || o1 >= r0.buf.length - 1) {
                  i.voices.splice(n0, 1);
                  continue
                }
                const a1 = r0.buf[o1],
                  s1 = r0.buf[o1 + 1],
                  l1 = r0.idx - o1,
                  c1 = a1 + (s1 - a1) * l1;
                H0 += c1 * r0.gainL, J0 += c1 * r0.gainR, r0.idx += r0.step * (i.sampleRate / e0)
              }
            }
            const T = .46 * i.filtLpL + 1.35 * i.filtBpL,
              C = .46 * i.filtLpR + 1.35 * i.filtBpR,
              exhaustRawL = 1.00 * v + 1.6 * i.popLpL + 1.15 * exhaustGrowlL + .48 * exhaustRing01 * exhaustModesL + .42 * exhaustDepth01 * crankTorsionL + .30 * (.45 * exhaustDepth01 + .55 * exhaustRing01) * blockRingL,
              exhaustRawR = 1.00 * m + 1.6 * i.popLpR + 1.15 * exhaustGrowlR + .48 * exhaustRing01 * exhaustModesR + .42 * exhaustDepth01 * crankTorsionR + .30 * (.45 * exhaustDepth01 + .55 * exhaustRing01) * blockRingR;
            const exhaustSmoothK = (.03 + .16 * exhaustDamping01) * (.68 + .32 * Math.min(1, a / 6e3));
            i.exhaustCoreLpL += exhaustSmoothK * (exhaustRawL - i.exhaustCoreLpL), i.exhaustCoreLpR += exhaustSmoothK * (exhaustRawR - i.exhaustCoreLpR);
            const exhaustBlend01 = .38 + .52 * exhaustDamping01,
              exhaustCoreL = (1.0 - exhaustBlend01) * exhaustRawL + exhaustBlend01 * i.exhaustCoreLpL,
              exhaustCoreR = (1.0 - exhaustBlend01) * exhaustRawR + exhaustBlend01 * i.exhaustCoreLpR,
              dryL = .78 * T + 1.6 * i.mechLpL + .5 * i.intakeLpL + .6 * i.turboLpL + exhaustLoudness * exhaustCoreL + .95 * H0 + .325 * i.driveWhineLpL,
              dryR = .78 * C + 1.6 * i.mechLpR + .5 * i.intakeLpR + .6 * i.turboLpR + exhaustLoudness * exhaustCoreR + .95 * J0 + .325 * i.driveWhineLpR;
            let outL = dryL,
              outR = dryR;
            if (i.envDelayBufL && i.envDelayBufR && i.envDelayBufL.length > 0) {
              const lenEnv = i.envDelayBufL.length,
                idxEnv = i.envDelayIdx | 0,
                tapA = (idxEnv - i.envDelayLenA + lenEnv) % lenEnv,
                tapB = (idxEnv - i.envDelayLenB + lenEnv) % lenEnv,
                tapG = (idxEnv - i.envDelayLenG + lenEnv) % lenEnv,
                refL = .20 * i.envDelayBufL[tapA] + .14 * i.envDelayBufR[tapA] + .10 * i.envDelayBufL[tapB] - .12 * i.envDelayBufL[tapG],
                refR = .20 * i.envDelayBufR[tapA] + .14 * i.envDelayBufL[tapA] + .10 * i.envDelayBufR[tapB] - .12 * i.envDelayBufR[tapG];
              i.envRefLpL += .09 * (refL - i.envRefLpL), i.envRefLpR += .09 * (refR - i.envRefLpR);
              const envMix = (.26 + .18 * Math.min(1, speed01 + .55 * s)) * exhaustSpace01;
              outL = dryL + envMix * i.envRefLpL, outR = dryR + envMix * i.envRefLpR;
              i.envDelayBufL[idxEnv] = dryL, i.envDelayBufR[idxEnv] = dryR, i.envDelayIdx = (idxEnv + 1) % lenEnv;
            }
            n[e] = Math.max(-1, Math.min(1, outL)), o0[e] = Math.max(-1, Math.min(1, outR))
          }
          const audioWorkMs = __pistonNowMs() - audioStartMs;
          if (audioWorkMs > 28 && audioStartMs - __pistonFrameDebug.lastAudioLogMs > 1000) {
            __pistonFrameDebug.lastAudioLogMs = audioStartMs;
            console.error("[PistonFrameGap] slow audio callback", {
              work_ms: Math.round(10 * audioWorkMs) / 10,
              buffer_samples: n.length,
              car: __pistonAudio.carName || __pistonWs.lastCar || "",
              rpm: Math.round(__pistonAudio.rpm || 0),
              throttle: Math.round(100 * (__pistonAudio.throttle || 0)) / 100,
              brake: __pistonWs.lastState && Number.isFinite(__pistonWs.lastState.brake_in) ? Math.round(100 * __pistonWs.lastState.brake_in) / 100 : null,
              boost_bar: Math.round(1000 * (__pistonAudio.boostBar || 0)) / 1000
            })
          }
        }, n.connect(r), r.connect(i), i.connect(t.destination), __pistonAudio.ctx = t, __pistonAudio.proc = n, __pistonAudio.master = i, __pistonAudio.limiter = r, __pistonAudio.primed = !0, t.resume && t.resume().catch((() => {}));
        return !0
      } catch (e) {
        return !1
      }
    }
    function __pistonAudioUpdate(e, t, r) {
      if (!__PISTON_AUDIO_SYSTEM_ENABLED) return __pistonAudioShutdown(), void 0;
      __pistonAudioInstallHooks();
      if (!t || !e) {
        __pistonAudio.active = !1;
        __pistonAudio.throttle = 0;
        if (__pistonAudio.master && __pistonAudio.ctx) __pistonAudio.master.gain.setTargetAtTime(0, __pistonAudio.ctx.currentTime, .02);
        return
      }
      const n = Array.isArray(t.piston_pos) ? t.piston_pos.length : Array.isArray(t.piston_fire) ? t.piston_fire.length : 0;
      __pistonAudio.active = !!e, __pistonAudio.carName = "string" == typeof t.car ? t.car : __pistonAudio.carName, __pistonAudio.inductionType = "string" == typeof t.induction_type ? t.induction_type : __pistonAudio.inductionType, __pistonAudio.maxBoostBar = Number.isFinite(t.max_boost_bar) ? t.max_boost_bar : __pistonAudio.maxBoostBar, __pistonAudio.boostBar = Number.isFinite(t.boost_bar) ? t.boost_bar : 0, __pistonAudio.turboSpoolTarget = Number.isFinite(t.turbo_spool) ? t.turbo_spool : 0, __pistonAudio.fuelCut = !!t.fuel_cut, __pistonAudio.ecuThrottle = Number.isFinite(t.ecu_throttle) ? t.ecu_throttle : __pistonAudio.ecuThrottle, __pistonAudio.speedMps = Number.isFinite(t.speed_mps) ? Math.max(0, t.speed_mps) : __pistonAudio.speedMps, __pistonAudio.gear = Number.isFinite(t.gear) ? Math.max(0, Math.round(t.gear)) : __pistonAudio.gear, __pistonAudio.clutchEngagement = Number.isFinite(t.clutch_engagement) ? Math.max(0, Math.min(1, t.clutch_engagement)) : __pistonAudio.clutchEngagement, __pistonAudio.slipAbs = Number.isFinite(t.slip_ratio) ? Math.abs(t.slip_ratio) : __pistonAudio.slipAbs, __pistonAudio.tractionUtil = Number.isFinite(t.traction_util) ? t.traction_util : __pistonAudio.tractionUtil, __pistonAudio.lateralForceN = Number.isFinite(t.lateral_force_n) ? t.lateral_force_n : __pistonAudio.lateralForceN, __pistonAudio.tcReduction = Number.isFinite(t.tc_reduction) ? Math.max(0, Math.min(1, t.tc_reduction)) : __pistonAudio.tcReduction, __pistonAudio.absReduction = Number.isFinite(t.abs_reduction) ? Math.max(0, Math.min(1, t.abs_reduction)) : __pistonAudio.absReduction, __pistonAudio.cylinders = Math.max(4, n || __pistonAudio.cylinders), __pistonAudio.compression = Number.isFinite(t.compression_ratio) ? t.compression_ratio : __pistonAudio.compression, __pistonAudio.rpm = Number.isFinite(t.rpm) ? t.rpm : 0, __pistonAudio.throttle = Number.isFinite(t.throttle_eff) ? t.throttle_eff : Number.isFinite(t.throttle_in) ? t.throttle_in : 0;
      const displacementL = Number.isFinite(t.displacement_l) ? Math.max(.1, t.displacement_l) : __pistonAudio.displacementL,
        displacementPerCylL = Number.isFinite(t.displacement_per_cyl_l) ? Math.max(.03, t.displacement_per_cyl_l) : (Number.isFinite(t.displacement_l) && n > 0 ? Math.max(.03, t.displacement_l / Math.max(1, n)) : __pistonAudio.displacementPerCylL);
      __pistonAudio.displacementL = displacementL, __pistonAudio.displacementPerCylL = displacementPerCylL;
      // Slip/traction cues are intentionally disabled in audio for now.
      __pistonAudio.slipAbs = 0, __pistonAudio.tractionUtil = 0, __pistonAudio.lateralForceN = 0, __pistonAudio.tcReduction = 0, __pistonAudio.absReduction = 0;
      __pistonAudio.pistonCycleHz = Number.isFinite(t.piston_cycle_hz) ? __pistonSafeHz(t.piston_cycle_hz, __pistonAudio.pistonCycleHz, 5e3) : __pistonAudio.pistonCycleHz;
      __pistonAudio.engineFiringHz = Number.isFinite(t.engine_firing_hz) ? __pistonSafeHz(t.engine_firing_hz, __pistonAudio.engineFiringHz, 12e3) : __pistonAudio.engineFiringHz;
      __pistonAudio.exhaustPulseHz = Number.isFinite(t.exhaust_pulse_hz) ? __pistonSafeHz(t.exhaust_pulse_hz, __pistonAudio.exhaustPulseHz, 16e3) : __pistonAudio.exhaustPulseHz;
      __pistonAudio.exhaustResHz = Number.isFinite(t.exhaust_res_hz) ? __pistonSafeHz(t.exhaust_res_hz, __pistonAudio.exhaustResHz, 5e3) : __pistonAudio.exhaustResHz;
      __pistonAudio.exhaustEgtK = Number.isFinite(t.exhaust_egt_k) ? Math.max(250, t.exhaust_egt_k) : __pistonAudio.exhaustEgtK;
      __pistonAudio.exhaustBackpressurePa = Number.isFinite(t.exhaust_backpressure_pa) ? Math.max(0, t.exhaust_backpressure_pa) : __pistonAudio.exhaustBackpressurePa;
      const motorStatesAudio = Array.isArray(t.motor_states) ? t.motor_states : [];
      let turboFailureOpenHeader = !1;
      for (let mi = 0; mi < motorStatesAudio.length; mi++) {
        const ms = motorStatesAudio[mi] || {};
        if (!0 !== ms.fi_failed) continue;
        const fiPart = "string" == typeof ms.fi_failed_part ? ms.fi_failed_part.toLowerCase() : "";
        const mType = "string" == typeof ms.type ? ms.type.toLowerCase() : "";
        if (fiPart.indexOf("turbo") >= 0 || mType.indexOf("turbo") >= 0) {
          turboFailureOpenHeader = !0;
          break
        }
      }
      __pistonAudio.turboFailureOpenHeaderActive = turboFailureOpenHeader;
      const modelIdx = Number.isFinite(Number(r && r.activeModel)) ? Number(r.activeModel) | 0 : -1,
        modelCfg = modelIdx >= 0 && h[modelIdx] ? h[modelIdx] : null,
        baseExhaustPresetKey = String(modelCfg && (modelCfg.exhaustPreset || modelCfg.exhaustSoundPreset || modelCfg.exhaust && modelCfg.exhaust.system || modelCfg.sound && modelCfg.sound.exhaustPreset) || "stock resonated").toLowerCase().replace(/[_\-]+/g, " ").replace(/\s+/g, " ").trim(),
        exhaustPresetKey = turboFailureOpenHeader ? "open headers" : baseExhaustPresetKey,
        exhaustPresetNorm = exhaustPresetKey.replace(/\s+/g, "_");
      __pistonAudio.exhaustDepth01 = Math.max(.5, Math.min(1.8, Number(modelCfg && (modelCfg.exhaustDepth01 || modelCfg.exhaust && modelCfg.exhaust.depth01 || modelCfg.sound && modelCfg.sound.exhaustDepth01)) || 1.0));
      __pistonAudio.exhaustRing01 = Math.max(.2, Math.min(2.0, Number(modelCfg && (modelCfg.exhaustRing01 || modelCfg.exhaust && modelCfg.exhaust.ring01 || modelCfg.sound && modelCfg.sound.exhaustRing01)) || 1.0));
      __pistonAudio.exhaustSpace01 = Math.max(0, Math.min(2.0, Number(modelCfg && (modelCfg.exhaustSpace01 || modelCfg.exhaust && modelCfg.exhaust.space01 || modelCfg.sound && modelCfg.sound.exhaustSpace01)) || 1.0));
      if (exhaustPresetNorm !== __pistonAudio.exhaustPreset) {
        const exhaustProfile = __pistonAudioResolveExhaustProfile(exhaustPresetKey);
        __pistonAudio.exhaustPreset = exhaustProfile.preset;
        __pistonAudio.exhaustPulseGain = exhaustProfile.pulseGain;
        __pistonAudio.exhaustLoudness = Number.isFinite(exhaustProfile.loudness) ? exhaustProfile.loudness : 1.0;
        __pistonAudio.exhaustPulseDecay = exhaustProfile.pulseDecay;
        __pistonAudio.exhaustPulseNoise = exhaustProfile.pulseNoise;
        __pistonAudio.exhaustPulseSharpness = Number.isFinite(exhaustProfile.pulseSharpness) ? exhaustProfile.pulseSharpness : 1;
        __pistonAudio.exhaustPulseSampleGain = Number.isFinite(exhaustProfile.pulseSampleGain) ? exhaustProfile.pulseSampleGain : 1;
        __pistonAudio.exhaustNoiseSmooth = Number.isFinite(exhaustProfile.noiseSmooth) ? exhaustProfile.noiseSmooth : .14;
        __pistonAudio.exhaustHarmonicWeights = Array.isArray(exhaustProfile.harmonicWeights) ? exhaustProfile.harmonicWeights.slice(0, 6) : [1, 0, 0, 0, 0, 0];
        __pistonAudio.transientAttackMs = Number.isFinite(exhaustProfile.transientAttackMs) ? exhaustProfile.transientAttackMs : 5.5;
        __pistonAudio.transientReleaseMs = Number.isFinite(exhaustProfile.transientReleaseMs) ? exhaustProfile.transientReleaseMs : 14.0;
        __pistonAudio.highHarmTilt = Number.isFinite(exhaustProfile.highHarmTilt) ? exhaustProfile.highHarmTilt : 1.0;
        __pistonAudio.noiseBandwidth01 = Number.isFinite(exhaustProfile.noiseBandwidth01) ? exhaustProfile.noiseBandwidth01 : .60;
        __pistonAudio.exhaustGrowlGain = exhaustProfile.growlGain;
        __pistonAudio.exhaustGrowlLow = exhaustProfile.growlLow;
        __pistonAudio.exhaustGrowlMid = exhaustProfile.growlMid;
        __pistonAudio.exhaustGrowlSub = exhaustProfile.growlSub;
        __pistonAudio.exhaustDamping01 = Number.isFinite(exhaustProfile.damping01) ? exhaustProfile.damping01 : .55;
        __pistonAudio.exhaustDriveWhineGain = exhaustProfile.driveWhineGain;
        __pistonAudio.exhaustStereoSkew = exhaustProfile.stereoSkew;
        __pistonAudio.exhaustIrregularity = exhaustProfile.irregularity;
      }
      const r0 = Math.max(0, __pistonAudio.lastRpm - __pistonAudio.rpm),
        i0 = Math.max(0, __pistonAudio.lastThrottle - __pistonAudio.throttle),
        o0 = __pistonAudio.lastThrottle > .35,
        a0 = __pistonAudio.throttle < .12 && __pistonAudio.rpm > 2400 && r0 > 8,
        s0 = Math.max(0, __pistonAudio.boostBar / Math.max(.001, __pistonAudio.maxBoostBar)),
        l0 = "TURBO" === __pistonAudio.inductionType || "SUPERCHARGER" === __pistonAudio.inductionType;
      a0 && i0 > .03 && o0 && (__pistonAudio.fuelCut || l0 && s0 > .05) && (__pistonAudio.popBurst = Math.min(6, __pistonAudio.popBurst + .9 + 4.5 * i0 + .8 * s0 + (__pistonAudio.fuelCut ? .7 : 0))), __pistonAudio.lastRpm = __pistonAudio.rpm, __pistonAudio.lastThrottle = __pistonAudio.throttle;
      if (__pistonAudio.master && __pistonAudio.ctx) {
        let e = __pistonAudio.enabled && __pistonAudio.active ? Math.max(.28, Math.min(.92, .32 + .42 * Math.min(1, __pistonAudio.rpm / 7000) + .18 * Math.max(0, __pistonAudio.throttle))) : 0;
        e *= Math.max(.55, Math.min(1.65, Number.isFinite(__pistonAudio.exhaustLoudness) ? __pistonAudio.exhaustLoudness : 1.0));
        __pistonAudio.turboFailureOpenHeaderActive && (e = Math.min(.98, e + .12));
        __pistonAudio.master.gain.setTargetAtTime(Math.max(0, Math.min(1.25, e)), __pistonAudio.ctx.currentTime, .03)
      }
    }

    function __pistonPanelFmt(e, t = 1) {
      return Number.isFinite(e) ? e.toFixed(t) : "--"
    }

    function __pistonPanelDrawBar(e, t, n, r, i, o, a, s) {
      e.fillStyle = "rgba(70,80,95,.95)", e.fillRect(t, n, r, i), e.fillStyle = a, e.fillRect(t, n, Math.max(0, Math.min(r, r * Math.max(0, Math.min(1, o)))), i), e.fillStyle = "#f2f4f8", e.font = "12px Sans-Serif", e.textBaseline = "middle", e.fillText(s, t + 2, n + .5 * i), e.textBaseline = "alphabetic"
    }
    function __pistonPanelSmooth(e, t, n, wSec = .5) {
      const r = Math.max(.05, Number.isFinite(wSec) ? wSec : .5);
      __pistonPanel.smooth[e] || (__pistonPanel.smooth[e] = {
        q: [],
        sum: 0
      });
      const i = __pistonPanel.smooth[e];
      if (Number.isFinite(t) && Number.isFinite(n)) i.q.push({
        t: n,
        v: t
      }), i.sum += t;
      for (; i.q.length > 0 && n - i.q[0].t > r;) i.sum -= i.q.shift().v;
      return i.q.length > 0 ? i.sum / i.q.length : Number.isFinite(t) ? t : 0
    }
    function __pistonRound10(e) {
      return Number.isFinite(e) ? 10 * Math.round(e / 10) : 0
    }
    function __pistonRoundStep(e, step) {
      const s = Math.max(1e-9, Number(step) || 1);
      return Number.isFinite(e) ? s * Math.round(e / s) : 0
    }
    function __pistonDigitalLatch(e, t) {
      if (!__pistonPanel.digital || e - __pistonPanel.digitalTsSec >= .5) {
        __pistonPanel.digitalTsSec = e, __pistonPanel.digital = {
          throttle_in: t.throttle_in,
          throttle_eff: t.throttle_eff,
          rpm: t.rpm,
          torque_nm: __pistonRound10(t.torque_nm),
          hp: __pistonRound10(t.hp),
          speed_mps: t.speed_mps,
          brake_in: t.brake_in,
          steer: t.steer,
          steer_applied: t.steer_applied,
          clutch_engagement: t.clutch_engagement,
          tc_reduction: t.tc_reduction,
          abs_reduction: t.abs_reduction,
          avg_engine_torque_nm: __pistonRound10(t.avg_engine_torque_nm),
          slip_ratio: t.slip_ratio,
          traction_util: t.traction_util,
          lateral_force_n: t.lateral_force_n,
          yaw_rate: t.yaw_rate,
          tire_temp_k: t.tire_temp_k,
          tire_wear: t.tire_wear,
          boost_bar: t.boost_bar,
          max_boost_bar: t.max_boost_bar
        }
      }
      return __pistonPanel.digital
    }
    function __pistonRenderStrip(e, t, n) {
      __pistonEnsureStrip();
      if (!__pistonStrip.root || !__pistonStrip.ctx || !__pistonStrip.canvas) return;
      const mode = String(n && n.engine_mode ? n.engine_mode : "PISTON").toUpperCase();
      const motorStates = Array.isArray(n && n.motor_states) ? n.motor_states : [];
      const showStrip = motorStates.length > 0 || "PISTON" === mode || "ROTARY" === mode;
      __pistonStrip.root.style.display = t && showStrip ? "block" : "none";
      if (!t || !showStrip) return;
      const i = __pistonStrip.canvas,
        o = __pistonStrip.ctx,
        a = Math.max(320, (__pistonStrip.root.clientWidth || window.innerWidth - 16) | 0),
        s = Math.max(96, (__pistonStrip.root.clientHeight || 128) | 0);
      (i.width !== a || i.height !== s) && (i.width = a, i.height = s);
      const l = Number.isFinite(n && n.rpm) ? Math.max(0, n.rpm) : 0,
        c = Array.isArray(n && n.piston_pos) ? n.piston_pos.length : 0,
        u = Array.isArray(n && n.piston_pos) ? n.piston_pos : [],
        f0 = Array.isArray(n && n.piston_fire) ? n.piston_fire : [],
        s0 = Number.isFinite(n && n.init_seq) ? n.init_seq | 0 : -1;
      const d0 = Number.isFinite(__pistonStrip.lastTsMs) && __pistonStrip.lastTsMs > 0 ? Math.max(1, e - __pistonStrip.lastTsMs) : 16.6667,
        p0 = d0 / 1e3;
      __pistonStrip.lastTsMs = e;
      o.clearRect(0, 0, a, s), o.fillStyle = "#0b0f17", o.fillRect(0, 0, a, s);
      if (motorStates.length > 0) {
        const rpmAvg = Number.isFinite(n && n.rpm) ? Math.max(0, n.rpm) : 0;
        const spinStep = (2 * Math.PI * rpmAvg / 60 / 25) * p0;
        __pistonStrip.slowCycleRad += spinStep;
        __pistonStrip.slowCycleRad %= 4 * Math.PI;
        __pistonStrip.slowCycleRad < 0 && (__pistonStrip.slowCycleRad += 4 * Math.PI);
        const marginX = 14,
          topY = 20,
          h = s - 30,
          count = Math.max(1, motorStates.length),
          gap = 8,
          wBox = Math.max(84, Math.floor((a - 2 * marginX - (count - 1) * gap) / count));
        const drawIce = (cx, by, bw, bh, phase, firing) => {
          const x0 = cx - bw * 0.42,
            y0 = by - bh * 0.55,
            ww = bw * 0.84,
            hh = bh * 0.80,
            yTop = y0 + 8,
            yBot = y0 + hh - 12,
            yMid = yTop + (0.5 - 0.5 * Math.cos(phase % (2 * Math.PI))) * (yBot - yTop);
          o.strokeStyle = "#324053", o.lineWidth = 2, o.strokeRect(x0, y0, ww, hh);
          o.strokeStyle = firing ? "#ffb45f" : "#8ea0b8", o.lineWidth = 3, o.beginPath(), o.moveTo(cx, yMid + 8), o.lineTo(cx, by + bh * 0.30), o.stroke();
          o.fillStyle = firing ? "#ffd27a" : "#dbe3ee", o.fillRect(x0 + 6, yMid, ww - 12, 14);
          o.strokeStyle = firing ? "#ff8a3d" : "#4e5b6d", o.lineWidth = 2, o.beginPath(), o.moveTo(cx - 8, by + bh * 0.30), o.lineTo(cx, by + bh * 0.42), o.lineTo(cx + 8, by + bh * 0.30), o.stroke();
          if (firing) {
            o.fillStyle = "rgba(255,150,60,.85)", o.beginPath(), o.moveTo(cx, yMid - 2), o.lineTo(cx - 10, yMid - 14), o.lineTo(cx + 10, yMid - 14), o.closePath(), o.fill()
          }
        };
        const drawRot = (cx, cy, r, phase, firing) => {
          o.save(), o.translate(cx, cy), o.beginPath();
          for (let k0 = 0; k0 <= 220; k0++) {
            const th = 2 * Math.PI * k0 / 220,
              xh = r * (1.03 * Math.cos(th) + .28 * Math.cos(2 * th)),
              yh = r * (.94 * Math.sin(th) - .24 * Math.sin(2 * th));
            0 === k0 ? o.moveTo(xh, yh) : o.lineTo(xh, yh);
          }
          o.closePath(), o.strokeStyle = "#3f4d62", o.lineWidth = 3, o.stroke(), o.rotate(phase + Math.PI / 6), o.beginPath();
          for (let q = 0; q < 3; q++) {
            const th = 2 * Math.PI * q / 3;
            o.lineTo(.72 * r * Math.cos(th), .72 * r * Math.sin(th));
          }
          o.closePath(), o.fillStyle = firing ? "#ffd27a" : "#dbe3ee", o.strokeStyle = firing ? "#ff9640" : "#5b6a7f", o.lineWidth = 2, o.fill(), o.stroke(), o.restore();
        };
        const drawEv = (cx, cy, r, phase, torque01) => {
          o.strokeStyle = "#3f4d62", o.lineWidth = 3, o.beginPath(), o.arc(cx, cy, r, 0, 2 * Math.PI), o.stroke();
          o.strokeStyle = "#35506f", o.lineWidth = 2;
          for (let k0 = 0; k0 < 6; k0++) {
            const th = phase + 2 * Math.PI * k0 / 6,
              x1 = cx + (r - 10) * Math.cos(th),
              y1 = cy + (r - 10) * Math.sin(th),
              x2 = cx + (r - 3) * Math.cos(th),
              y2 = cy + (r - 3) * Math.sin(th);
            o.beginPath(), o.moveTo(x1, y1), o.lineTo(x2, y2), o.stroke();
          }
          const rotorR = Math.max(8, r * 0.42);
          o.fillStyle = "rgba(94,201,255,.18)", o.beginPath(), o.arc(cx, cy, rotorR, 0, 2 * Math.PI), o.fill();
          o.strokeStyle = "#76ccff", o.lineWidth = 3, o.beginPath(), o.moveTo(cx, cy), o.lineTo(cx + rotorR * Math.cos(phase * 1.25), cy + rotorR * Math.sin(phase * 1.25)), o.stroke();
          if (torque01 > .08) {
            o.strokeStyle = "rgba(118,204,255,.75)", o.lineWidth = 2, o.beginPath(), o.arc(cx, cy, r + 6, phase - .9, phase + .9), o.stroke()
          }
        };
        o.fillStyle = "#d8dee8", o.font = "12px Sans-Serif", o.fillText("Power Units", 14, 14);
        for (let mi = 0; mi < count; mi++) {
          const ms = motorStates[mi] || {},
            xB = marginX + mi * (wBox + gap),
            yB = topY,
            cx = Math.round(xB + wBox / 2),
            cy = Math.round(yB + 0.58 * h),
            typ = String(ms.type || "piston").toLowerCase(),
            elemCount = Math.max(1, Math.min(24, Math.round(Number(ms.elem_count || 1)))),
            rpmM = Number.isFinite(ms.rpm) ? Math.max(0, ms.rpm) : rpmAvg,
            tqM = Number.isFinite(ms.torque_nm) ? ms.torque_nm : 0,
            gearM = Number.isFinite(ms.gear) ? Math.round(ms.gear) : 0,
            phase = __pistonStrip.slowCycleRad + mi * 0.9 + 2 * Math.PI * (rpmM / Math.max(1, rpmAvg + 1)),
            tq01 = Math.max(0, Math.min(1, Math.abs(tqM) / 2000)),
            firing = Math.sin(phase) > 0.94;
          o.strokeStyle = "#273240", o.lineWidth = 1.5, o.strokeRect(xB, yB, wBox, h);
          if (typ.indexOf("elec") >= 0 || typ.indexOf("ev") >= 0 || typ.indexOf("motor") >= 0) {
            const cols = Math.max(1, elemCount);
            const cellW = (wBox - 14) / cols,
              cellH = (h - 28);
            for (let ei = 0; ei < elemCount; ei++) {
              const ex = xB + 7 + cellW * (ei + .5),
                ey = yB + 18 + .5 * cellH,
                er = Math.max(8, Math.min(16, .36 * Math.min(cellW, cellH)));
              drawEv(Math.round(ex), Math.round(ey), er, phase + .8 * ei, tq01);
            }
            o.fillStyle = "#8ecfff";
          } else if (typ.indexOf("rot") >= 0) {
            const cols = Math.max(1, elemCount);
            const cellW = (wBox - 14) / cols,
              cellH = (h - 28);
            for (let ei = 0; ei < elemCount; ei++) {
              const ex = xB + 7 + cellW * (ei + .5),
                ey = yB + 18 + .5 * cellH,
                er = Math.max(8, Math.min(15, .34 * Math.min(cellW, cellH)));
              drawRot(Math.round(ex), Math.round(ey), er, phase + .9 * ei, firing && ei % 2 == 0);
            }
            o.fillStyle = "#f3d398";
          } else {
            const cols = Math.max(1, elemCount);
            const cellW = (wBox - 10) / cols,
              cellH = (h - 26);
            for (let ei = 0; ei < elemCount; ei++) {
              const ex = xB + 5 + cellW * (ei + .5),
                ey = yB + 16 + .5 * cellH;
              drawIce(Math.round(ex), Math.round(ey), .95 * cellW, .95 * cellH, phase + .45 * ei, firing && ei % 3 == 0);
            }
            o.fillStyle = "#dbe3ee";
          }
          const tag = typ.indexOf("elec") >= 0 || typ.indexOf("ev") >= 0 || typ.indexOf("motor") >= 0 ? "EV" : (typ.indexOf("rot") >= 0 ? "ROT" : "ICE");
          o.font = '11px "Courier New", monospace', o.fillText("M" + (Number.isFinite(ms.index) ? Math.round(ms.index) : mi + 1) + " " + tag + "x" + elemCount + " G" + (0 == gearM ? "N" : gearM), xB + 6, yB + 14);
          o.fillText(__pistonPanelFmt(rpmM, 0) + " rpm", xB + 6, yB + h - 8);
        }
        return;
      }
      if ("ROTARY" === mode) {
        const rotorCountFromTelemetry = Number.isFinite(n && n.rotor_count) ? Math.round(n.rotor_count) : NaN;
        const rotorCountFromLegacy = c > 0 ? Math.max(1, Math.round(c / 3)) : 0;
        const rotorCount = Math.max(1, Math.min(4, Number.isFinite(rotorCountFromTelemetry) ? rotorCountFromTelemetry : rotorCountFromLegacy || 2));
        const rpmScaled = 2 * Math.PI * l / 60 / 25;
        __pistonStrip.slowCycleRad += rpmScaled * p0;
        __pistonStrip.slowCycleRad %= 2 * Math.PI;
        __pistonStrip.slowCycleRad < 0 && (__pistonStrip.slowCycleRad += 2 * Math.PI);
        o.fillStyle = "#d8dee8", o.font = "12px Sans-Serif", o.fillText("Rotary Combustion", 16, 16);
        const marginX = 24,
          span = a - 2 * marginX,
          slotW = span / rotorCount,
          cy = Math.round(.56 * s),
          houseR = Math.max(18, Math.min(38, .2 * Math.min(slotW, s))),
          rotorR = .72 * houseR;
        const drawHousing = (cx, r) => {
          o.save(), o.translate(cx, cy), o.beginPath();
          for (let i0 = 0; i0 <= 240; i0++) {
            const th = 2 * Math.PI * i0 / 240,
              x = r * (1.03 * Math.cos(th) + .28 * Math.cos(2 * th)),
              y = r * (.94 * Math.sin(th) - .24 * Math.sin(2 * th));
            0 === i0 ? o.moveTo(x, y) : o.lineTo(x, y);
          }
          o.closePath(), o.strokeStyle = "#3f4d62", o.lineWidth = 3, o.stroke(), o.restore()
        };
        for (let i0 = 0; i0 < rotorCount; i0++) {
          const cx = Math.round(marginX + slotW * (i0 + .5)),
            phase = (__pistonStrip.slowCycleRad + 2 * Math.PI * i0 / rotorCount) % (2 * Math.PI),
            face = Math.floor(3 * phase / (2 * Math.PI)) % 3,
            fireIdx = Math.min(f0.length - 1, Math.max(0, i0 * 3 + face)),
            firing = fireIdx >= 0 && !!f0[fireIdx];
          drawHousing(cx, houseR);
          o.save(), o.translate(cx, cy), o.rotate(phase + Math.PI / 6), o.beginPath();
          for (let k0 = 0; k0 < 3; k0++) {
            const th = 2 * Math.PI * k0 / 3;
            o.lineTo(rotorR * Math.cos(th), rotorR * Math.sin(th));
          }
          o.closePath(), o.fillStyle = firing ? "#ffd27a" : "#dbe3ee", o.strokeStyle = firing ? "#ff9640" : "#5b6a7f", o.lineWidth = 2, o.fill(), o.stroke(), o.restore();
          o.fillStyle = "#5f6f84", o.beginPath(), o.arc(cx, cy, Math.max(4, .16 * rotorR), 0, 2 * Math.PI), o.fill();
          if (firing) {
            o.fillStyle = "rgba(255,150,60,.85)", o.beginPath(), o.moveTo(cx, cy - houseR - 4), o.lineTo(cx - 10, cy - houseR - 18), o.lineTo(cx + 10, cy - houseR - 18), o.closePath(), o.fill()
          }
        }
        o.fillStyle = "#9ea9b7", o.font = '12px "Courier New", monospace', o.fillText("RPM " + __pistonPanelFmt(l, 0) + "  |  " + rotorCount + " ROTOR", a - 190, 16);
        return;
      }
      if (!c) {
        o.fillStyle = "#9ea9b7", o.font = '12px "Courier New", monospace', o.fillText("No piston telemetry", 16, 20);
        return;
      }
      const pClamp01 = e0 => {
        const t0 = Number(e0);
        return Number.isFinite(t0) ? Math.max(0, Math.min(1, t0)) : .5
      };
      if (!Array.isArray(__pistonStrip.slotOrder) || __pistonStrip.slotOrder.length !== c || __pistonStrip.mapInitSeq !== s0) {
        __pistonStrip.slotOrder = [];
        for (let e0 = 0, t0 = c - 1; e0 <= t0; e0++, t0--) __pistonStrip.slotOrder.push(e0), e0 !== t0 && __pistonStrip.slotOrder.push(t0);
        __pistonStrip.mapInitSeq = s0;
        const e0 = __pistonStrip.slotOrder && __pistonStrip.slotOrder.length ? __pistonStrip.slotOrder[0] : 0,
          t0 = pClamp01(u[e0]);
        __pistonStrip.slowCycleRad = Math.acos(1 - 2 * t0)
      }
      Number.isFinite(__pistonStrip.slowCycleRad) || (__pistonStrip.slowCycleRad = 0);
      if (Math.abs(__pistonStrip.slowCycleRad) < 1e-9 && c > 0) {
        const e0 = __pistonStrip.slotOrder && __pistonStrip.slotOrder.length ? __pistonStrip.slotOrder[0] : 0,
          t0 = pClamp01(u[e0]);
        __pistonStrip.slowCycleRad = Math.acos(1 - 2 * t0)
      }
      const g0 = 2 * Math.PI * l / 60 / 25;
      __pistonStrip.slowCycleRad += g0 * p0;
      __pistonStrip.slowCycleRad %= 4 * Math.PI;
      __pistonStrip.slowCycleRad < 0 && (__pistonStrip.slowCycleRad += 4 * Math.PI);
      const f = 20,
        d = 18,
        p = a - 2 * f,
        g = Math.max(22, Math.min(42, (p - (c - 1) * 6) / c)),
        y = 6,
        b = f + .5 * (p - c * g - (c - 1) * y),
        k = 18,
        v = s - 20,
        w = 44,
        x = v - w,
        S = .5 * (x + k),
        T = 18;
      o.fillStyle = "#d8dee8", o.font = "12px Sans-Serif", o.fillText("Combustion", 16, 16);
      for (let e0 = 0; e0 < c; e0++) {
        const t1 = __pistonStrip.slotOrder && __pistonStrip.slotOrder.length === c ? __pistonStrip.slotOrder[e0] : e0,
          n4 = (__pistonStrip.slowCycleRad + 4 * Math.PI * t1 / c) % (4 * Math.PI),
          th = n4 % (2 * Math.PI);
        const t0 = b + e0 * (g + y),
          n0 = .5 - .5 * Math.cos(th),
          r0 = x + n0 * (k - x),
          i0 = n4 >= 2 * Math.PI && n4 < 2.22 * Math.PI,
          l0 = t0 + .5 * g,
          c0 = r0 + 8;
        o.strokeStyle = "#2b3441", o.lineWidth = 2, o.strokeRect(t0, k, g, x - k + 22);
        o.strokeStyle = i0 ? "#ffb45f" : "#8ea0b8", o.lineWidth = 3, o.beginPath(), o.moveTo(l0, c0), o.lineTo(l0, S + 10), o.stroke();
        o.fillStyle = i0 ? "#ffd27a" : "#dbe3ee", o.fillRect(t0 + 3, r0, g - 6, 16);
        o.strokeStyle = i0 ? "#ff8a3d" : "#4e5b6d", o.lineWidth = 2, o.beginPath(), o.moveTo(l0 - 9, S + 10), o.lineTo(l0, v), o.lineTo(l0 + 9, S + 10), o.stroke();
        if (i0) {
          o.fillStyle = "rgba(255,150,60,.85)", o.beginPath(), o.moveTo(l0, r0 - 2), o.lineTo(l0 - 12, r0 - 18), o.lineTo(l0 + 12, r0 - 18), o.closePath(), o.fill()
        }
      }
      o.strokeStyle = "#445063", o.lineWidth = 3, o.beginPath(), o.moveTo(f, v), o.lineTo(a - f, v), o.stroke();
      o.fillStyle = "#9ea9b7", o.font = '12px "Courier New", monospace', o.fillText("RPM " + __pistonPanelFmt(l, 0) + "  |  " + c + " CYL", a - 150, 16)
    }

    function __pistonRenderSharedUi(e) {
      if (lightweightRaceGraphics) return;
      __pistonEnsurePanel();
      __pistonEnsureStrip();
      if (!__pistonPanel.root || !__pistonPanel.ctx) return;
      const active = !!(e && !e.pause && e.activeModel != m);
      if (!active) {
        if (__pistonPanel.root.style.display !== "none") __pistonPanel.root.style.display = "none";
        __pistonPanel.lastTsMs = 0;
        __pistonAudioUpdate(!1, null, e);
        __pistonRenderStrip(performance.now(), !1, null);
        return;
      }
      if (__pistonPanel.root.style.display !== "block") __pistonPanel.root.style.display = "block";
      const n0 = performance.now();
      // The detailed instruments are independent of the driving canvas and lap clock.
      if (__pistonPanel.lastTsMs && n0 - __pistonPanel.lastTsMs < 1000 / 15) return;
      __pistonPanel.lastTsMs = n0;
      const tsAvg = n0 / 1e3;
      const n = __pistonPanel.ctx,
        r = __pistonPanel.canvas,
        i = __pistonWs.lastState || {},
        o = Number.isFinite(i.throttle_in) ? i.throttle_in : e.acceleratorPressed ? 1 : 0,
        a = Number.isFinite(i.throttle_eff) ? i.throttle_eff : o,
        s = Number.isFinite(i.rpm) ? i.rpm : Number.isFinite(e.__pistonRpm) ? e.__pistonRpm : 0,
        l = Number.isFinite(i.speed_mps) ? i.speed_mps : Number.isFinite(e.__pistonSpeedMps) ? e.__pistonSpeedMps : 0,
        tq = Number.isFinite(i.torque_nm) ? i.torque_nm : 0,
        tqAvg = Number.isFinite(i.avg_engine_torque_nm) ? i.avg_engine_torque_nm : tq,
        hp = Number.isFinite(i.hp) ? i.hp : tq * s / 7127,
        c = Number.isFinite(i.brake_in) ? i.brake_in : e.brakePressed || e.ebrakePressed ? 1 : 0,
        u = Number.isFinite(i.steer) ? i.steer : (e.rightPressed ? 1 : 0) - (e.leftPressed ? 1 : 0),
        uA = Number.isFinite(i.steer_applied) ? i.steer_applied : u,
        ce = Number.isFinite(i.clutch_engagement) ? i.clutch_engagement : 1,
        tcEnabled = "boolean" == typeof i.tc_enabled ? i.tc_enabled : !!e.__pistonTcEnabled,
        tcRed = Number.isFinite(i.tc_reduction) ? i.tc_reduction : 0,
        absRed = Number.isFinite(i.abs_reduction) ? i.abs_reduction : 0,
        fzfl = Number.isFinite(i.fz_fl_n) ? i.fz_fl_n : 0,
        fzfr = Number.isFinite(i.fz_fr_n) ? i.fz_fr_n : 0,
        fzrl = Number.isFinite(i.fz_rl_n) ? i.fz_rl_n : 0,
        fzrr = Number.isFinite(i.fz_rr_n) ? i.fz_rr_n : 0,
        fxfl = Number.isFinite(i.fx_fl_n) ? i.fx_fl_n : 0,
        fxfr = Number.isFinite(i.fx_fr_n) ? i.fx_fr_n : 0,
        fxrl = Number.isFinite(i.fx_rl_n) ? i.fx_rl_n : 0,
        fxrr = Number.isFinite(i.fx_rr_n) ? i.fx_rr_n : 0,
        fyfl = Number.isFinite(i.fy_fl_n) ? i.fy_fl_n : 0,
        fyfr = Number.isFinite(i.fy_fr_n) ? i.fy_fr_n : 0,
        fyrl = Number.isFinite(i.fy_rl_n) ? i.fy_rl_n : 0,
        fyrr = Number.isFinite(i.fy_rr_n) ? i.fy_rr_n : 0,
        flLoadN = Math.hypot(fxfl, fyfl),
        frLoadN = Math.hypot(fxfr, fyfr),
        rlLoadN = Math.hypot(fxrl, fyrl),
        rrLoadN = Math.hypot(fxrr, fyrr),
        slip = Number.isFinite(i.slip_ratio) ? i.slip_ratio : Number.isFinite(e.__pistonSlipRatio) ? e.__pistonSlipRatio : 0,
        traction = Number.isFinite(i.traction_util) ? i.traction_util : Number.isFinite(e.__pistonTractionUtil) ? e.__pistonTractionUtil : 0,
        d = Number.isFinite(i.lateral_force_n) ? i.lateral_force_n : Number.isFinite(e.__pistonLateralForceN) ? e.__pistonLateralForceN : 0,
        p = Number.isFinite(i.yaw_rate) ? i.yaw_rate : Number.isFinite(e.turnv) ? e.turnv : 0,
        g = Number.isFinite(i.tire_temp_k) ? i.tire_temp_k : Number.isFinite(e.__pistonTireTempK) ? e.__pistonTireTempK : 300,
        y = Number.isFinite(i.tire_wear) ? i.tire_wear : Number.isFinite(e.__pistonTireWear) ? e.__pistonTireWear : 0,
        boostBarG = Number.isFinite(i.boost_bar) ? Math.max(0, i.boost_bar) : 0,
        maxBoostBarG = Number.isFinite(i.max_boost_bar) ? Math.max(.2, i.max_boost_bar) : Math.max(.2, 1.25 * boostBarG),
        b = Number.isFinite(i.gear) ? Math.max(0, Math.round(i.gear)) : Math.max(0, Math.round(e.gear || 0)),
        modelCfg = h[e.activeModel] ? h[e.activeModel] : h[0],
        redlineSafe = modelCfg && f[modelCfg.engine] && Number.isFinite(f[modelCfg.engine].redline) ? f[modelCfg.engine].redline : 7e3,
        k = modelCfg && modelCfg.called ? modelCfg.called : "Bugatti Chiron",
        isBugatti = /bugatti|chiron/i.test(k),
        motorStates = Array.isArray(i.motor_states) ? i.motor_states : [];
      const seq = Number.isFinite(i.init_seq) ? i.init_seq | 0 : -1;
      seq !== (e.__pistonPeakSeq | 0) && (e.__pistonPeakSeq = seq, e.__pistonPeakRpm = 0, e.__pistonPeakGearboxRpm = 0, e.__pistonPeakWheelRpm = 0);
      const msPeak0 = motorStates.length ? motorStates[0] || {} : {},
        gearRatioPeak = b > 0 && modelCfg && Array.isArray(modelCfg.gears) && Number.isFinite(modelCfg.gears[b - 1]) ? Math.abs(Number(modelCfg.gears[b - 1])) : NaN,
        finalDrivePeak = modelCfg && Number.isFinite(modelCfg.finalDrive) ? Math.abs(Number(modelCfg.finalDrive)) : NaN,
        speedRefPeak = Number.isFinite(i.speed_ref_radius_m) ? Math.max(1e-6, Math.abs(Number(i.speed_ref_radius_m))) : modelCfg && Number.isFinite(modelCfg.wheelRadius) ? Math.max(1e-6, Math.abs(Number(modelCfg.wheelRadius))) : NaN,
        wheelRpmPeakNow = Number.isFinite(l) && Number.isFinite(speedRefPeak) ? Math.abs(60 * l / (2 * Math.PI * speedRefPeak)) : NaN,
        wheelCoupledRpmPeak = Number.isFinite(msPeak0.wheel_coupled_rpm) ? Math.abs(Number(msPeak0.wheel_coupled_rpm)) : NaN;
      let gearboxRpmPeakNow = NaN;
      Number.isFinite(wheelCoupledRpmPeak) && Number.isFinite(gearRatioPeak) && gearRatioPeak > 1e-6 ? gearboxRpmPeakNow = wheelCoupledRpmPeak / gearRatioPeak : Number.isFinite(wheelRpmPeakNow) && Number.isFinite(finalDrivePeak) && finalDrivePeak > 1e-6 && (gearboxRpmPeakNow = wheelRpmPeakNow * finalDrivePeak);
      Number.isFinite(s) && (e.__pistonPeakRpm = Math.max(Number(e.__pistonPeakRpm) || 0, Math.abs(s)));
      Number.isFinite(gearboxRpmPeakNow) && (e.__pistonPeakGearboxRpm = Math.max(Number(e.__pistonPeakGearboxRpm) || 0, gearboxRpmPeakNow));
      Number.isFinite(wheelRpmPeakNow) && (e.__pistonPeakWheelRpm = Math.max(Number(e.__pistonPeakWheelRpm) || 0, wheelRpmPeakNow));
      const panelW = __pistonPanel.root && __pistonPanel.root.clientWidth > 40 ? __pistonPanel.root.clientWidth : 500;
      if (r.width !== panelW) r.width = panelW;
      const baseH = 430;
      const globalRows = motorStates.length <= 0 ? 16 : 15;
      const textY0 = 78;
      const textReq = textY0 + globalRows * 14 + 2 + Math.max(0, motorStates.length) * (3 * 14) + 20;
      const globalBarCount = motorStates.length <= 0 ? 11 : 10;
      const globalBarReq = 94 + globalBarCount * 12 + 4;
      const barReq = globalBarReq + Math.max(0, motorStates.length) * 99 + 20;
      const neededH = Math.max(baseH, textReq, barReq);
      if (r.height !== neededH) r.height = neededH;
      __pistonRenderStrip(n0, active, i), __pistonAudioUpdate(active, i, e);
      const oD = __pistonPanelSmooth("throttle_in", o, tsAvg),
        aD = __pistonPanelSmooth("throttle_eff", a, tsAvg),
        sD = __pistonPanelSmooth("rpm", s, tsAvg, .1),
        tqD = __pistonPanelSmooth("torque_nm", tq, tsAvg),
        tqAvgD = __pistonPanelSmooth("avg_engine_torque_nm", tqAvg, tsAvg),
        hpD = __pistonPanelSmooth("hp", hp, tsAvg),
        lD = l,
        cD = __pistonPanelSmooth("brake_in", c, tsAvg),
        uD = __pistonPanelSmooth("steer", u, tsAvg),
        uAD = __pistonPanelSmooth("steer_applied", uA, tsAvg),
        ceD = __pistonPanelSmooth("clutch_engagement", ce, tsAvg),
        tcD = __pistonPanelSmooth("tc_reduction", tcRed, tsAvg),
        absD = __pistonPanelSmooth("abs_reduction", absRed, tsAvg),
        slipD = __pistonPanelSmooth("slip_ratio", slip, tsAvg),
        tractionD = __pistonPanelSmooth("traction_util", traction, tsAvg),
        dD = __pistonPanelSmooth("lateral_force_n", d, tsAvg),
        pD = __pistonPanelSmooth("yaw_rate", p, tsAvg),
        gD = __pistonPanelSmooth("tire_temp_k", g, tsAvg),
        yD = __pistonPanelSmooth("tire_wear", y, tsAvg);
      const dig = __pistonDigitalLatch(tsAvg, {
        throttle_in: o,
        throttle_eff: a,
        rpm: s,
        torque_nm: tq,
        hp: hp,
        speed_mps: l,
        brake_in: c,
        steer: u,
        steer_applied: uA,
        clutch_engagement: ce,
        tc_reduction: tcRed,
        abs_reduction: absRed,
        avg_engine_torque_nm: tqAvg,
        slip_ratio: slip,
        traction_util: traction,
        lateral_force_n: d,
        yaw_rate: p,
        tire_temp_k: g,
        tire_wear: y,
        boost_bar: boostBarG,
        max_boost_bar: maxBoostBarG
      });
      n.clearRect(0, 0, r.width, r.height), n.fillStyle = "#11141c", n.fillRect(0, 0, r.width, r.height), n.fillStyle = "#e8ebf0", n.font = "bold 22px Sans-Serif", n.fillText("Piston Metrics", 20, 34), n.fillStyle = __pistonWs.connected ? "#7ad67f" : "#d67474", n.font = "12px Sans-Serif", n.fillText(__pistonWs.connected ? "connected" : "disconnected", Math.max(380, r.width - 180), 20), n.fillStyle = "#b7bfcc", n.font = "12px Sans-Serif", n.fillText(k, 20, 54), n.fillStyle = "#e2e7ef", n.font = '14px "Courier New", monospace';
      let v = 78;
      const w = 14;
      const x = 356,
        S = Math.max(170, r.width - x - 14),
        T = 12;
      let C = 94;
      n.font = '12px "Courier New", monospace';
      n.fillStyle = "#e2e7ef";
      n.fillText("Throttle " + __pistonPanelFmt(100 * dig.throttle_in, 1) + "%  Th* " + __pistonPanelFmt(100 * dig.throttle_eff, 1) + "%", 20, v), v += w;
      if (motorStates.length <= 0) {
        n.fillText("RPM " + __pistonPanelFmt(dig.rpm, 0) + "  Tq " + __pistonPanelFmt(dig.torque_nm, 0) + "Nm  HP " + __pistonPanelFmt(dig.hp, 0), 20, v), v += w;
      }
      n.fillText("Peak RPM " + __pistonPanelFmt(e.__pistonPeakRpm || 0, 0) + "  Gbx " + __pistonPanelFmt(e.__pistonPeakGearboxRpm || 0, 0) + "  Wheel " + __pistonPanelFmt(e.__pistonPeakWheelRpm || 0, 0), 20, v), v += w;
      n.fillText("Speed " + __pistonPanelFmt(3.6 * dig.speed_mps, 1) + "kph  Gear " + (0 == b ? "N" : b), 20, v), v += w;
      n.fillText("AutoShift: " + (e.autoshift ? "ON" : "OFF") + "  TC: " + (tcEnabled ? "ON" : "OFF"), 20, v), v += w;
      if (motorStates.length <= 0) {
        n.fillText("Brake " + __pistonPanelFmt(100 * dig.brake_in, 0) + "%  Clutch " + __pistonPanelFmt(100 * dig.clutch_engagement, 1) + "%", 20, v), v += w;
      } else {
        n.fillText("Brake " + __pistonPanelFmt(100 * dig.brake_in, 0) + "%", 20, v), v += w;
      }
      n.fillText("Steer cmd/ap " + __pistonPanelFmt(100 * dig.steer, 0) + "/" + __pistonPanelFmt(100 * dig.steer_applied, 0) + "%", 20, v), v += w;
      n.fillText("TC/ABS cut " + __pistonPanelFmt(100 * dig.tc_reduction, 0) + "% / " + __pistonPanelFmt(100 * dig.abs_reduction, 0) + "%", 20, v), v += w;
      n.fillText("Slip " + __pistonPanelFmt(dig.slip_ratio, 3) + "  Tract " + __pistonPanelFmt(100 * dig.traction_util, 0) + "%", 20, v), v += w;
      n.fillText("Yaw " + __pistonPanelFmt(dig.yaw_rate, 2) + "rad/s  LatF " + __pistonPanelFmt(dig.lateral_force_n, 0) + "N", 20, v), v += w;
      if (motorStates.length <= 0) {
        n.fillText("TqAvg(100ms) " + __pistonPanelFmt(dig.avg_engine_torque_nm, 0) + "Nm", 20, v), v += w;
      }
      if (motorStates.length <= 0) {
        n.fillText("Boost " + __pistonPanelFmt(dig.boost_bar, 2) + "bar (" + __pistonPanelFmt(14.5037738 * dig.boost_bar, 1) + "psi)", 20, v), v += w;
      }
      n.fillText("Fz FL/FR " + __pistonPanelFmt(fzfl, 0) + "/" + __pistonPanelFmt(fzfr, 0) + "  RL/RR " + __pistonPanelFmt(fzrl, 0) + "/" + __pistonPanelFmt(fzrr, 0), 20, v), v += w;
      n.fillText("Fx FL/FR " + __pistonPanelFmt(fxfl, 0) + "/" + __pistonPanelFmt(fxfr, 0) + "  RL/RR " + __pistonPanelFmt(fxrl, 0) + "/" + __pistonPanelFmt(fxrr, 0), 20, v), v += w;
      n.fillText("|Fxy| FL/FR " + __pistonPanelFmt(flLoadN, 0) + "/" + __pistonPanelFmt(frLoadN, 0) + "  RL/RR " + __pistonPanelFmt(rlLoadN, 0) + "/" + __pistonPanelFmt(rrLoadN, 0), 20, v), v += w;
      n.fillText("Tire T/W " + __pistonPanelFmt(dig.tire_temp_k, 0) + "K / " + __pistonPanelFmt(100 * dig.tire_wear, 1) + "%", 20, v), v += w + 2;
      const barH = 10,
        barStep = 12;
      __pistonPanelDrawBar(n, x, C, S, barH, oD, "#50be78", "Throttle"), C += barStep;
      if (motorStates.length <= 0) {
        __pistonPanelDrawBar(n, x, C, S, barH, Math.min(1, sD / Math.max(1200, redlineSafe)), "#4a8bff", "RPM"), C += barStep;
        __pistonPanelDrawBar(n, x, C, S, barH, Math.min(1, Math.abs(tqD) / 2000), "#c278ff", "Torque Raw"), C += barStep;
        __pistonPanelDrawBar(n, x, C, S, barH, Math.min(1, Math.abs(tqAvgD) / 2000), "#9f92ff", "Torque 100ms"), C += barStep;
        __pistonPanelDrawBar(n, x, C, S, barH, Math.min(1, Math.abs(hpD) / 1800), "#6bc8ff", "HP"), C += barStep;
        __pistonPanelDrawBar(n, x, C, S, barH, Math.min(1, Math.max(0, dig.boost_bar) / Math.max(.2, dig.max_boost_bar)), "#ff73ad", "Boost"), C += barStep;
      }
      __pistonPanelDrawBar(n, x, C, S, barH, Math.min(1, Math.abs(slipD) / .2), "#b68bff", "Slip"), C += barStep;
      __pistonPanelDrawBar(n, x, C, S, barH, Math.min(1, tractionD), "#5fc9ff", "Traction"), C += barStep;
      __pistonPanelDrawBar(n, x, C, S, barH, Math.min(1, tcD), "#ff8d57", "TC Cut"), C += barStep;
      __pistonPanelDrawBar(n, x, C, S, barH, Math.min(1, absD), "#ffb957", "ABS Cut"), C += barStep;
      if (motorStates.length <= 0) {
        __pistonPanelDrawBar(n, x, C, S, barH, Math.min(1, ceD), "#6fd2a0", "Clutch Eng"), C += barStep + 4;
      } else {
        C += 4;
      }
      if (motorStates.length > 0) {
        n.fillStyle = "#d4dbe7", n.font = "bold 12px Sans-Serif", n.strokeStyle = "#2e3744", n.beginPath(), n.moveTo(x - 8, 66), n.lineTo(x - 8, r.height - 10), n.stroke();
        n.font = '12px "Courier New", monospace';
        let shown = 0;
        const maxByText = Math.max(0, Math.floor((r.height - v - 10) / (3 * w)));
        const maxByBars = Math.max(0, Math.floor((r.height - C - 10) / 99));
        const maxShow = Math.max(0, Math.min(maxByText, maxByBars, motorStates.length));
        for (let mi = 0; mi < maxShow; mi++) {
          const ms = motorStates[mi] || {};
          const idx = Number.isFinite(ms.index) ? Math.max(1, Math.round(ms.index)) : mi + 1;
          const typ = String(ms.type || "piston").toLowerCase();
          const typTag = typ.indexOf("elec") >= 0 || typ.indexOf("ev") >= 0 || typ.indexOf("motor") >= 0 ? "EV" : (typ.indexOf("rot") >= 0 ? "ROT" : "ICE");
          const gear = Number.isFinite(ms.gear) ? Math.round(ms.gear) : 0;
          const rpmU = Number.isFinite(ms.rpm) ? ms.rpm : 0;
          const redlineU = Number.isFinite(ms.redline_rpm) ? Math.max(1200, ms.redline_rpm) : redlineSafe;
          const fuelCutU = !!ms.fuel_cut;
          const tqU = Number.isFinite(ms.torque_nm) ? ms.torque_nm : 0;
          const hpU = Number.isFinite(ms.hp) ? ms.hp : (tqU * rpmU / 7127);
          const clU = Number.isFinite(ms.clutch_engagement) ? ms.clutch_engagement : 1;
          const wcRpmU = Number.isFinite(ms.wheel_coupled_rpm) ? ms.wheel_coupled_rpm : 0;
          const dRpmU = Number.isFinite(ms.rpm_delta_post) ? ms.rpm_delta_post : (Number.isFinite(ms.rpm_delta) ? ms.rpm_delta : 0);
          const loadU = Number.isFinite(ms.coupled_load_nm) ? ms.coupled_load_nm : 0;
          const boostBarU = Number.isFinite(ms.boost_bar) ? Math.max(0, ms.boost_bar) : 0;
          const boostRefU = Number.isFinite(i.max_boost_bar) ? Math.max(.2, i.max_boost_bar) : Math.max(.2, 1.25 * boostBarU);
          const rpmUS = __pistonPanelSmooth("m" + idx + "_rpm", rpmU, tsAvg, .5);
          const tqUS = __pistonPanelSmooth("m" + idx + "_tq", tqU, tsAvg, .5);
          const hpUS = __pistonPanelSmooth("m" + idx + "_hp", hpU, tsAvg, .5);
          const clUS = __pistonPanelSmooth("m" + idx + "_cl", clU, tsAvg, .5);
          const wcRpmUS = __pistonPanelSmooth("m" + idx + "_wc_rpm", wcRpmU, tsAvg, .5);
          const dRpmUS = __pistonPanelSmooth("m" + idx + "_drpm", dRpmU, tsAvg, .5);
          const loadUS = __pistonPanelSmooth("m" + idx + "_load_nm", loadU, tsAvg, .5);
          const boostBarUS = __pistonPanelSmooth("m" + idx + "_boost_bar", boostBarU, tsAvg, .5);
          const rpmBar = __pistonPanelSmooth("m" + idx + "_rpm_bar", rpmU, tsAvg, .12);
          const rpmTxt = __pistonRoundStep(rpmUS, 100);
          const tqTxt = __pistonRoundStep(tqUS, 10);
          const hpTxt = __pistonRoundStep(hpUS, 10);
          const loadTxt = __pistonRoundStep(loadUS, 10);
          n.fillStyle = "#e2e7ef";
          n.fillText("M" + idx + " " + typTag + "  G " + (0 === gear ? "N" : gear) + "  RL " + __pistonPanelFmt(redlineU, 0) + "  FC " + (fuelCutU ? "1" : "0") + "  Th* " + __pistonPanelFmt(100 * dig.throttle_eff, 1) + "%  Cl " + __pistonPanelFmt(100 * clUS, 0) + "%", 20, v), v += w;
          n.fillText("RPM " + __pistonPanelFmt(rpmTxt, 0) + "  Tq " + __pistonPanelFmt(tqTxt, 0) + "Nm  HP " + __pistonPanelFmt(hpTxt, 0), 20, v), v += w;
          n.fillText("WcRPM " + __pistonPanelFmt(wcRpmUS, 0) + "  dRPM " + __pistonPanelFmt(dRpmUS, 0) + "  Load " + __pistonPanelFmt(loadTxt, 0) + "Nm  Boost " + __pistonPanelFmt(boostBarUS, 2) + "bar (" + __pistonPanelFmt(14.5037738 * boostBarUS, 1) + "psi)", 20, v), v += w;
          __pistonPanelDrawBar(n, x, C, S, T, Math.min(1, Math.max(0, aD)), "#50be78", "M" + idx + " Th"), C += 13;
          __pistonPanelDrawBar(n, x, C, S, T, Math.min(1, Math.max(0, rpmBar) / Math.max(1200, redlineU)), "#4a8bff", "M" + idx + " RPM"), C += 13;
          __pistonPanelDrawBar(n, x, C, S, T, Math.min(1, Math.abs(tqUS) / 2000), "#c278ff", "M" + idx + " Tq"), C += 13;
          __pistonPanelDrawBar(n, x, C, S, T, Math.min(1, Math.abs(hpUS) / 1800), "#6bc8ff", "M" + idx + " HP"), C += 13;
          __pistonPanelDrawBar(n, x, C, S, T, Math.min(1, Math.max(0, boostBarUS) / Math.max(.2, boostRefU)), "#ff73ad", "M" + idx + " Boost"), C += 13;
          __pistonPanelDrawBar(n, x, C, S, T, Math.min(1, Math.max(0, clUS)), "#6fd2a0", "M" + idx + " Cl"), C += 13;
          __pistonPanelDrawBar(n, x, C, S, T, Math.min(1, Math.abs(loadUS) / 25000), "#ffb36b", "M" + idx + " Load"), C += 13;
          C += 8;
          shown++;
        }
        if (motorStates.length > shown) {
          n.fillStyle = "#9ea9b7", n.fillText("+" + (motorStates.length - shown) + " more motors", 20, Math.min(r.height - 6, v));
        }
      }
    }

    function __pistonSend(e) {
      try {
        __pistonWs.ws && 1 === __pistonWs.ws.readyState && __pistonWs.ws.send(JSON.stringify(e))
      } catch (e) {}
    }
    const keyboardControls = new KeyboardControls();

    function __pistonSendRaceControls(state) {
      if (state.pause || state.activeModel === m || !__pistonWs.connected) return;
      const controls = keyboardControls.inputPayload(state, __pistonWs.lastState, __pistonSampleTireGrip(state));
      const connection = __pistonWs.ws;
      if (typeof connection?.sendRaceControls === "function") connection.sendRaceControls(controls);
      else __pistonSend(controls);
    }

    function __pistonSetControlKey(state, key, pressed) {
      if (!keyboardControls.setKey(key, pressed)) return;
      keyboardControls.sync(state, __pistonWs.lastState);
      __pistonSendRaceControls(state);
    }

    function __pistonReleaseControlKeys(state) {
      keyboardControls.release(state, __pistonWs.lastState);
      __pistonSendRaceControls(state);
    }

    function __pistonReloadRace(e, t) {
      __pistonReleaseControlKeys(e), e.setAttributes(t, !0, !0), __pistonWs.needsRaceInit = !0;
      const n = __pistonCarNameForInit(e);
      __pistonWs.connected && n && (__pistonWs.lastCar = n, __pistonWs.lastState = null, __pistonSend(__pistonInitPayload(e, n)), __pistonWs.needsRaceInit = !1)
    }

    function __pistonInitPayload(e, t) {
      __pistonWs.initSeq = (__pistonWs.initSeq | 0) + 1;
      const wantsCustom = !!(e && (e.activeModel === 7 || (e.customModelId && String(e.customModelId).trim())));
      const customModelId = wantsCustom ? ((e && e.customModelId ? String(e.customModelId).trim() : "") || (__activeSessionModelId ? String(__activeSessionModelId).trim() : "")) : "";
      const trackId = Number.isFinite(Number(e && e.activeTrack)) ? (e.activeTrack | 0) : 0;
      return {
        type: "init",
        car: t,
        custom_model_id: customModelId || void 0,
        track_id: trackId,
        track_key: u[trackId]?.customTrack ? u[trackId].id : undefined,
        track_name: u[trackId]?.name,
        init_seq: __pistonWs.initSeq,
        start_x: Number.isFinite(e.x) ? e.x : void 0,
        start_y: Number.isFinite(e.y) ? e.y : void 0,
        start_heading: Number.isFinite(e.dir) ? e.dir : void 0,
        career_setup: careerRun?.build.setup.map(scale => Math.round(scale * 100)),
        career_damage: careerRun?.build.damage,
      }
    }

    function __pistonCarNameForInit(e) {
      let t = h[e.activeModel] && h[e.activeModel].called ? h[e.activeModel].called : "";
      if ((!t || !String(t).trim()) && __customSessionLoaded && h[7] && h[7].called) t = h[7].called;
      // Do not override an explicit OEM selection (e.g. Bugatti) with the custom slot.
      // Only prefer the custom model when the user is already on custom or has customModelId selected.
      const wantsCustom = !!(e && (e.activeModel === 7 || (e.customModelId && String(e.customModelId).trim())));
      if (__customSessionLoaded && wantsCustom && (!t || "Bugatti Chiron" === t) && h[7] && h[7].called) {
        t = h[7].called;
      }
      if (t && String(t).trim()) return t;
      const last = __pistonWs && __pistonWs.lastCar ? String(__pistonWs.lastCar).trim() : "";
      return last || "Bugatti Chiron"
    }

    function __pistonEnsure(e) {
      if (__pistonWs.ws && (0 === __pistonWs.ws.readyState || 1 === __pistonWs.ws.readyState)) return;
      try {
        const t = new PhysicsConnection();
        __pistonWs.ws = t, __pistonWs.connected = !1, t.onopen = function () {
            __pistonWs.connected = !0, __pistonWs.pausedShutdown = !1, __pistonWs.lastState = null, __pistonResetBoostDebug(-1);
            const t = __pistonCarNameForInit(e);
            __pistonWs.lastCar = t;
            __pistonSend(__pistonInitPayload(e, t));
            __pistonWs.needsRaceInit = false;
          },
          t.onmessage = function (e) {
            try {
              const t = JSON.parse(e.data);
              if (t && "state" === t.type) {
                const nowMs = __pistonNowMs(),
                  wsGapMs = __pistonWs.lastStateClientMs ? nowMs - __pistonWs.lastStateClientMs : 0;
                if (wsGapMs > 90 && !__pistonFrameDebugIgnoreGap(wsGapMs, e) && nowMs - __pistonFrameDebug.lastWsGapLogMs > 1000) {
                  __pistonFrameDebug.lastWsGapLogMs = nowMs;
                  console.error("[PistonFrameGap] physics websocket message gap", {
                    gap_ms: Math.round(10 * wsGapMs) / 10,
                    car: __pistonWs.lastCar || t.car || "",
                    sim_t: Number.isFinite(t.t) ? Math.round(1000 * t.t) / 1000 : null,
                    speed_mph: Number.isFinite(t.speed_mps) ? Math.round(10 * t.speed_mps * 2.2369362920544) / 10 : null,
                    throttle: Number.isFinite(t.throttle_in) ? Math.round(100 * t.throttle_in) / 100 : null,
                    brake: Number.isFinite(t.brake_in) ? Math.round(100 * t.brake_in) / 100 : null,
                    steer: Number.isFinite(t.steer) ? Math.round(1000 * t.steer) / 1000 : null
                  })
                }
                if (careerRun && t.init_seq === __pistonWs.initSeq) observeCareerRun(t);
                __pistonWs.lastState = t, __pistonWs.lastStateClientMs = nowMs, __pistonCheckBoostStartNotification(t), __pistonCheckBreakNotifications(t), __pistonCheckFallbackNotification(t), __pistonCheckMotorRecoveryNotifications(t)
              }
            } catch (e) {}
          }, t.onclose = function () {
            __pistonWs.connected = !1
          }, t.onerror = function () {
            __pistonWs.connected = !1
          }
      } catch (e) {
        __pistonWs.connected = !1
      }
    }

    function __pistonShutdownSimulator(e) {
      __pistonReleaseControlKeys(e);
      __pistonWs.needsRaceInit = !0;
      __pistonWs.lastState = null;
      __pistonWs.lastStateClientMs = 0;
      __pistonResetBoostDebug(-1);
      __pistonWs.connected = !1;
      if (__pistonWs.ws) {
        try {
          if (0 === __pistonWs.ws.readyState || 1 === __pistonWs.ws.readyState) {
            __pistonWs.ws.close(1000, "paused");
          }
        } catch (e) {}
      }
      __pistonWs.ws = null;
      __pistonWs.pausedShutdown = !0;
    }

    function __pistonHardPauseShutdown(e) {
      // Hard-stop all simulator-side runtime processes while pause/menu is active.
      __pistonShutdownSimulator(e);
      __pistonAudioUpdate(!1, null, e);
      __pistonAudioShutdown(!0);
      __pistonWs.lastState = null;
      if (__pistonPanel.root) __pistonPanel.root.style.display = "none";
      if (__pistonStrip.root) __pistonStrip.root.style.display = "none";
    }

    function __pistonTick(e) {
      if (__pistonWs.pausedShutdown) {
        __pistonWs.needsRaceInit = !0;
      }
      __pistonEnsure(e);
      const t = __pistonCarNameForInit(e);
      __pistonWs.connected && (t !== __pistonWs.lastCar || __pistonWs.needsRaceInit) && (__pistonWs.lastCar = t, __pistonWs.lastState = null, __pistonSend(__pistonInitPayload(e, t)), __pistonWs.needsRaceInit = !1);
      const n = __pistonWs.lastState;
      if (!(__pistonWs.connected && n)) return !1;
      if (Number.isFinite(n.init_seq) && (n.init_seq | 0) !== (__pistonWs.initSeq | 0)) return !1;
      e.wheelAngle = Number.isFinite(n.steer_wheel_rad) ? n.steer_wheel_rad : 0;
      Number.isFinite(n.x) && (e.x = n.x), Number.isFinite(n.y) && (e.y = n.y), Number.isFinite(n.heading) && (e.dir = n.heading), Number.isFinite(n.speed_mps) && (e.v = n.speed_mps, e.__pistonSpeedMps = n.speed_mps), e.vlat = 0, Number.isFinite(n.yaw_rate) && (e.turnv = n.yaw_rate), Number.isFinite(n.rpm) && (e.__pistonRpm = n.rpm, e.__physicsConnected = !0);
      const motorStatesHud = Array.isArray(n.motor_states) ? n.motor_states : [];
      let rpmSumHud = 0,
        rpmCntHud = 0,
        maxSumHud = 0,
        maxCntHud = 0;
      for (let iHud = 0; iHud < motorStatesHud.length; iHud++) {
        const msHud = motorStatesHud[iHud] || {};
        const rpmHud = Number(msHud.rpm);
        if (Number.isFinite(rpmHud)) {
          rpmSumHud += Math.max(0, rpmHud);
          rpmCntHud += 1;
        }
        const maxHud = Number.isFinite(msHud.limiter_rpm) ? Number(msHud.limiter_rpm) : Number(msHud.redline_rpm);
        if (Number.isFinite(maxHud) && maxHud > 0) {
          maxSumHud += maxHud;
          maxCntHud += 1;
        }
      }
      rpmCntHud > 0 ? e.__pistonHudRpm = rpmSumHud / rpmCntHud : Number.isFinite(n.rpm) && (e.__pistonHudRpm = n.rpm);
      maxCntHud > 0 ? e.__pistonHudRedline = maxSumHud / maxCntHud : e.__pistonHudRedline = void 0;
      Number.isFinite(n.gear) && (e.gear = Math.round(n.gear)), Number.isFinite(n.slip_ratio) && (e.__pistonSlipRatio = n.slip_ratio), Number.isFinite(n.traction_util) && (e.__pistonTractionUtil = n.traction_util), Number.isFinite(n.lateral_force_n) && (e.__pistonLateralForceN = n.lateral_force_n), Number.isFinite(n.tire_temp_k) && (e.__pistonTireTempK = n.tire_temp_k), Number.isFinite(n.tire_wear) && (e.__pistonTireWear = n.tire_wear), "boolean" == typeof n.tc_enabled && (e.__pistonTcEnabled = n.tc_enabled);
      updateDragSplits(e, n);
      try {
        if (window.parent && window.parent !== window) {
          window.parent.postMessage({
            type: "piston_curve_state",
            state: n
          }, "*");
        }
      } catch (e) {}
      return Number.isFinite(n.x) && Number.isFinite(n.y)
    }

    function __pistonInactiveTick(e) {
      if (!__pistonWs.pausedShutdown || __pistonWs.ws || __pistonAudio.ctx) __pistonHardPauseShutdown(e);
    }

    function __pistonRaceTimerTick(state) {
      if (careerRun) {
        state.timermili = careerRun.timing.elapsed ?? 0;
        return;
      }
      const telemetry = __pistonWs.connected ? __pistonWs.lastState : null;
      advanceLapClock(state, telemetry, state.activeModel === m ? 1000 / 120 : 0);
    }

    const lastEffectsState = new WeakMap();

    function __pistonAuthoritativeVisuals(e, telemetry) {
      if (lightweightRaceGraphics) return;
      if (lastEffectsState.get(e) === telemetry) return;
      lastEffectsState.set(e, telemetry);
      const smokeEnabled = e.smokeGraphics && e.smokeDensity > 0 && e.maxSmokeVolume > 0;
      const marksEnabled = e.maxDriftLength > 0;
      if ((!smokeEnabled && !marksEnabled) || Math.abs(telemetry.speed_mps) < 12) return;

      const longitudinalSlip = Math.abs(telemetry.slip_ratio ?? 0);
      const lateralSlip = Math.max(Math.abs(telemetry.alpha_fl_rad ?? 0), Math.abs(telemetry.alpha_fr_rad ?? 0),
        Math.abs(telemetry.alpha_rl_rad ?? 0), Math.abs(telemetry.alpha_rr_rad ?? 0));
      if (longitudinalSlip <= .19 && lateralSlip <= .18) return;

      const heavySlip = longitudinalSlip > .30 || lateralSlip > .25;
      const offsets = _(e);
      if (marksEnabled && (heavySlip || longitudinalSlip > .24)) {
        for (const wheel of ["fr", "fl", "br", "bl"]) {
          const marks = e.driftMarks[wheel];
          marks.push({
            x: offsets[wheel].x + 500 + e.x,
            y: offsets[wheel].y + 300 + e.y,
            loop: e.loop
          });
          U(marks, e.maxDriftLength);
        }
      }
      if (!smokeEnabled) return;

      const surface = { grip: .8, str: "rgb(150,150,150)" };
      const wheels = heavySlip ? ["fr", "fl", "br", "bl"] : ["fr", "fl"];
      const density = Math.min(e.smokeDensity, heavySlip ? 2 : 1);
      for (const wheel of wheels) {
        const x = offsets[wheel].x + 500 + e.x;
        const y = offsets[wheel].y + 300 + e.y;
        for (let i = 0; i < density; i++) e.smokes.push(new Y(e, x, y, surface, false));
      }
      if (e.smokes.length > e.maxSmokeVolume) e.smokes.splice(0, e.smokes.length - e.maxSmokeVolume);
    }

    function __pistonTrackLimitTick(e) {
      if (!e || e.activeModel == m || !e.tiledTrack || !e.tiledTrack.loaded) return;
      if (__isCustomTrackIndex(e.activeTrack)) {
        __customTrackBoundaryTouched(e) && (e.touched = !0);
        return
      }
      if (__pistonOnStartFinish(e.x, e.y, e.activeTrack)) return;
      const grip = e.tiledTrack.sampleStockGrip(e);
      if (grip && grip.rl !== 1 && grip.rr !== 1 && grip.fr !== 1 && grip.fl !== 1) {
        e.touched = !0;
      }
    }

    function __pistonSampleTireGrip(e) {
      if (!e || e.activeModel == m || !e.tiledTrack || !e.tiledTrack.loaded) {
        return null
      }
      if (__pistonOnStartFinish(e.x, e.y, e.activeTrack)) {
        return {
          fl: 1,
          fr: 1,
          rl: 1,
          rr: 1
        }
      }
      if (__isCustomTrackIndex(e.activeTrack)) {
        const track = u[e.activeTrack];
        if (!track || !track.customMask || !track.customMask.dataUrl) return null;
        track.customMask.ready || track.customMask.loading || ensureMaskLoaded(track);
        if (!track.customMask.ready) return null;
        const offsets = _(e),
          fl = {
            x: e.x + offsets.fl.x,
            y: e.y + offsets.fl.y
          },
          fr = {
            x: e.x + offsets.fr.x,
            y: e.y + offsets.fr.y
          },
          rl = {
            x: e.x + offsets.bl.x,
            y: e.y + offsets.bl.y
          },
          rr = {
            x: e.x + offsets.br.x,
            y: e.y + offsets.br.y
          },
          gripAt = p => isMaskDrivable(track, p.x, p.y) ? 1 : .8;
        return {
          fl: gripAt(fl),
          fr: gripAt(fr),
          rl: gripAt(rl),
          rr: gripAt(rr)
        }
      }
      return e.tiledTrack.sampleStockGrip(e);
    }

    function __pistonOnStartFinish(e, t, n, r = null, i = null) {
      if (__isCustomTrackIndex(n)) return Number.isFinite(r) && Number.isFinite(i) && crossedFinishLine(u[n], { x: r, y: i }, { x: e, y: t });
      return isWithinStockFinish(n, e, t);
    }

    function Z(e, t) {
      e.__pistonStopRaceLoop?.();
      const clock = new FixedStepClock(120);
      let frameId;
      let nextDraw = 0;
      let needsDraw = false;
      const resetClock = () => {
        clock.reset(performance.now());
        nextDraw = 0;
      };
      document.addEventListener("visibilitychange", resetClock);
      e.__pistonStopRaceLoop = () => {
        cancelAnimationFrame(frameId);
        document.removeEventListener("visibilitychange", resetClock);
      };

      function update() {
        const __frameStartMs = __pistonFrameDebugStart(e);
        if (e.pause) {
          __pistonInactiveTick(e);
          if ("3" == e.timeshow ? (requestDraw(), e.bigTimeShowing--, e.bigTimeShowing <= 0 && (
              e.bigTimeShowing = 120, e.timeshow = "2")) : "2" == e.timeshow ? (requestDraw(), e
              .bigTimeShowing--, e.bigTimeShowing <= 0 && (e.bigTimeShowing = 120, e
                .timeshow = "1")) : "1" == e.timeshow ? (requestDraw(), e.bigTimeShowing--, e
              .bigTimeShowing <= 0 && (e.timeshow = "", e.pause = !1)) : "0" == e
            .timeshow && (e.timeshow = "", e.pause = !1), "dragred" == e.timeshow && e
            .bigTimeShowing <= 120 && (requestDraw(), e.bigTimeShowing--, e.bigTimeShowing <=
              0 && (e.bigTimeShowing = 300 + Math.round(120 * Math.random() * 1.5), e
                .timeshow = "dragyellow")), "dragyellow" == e.timeshow) {
            if (e.acceleratorPressed) return e.pause = !1, e.timeshow = "dragfalse",
              void(e.bigTimeShowing = 240);
            requestDraw(), e.bigTimeShowing--, e.bigTimeShowing <= 0 && (e.bigTimeShowing = 120,
              e.timeshow = "draggreen", e.pause = !1, handleFinishCrossing(e, t))
          }
        } else e.activeModel == m ? (function (e) {
            e.rightPressed ? e.droneSpeedX < 5 ? e.droneSpeedX += 1 : e.droneSpeedX <
              7 ? e.droneSpeedX += .5 : e.droneSpeedX < 8 && (e.droneSpeedX += .1) : e
              .leftPressed && (e.droneSpeedX > -5 ? e.droneSpeedX -= 1 : e
                .droneSpeedX > -7 ? e.droneSpeedX -= .5 : e.droneSpeedX > -8 && (e
                  .droneSpeedX -= .1))
          }(e), function (e) {
            e.brakePressed ? e.droneSpeedY < 5 ? e.droneSpeedY += 1 : e.droneSpeedX <
              7 ? e.droneSpeedY += .5 : e.droneSpeedY < 8 && (e.droneSpeedY += .1) : e
              .acceleratorPressed && (e.droneSpeedY > -5 ? e.droneSpeedY -= 2 : e
                .droneSpeedY > -7 ? e.droneSpeedY -= 1 : e.droneSpeedY > -8 && (e
                  .droneSpeedY -= .1))
          }(e), function (e) {
            e.droneSpeedY *= .95, e.droneSpeedX *= .95, e.x += e.droneSpeedX, e.y += e
              .droneSpeedY
          }(e)) : (e.__prevX = e.x, e.__prevY = e.y, function (e) {
            if (!__pistonTick(e)) return;
            __pistonAuthoritativeVisuals(e, __pistonWs.lastState)
          }(e), __pistonTrackLimitTick(e), __isCustomTrackIndex(e.activeTrack) ? __customTrackUpdateCheckpoints(e, finiteNumber(e.__prevX, e.x), finiteNumber(e.__prevY, e.y), e.x, e.y) : e.checkpoint2 |= isWithinStockCheckpoint(e.activeTrack, e.x, e.y), function (e, t) {
            const n = __pistonOnStartFinish(e.x, e.y, e.activeTrack, e.__prevX, e.__prevY);
            if (n && !e.__pistonOnFinishPrev) {
              __pistonRaceTimerTick(e);
              handleFinishCrossing(e, t);
            }
            e.__pistonOnFinishPrev = n
          }(e, t), e.loop % 600 == 0 && function () {
            const t0 = __pistonNowMs();
            e.save();
            __pistonFrameDebugWork("autosave", t0, e)
          }(), function () {
            const t0 = __pistonNowMs();
            e.loopGhostSave();
            __pistonFrameDebugWork("ghost sample", t0, e)
          }()),
          __pistonRaceTimerTick(e), requestDraw(), e.loop++, e.bigTimeShowing == e.loop && ("dragfalse" == e
            .timeshow ? e.setAttributes(t, !0) : e.timeshow = "");
        __pistonFrameDebugWork("total frame", __frameStartMs, e);
      }

      function requestDraw() {
        needsDraw = true;
      }

      function frame(now) {
        if (!document.hidden) {
          const steps = clock.take(now, 12);
          for (let i = 0; i < steps; i++) update();
          if (steps) __pistonSendRaceControls(e);
          if (needsDraw && now + 0.5 >= nextDraw) {
            const period = 1000 / Math.max(1, e.fps);
            nextDraw = nextDraw ? Math.max(now, nextDraw + period) : now + period;
            needsDraw = false;
            H(e);
          }
        }
        frameId = requestAnimationFrame(frame);
      }

      frameId = requestAnimationFrame(frame);
    }
    class te {
      constructor(e) {
        this.loaded = !1, this.tiles = [], this.trackIndex = e.activeTrack, this.width = k(u[e.activeTrack].width), this
          .height = w(u[e.activeTrack].height), this.isCustom = __isCustomTrackIndex(e.activeTrack), this.loadTiles(e)
      }
      async loadTiles(e) {
        if (this.isCustom) {
          await ensureMaskLoaded(u[e.activeTrack]);
          this.loaded = !0;
          return
        }
        var t = k(1e3),
          n = w(600);
        this.tileCols = Math.ceil(this.width / t), this.tileRows = Math.ceil(this.height /
          n);
        for (var r, i = await (r = u[e.activeTrack].file, new Promise(((e, t) => {
            let n = new Image;
            n.onload = () => e(n), n.onerror = t, n.src = r
          }))), o = 0; o < this.tileRows; o++)
          for (var a = 0; a < this.tileCols; a++) {
            var s = document.createElement("canvas");
            s.width = t + 2, s.height = n + 2, s.getContext("2d").drawImage(i, -(a * t |
              0) - 1, -(o * n | 0) - 1, this.width, this.height), this.tiles.push(s)
          }
        this.surfacePixels = new StockSurfacePixels(this.tiles, this.tileCols, this.tileRows, t, n);
        this.loaded = !0
      }
      draw(e, t) {
        if (!this.loaded) return !1;
        if (this.isCustom) {
          const n = u[this.trackIndex],
            r = n && n.customGeometry ? n.customGeometry : null,
            m0 = n && n.customMask ? n.customMask : null,
            i = r && Array.isArray(r.boundarySegments) ? r.boundarySegments : [],
            o = r && r.startFinishSegment ? r.startFinishSegment : null,
            a = r && Array.isArray(r.checkpointSegments) ? r.checkpointSegments : [];
          m0 && m0.dataUrl && !m0.ready && !m0.loading && ensureMaskLoaded(n);
          const s = (l, c) => ({
            x: k(l - e.x) + k(500),
            y: w(c - e.y) + w(300)
          });
          if (m0 && m0.ready && m0.image) {
            const e = s(0, 0),
              r = s(n.width, n.height);
            t.save(), t.globalAlpha = .9, t.imageSmoothingEnabled = !1, t.drawImage(m0.image, e.x, e.y, r.x - e.x, r.y - e.y), t.restore()
          }
          t.lineWidth = 3;
          t.strokeStyle = "#f7e391";
          for (let e = 0; e < i.length; e++) {
            const n = s(i[e].p1.x, i[e].p1.y),
              r = s(i[e].p2.x, i[e].p2.y);
            t.beginPath(), t.moveTo(n.x, n.y), t.lineTo(r.x, r.y), t.stroke()
          }
          if (o) {
            const e = s(o.p1.x, o.p1.y),
              n = s(o.p2.x, o.p2.y);
            t.setLineDash([10, 7]), t.strokeStyle = "#ff4d4d", t.lineWidth = 4, t.beginPath(), t.moveTo(e.x, e.y), t.lineTo(n.x, n.y), t.stroke(), t.setLineDash([])
          }
          t.strokeStyle = "#4db3ff", t.lineWidth = 3;
          for (let e = 0; e < a.length; e++) {
            const n = s(a[e].p1.x, a[e].p1.y),
              r = s(a[e].p2.x, a[e].p2.y);
            t.setLineDash([8, 6]), t.beginPath(), t.moveTo(n.x, n.y), t.lineTo(r.x, r.y), t.stroke(), t.setLineDash([])
          }
          return !0
        }
        for (var n = k(1e3), r = w(600), i = k(e.x), o = w(e.y), a = Math.max(Math.floor((
              o - r / 2) / r), 0), s = Math.min(Math.ceil((r / 2 + o) / r), this.tileRows),
            l = Math.max(Math.floor((i - n / 2) / n), 0), c = Math.min(Math.ceil((n / 2 +
              i) / n), this.tileCols), d0 = a; d0 < s; d0++)
          for (var f = l; f < c; f++) t.drawImage(this.tiles[d0 * this.tileCols + f], f * n -
            i - 1 + n / 2, d0 * r - o - 1 + r / 2)
      }
      sampleStockGrip(e) {
        return this.surfacePixels?.sample(k(e.x), w(e.y)) ?? null;
      }
      drawMinimap(e, t) {
        if (!this.loaded) return !1;
        for (var n = k(1e3), r = w(600), i = k(e.x), o = w(e.y), a = Math.max(Math.floor((
              o - r / 2) / r), 0), s = Math.min(Math.ceil((r / 2 + o) / r), this.tileRows),
            l = Math.max(Math.floor((i - n / 2) / n), 0), c = Math.min(Math.ceil((n / 2 +
              i) / n), this.tileCols), d0 = a; d0 < s; d0++)
          for (var f = l; f < c; f++) ctx2.drawImage(this.tiles[d0 * this.tileCols + f], f *
            n - i - 1 + 75, d0 * r - o - 1 + 45, n * t, r * t)
      }
    }
    const ne = ["leaderboard", "customs", "overall", "controls", "settings", "about", "logout"];
    var re = "leaderboard";
    var __customModelCatalog = [];

    async function __loadCustomModelCatalog() {
      try {
        const e = await r("specs", {}, !1, "GET", 1200),
          t = e && Array.isArray(e.models) ? e.models : [];
        __customModelCatalog = t.filter((e => e && e.model_id && e.model_name))
      } catch (e) {
        __customModelCatalog = []
      }
    }

    function __modelSelectOptions() {
      const e = [];
      const oemModelIndices = [1, 2];
      for (let t = 0; t < oemModelIndices.length; t++) {
        const idx = oemModelIndices[t];
        if (!h[idx]) continue;
        e.push({
          value: "oem:" + idx,
          label: h[idx].called,
          img: h[idx].img
        });
      }
      for (let t = 0; t < __customModelCatalog.length; t++) {
        const n = __customModelCatalog[t];
        e.push({
          value: "custom:" + n.model_id,
          label: n.model_name,
          img: __activeSessionPhotoRefToImg(n.model_photo_ref)
        })
      }
      return e.push({
        value: "drone",
        label: "Drone Mode",
        img: ""
      }), e
    }

    async function __applyCustomModelSelection(e, n, i) {
      try {
        const o = await r("specs/" + encodeURIComponent(i), {}, !1, "GET", 1200);
        if (!o || !o.spec) return !1;
        try {
          await r("active-model", {
            model_id: i,
            model_name: o.model_name || ""
          }, !1, "POST", 1200)
        } catch (e) {}
        __applyActiveSessionSpecToRuntime(o), e.customModelId = i, e.activeModel = 7, e.setAttributes(
          n, !0, !0), t()("#model-img").attr("src", h[e.activeModel].img), ie(e);
        return !0
      } catch (e) {
        return !1
      }
    }

    function __refreshModelSelectUi(e) {
      const n = t()("#model-select"),
        r0 = __modelSelectOptions();
      n.empty(), r0.forEach((e => ae(e.label, e.value, "model-select")));
      if (e.customModelId) {
        const t0 = "custom:" + e.customModelId;
        n.find("option[value='" + t0.replace(/'/g, "\\'") + "']").length ? n.val(t0) : n.val(
          "oem:" + e.activeModel)
      } else e.activeModel == m ? n.val("drone") : n.val("oem:" + e.activeModel)
    }

    function ie(e) {
      const n = f[h[e.activeModel].engine],
        r = g[h[e.activeModel].motor];
      const isCustom = e.activeModel === 7 && (!!e.customModelId || __customSessionLoaded || !!__activeSessionModelId);
      const hpLegacy = Math.round(3 * n.redline / 4 / 5252 * n.torque * h[e.activeModel].engineUsedCheck + 5 * r.redline / 9 / 5252 * r.torque * h[e.activeModel].numOfMotors);
      const kgLegacy = Math.round(z(e));
      const hpShow = isCustom && Number.isFinite(__num(h[e.activeModel].customDisplayHp, NaN)) && __num(h[e.activeModel].customDisplayHp, 0) > 0 ? Math.round(__num(h[e.activeModel].customDisplayHp, hpLegacy)) : hpLegacy;
      const kgShow = isCustom && Number.isFinite(__num(h[e.activeModel].customDisplayMassKg, NaN)) && __num(h[e.activeModel].customDisplayMassKg, 0) > 0 ? (Math.round(10 * __num(h[e.activeModel].customDisplayMassKg, kgLegacy)) / 10) : kgLegacy;
      const kgTxt = "number" == typeof kgShow && Number.isFinite(kgShow) ? (Number.isInteger(kgShow) ? String(kgShow) : kgShow.toFixed(1)) : String(kgShow);
      t()("#model-info").html("\n        Power: " + hpShow + "hp<br>\n        Mass: " + kgTxt + "kg<br>\n    ")
    }

    function oe(e) {
      t()("#track-info").html("Difficulty: " + u[e.activeTrack].difficulty)
    }

    function ae(e, n, r) {
      var i = document.createElement("option");
      i.textContent = e, i.value = n, t()("#" + r).append(i)
    }
    async function se(e, n, i, o = {}) {
      const prefetch = !!(o && o.__prefetch);
      e = String(e);
      ne.includes(e) || (e = "leaderboard");
      prefetch || (re = e, le());
      if ("leaderboard" == e) {
        try {
          if (n.activeModel != m) {
            const modelKey = leaderboardModelKeyForState(n, !1),
              e = localLeaderboardGetModelTrack(n.activeTrack, modelKey),
              o0 = Array.isArray(e) ? e : [],
              a0 = i && i.username ? i.username : "";
            for (var c = 1; c <= 10; c++)
              if (c <= o0.length) {
                const e0 = o0[c - 1] || {};
                let r = e0.name;
                Number.isFinite(Number(r)) && (r = String(r)), r = (r || e0.user_id || "Unknown") + "";
                const o = Number(e0.time) || 0,
                  a = e0.user_id || "";
                var f;
                r.length > 80 && (r = r.substring(0, 80) + "..."), t()("#lbu" + c).attr(
                    "username", r), t()("#lbu" + c).off("mouseup"), t()("#lbu" + c).on(
                    "mouseup", (function () {
                      se("overall", n, i, {
                        user_id: a,
                        name: r
                      })
                    })), t()("#lbu" + c).css("cursor", "pointer"), t()("#lbt" + c).html(formatLapTime(o,
                    !1)), t()("#lbu" + c).html(r), f = "The_Creator" == r ||
                  "The_Creator2" == r ? "purple" : r == a0 ? "green" : "black", t()(
                    "#lbt" + c).css("color", f), t()("#lbu" + c).css("color", f)
              } else t()("#lbu" + c).attr("username", ""), t()("#lbu" + c).css("cursor",
                "auto"), t()("#lbt" + c).html(""), t()("#lbu" + c).html("")
          }
        } catch (e) {
          console.error("leaderboard render failed", e);
        }
        t()("#loader").hide()
      } else if ("customs" == e) {
        try {
          const customSelected = !!(n && (n.activeModel === 7 || (n.customModelId && String(n.customModelId).trim())));
          const runtimeClassInfo = __customLbWeightClassForState(n);
          let cInfo = runtimeClassInfo;
          if (customSelected) {
            const lb = loadLocalLeaderboard();
            const customModelId = __customLbModelIdFromState(n);
            const inferredId = customModelId ? __customLbInferClassIdForModel(lb, customModelId) : "";
            if (inferredId && inferredId !== runtimeClassInfo.id) {
              const hasForModel = (rows, modelId) => {
                if (!Array.isArray(rows) || !modelId) return !1;
                for (let i = 0; i < rows.length; i++) {
                  if (String(rows[i] && rows[i].model_id || "") === String(modelId)) return !0;
                }
                return !1;
              };
              const runtimeRows = localLeaderboardGetModelTrack(n.activeTrack, __customLbWeightClassModelKey(runtimeClassInfo.id));
              const inferredRows = localLeaderboardGetModelTrack(n.activeTrack, __customLbWeightClassModelKey(inferredId));
              const runtimeHasModel = hasForModel(runtimeRows, customModelId);
              const inferredHasModel = hasForModel(inferredRows, customModelId);
              if (!runtimeHasModel && inferredHasModel) {
                const cls = __customLbWeightClassById(inferredId);
                cInfo = {
                  id: inferredId,
                  label: cls ? cls.label : inferredId,
                  massKg: Number(runtimeClassInfo && runtimeClassInfo.massKg) || 0
                };
              }
            } else if (inferredId) {
              const cls = __customLbWeightClassById(inferredId);
              cInfo = {
                id: inferredId,
                label: cls ? cls.label : inferredId,
                massKg: Number(runtimeClassInfo && runtimeClassInfo.massKg) || 0
              };
            }
          }
          const classKey = customSelected ? __customLbWeightClassModelKey(cInfo.id) : "custom:all",
            classLabel = customSelected ? __customLbWeightClassRangeText(cInfo) : "All Classes",
            classNode = document.getElementById("custom-class-label");
          classNode && (classNode.textContent = "Weight Class: " + classLabel);
          let e = localLeaderboardGetModelTrack(n.activeTrack, classKey);
          const o0 = Array.isArray(e) ? e : [],
            a0 = i && i.username ? i.username : "";
          for (var c = 1; c <= 10; c++)
            if (c <= o0.length) {
              const e0 = o0[c - 1] || {};
              let r = e0.name;
              Number.isFinite(Number(r)) && (r = String(r)), r = (r || e0.user_id || "Unknown") + "";
              const modelLabel = (e0.model_label || leaderboardModelLabel(e0.model_id || "") || "").trim();
              const rowName = modelLabel ? r + " [" + modelLabel + "]" : r;
              const o = Number(e0.time) || 0,
                s0 = e0.user_id || "";
              var f0;
              rowName.length > 80 && (r = rowName.substring(0, 80) + "..."), rowName.length <= 80 && (r = rowName), t()("#clbu" + c).attr("username", r), t()("#clbu" + c).off("mouseup"), t()("#clbu" + c).on("mouseup", (function () {
                  se("overall", n, i, {
                    user_id: s0,
                    name: e0.name || r
                  })
                })), t()("#clbu" + c).css("cursor", "pointer"), t()("#clbt" + c).html(formatLapTime(o, !1)), t()("#clbu" + c).html(r), f0 = "The_Creator" == (e0.name || r) || "The_Creator2" == (e0.name || r) ? "purple" : (e0.name || "") == a0 ? "green" : "black", t()("#clbt" + c).css("color", f0), t()("#clbu" + c).css("color", f0)
            } else t()("#clbu" + c).attr("username", ""), t()("#clbu" + c).css("cursor", "auto"), t()("#clbt" + c).html(""), t()("#clbu" + c).html("")
        } catch (e) {
          console.error("custom leaderboard render failed", e);
        }
        t()("#loader").hide()
      } else if ("logout" == e) {
        if (prefetch) return;
        localStorage.setItem("token", null), window.close()
      }
      else if ("overall" == e) {
        {
          const name = o.name || i.username || "Local Player";
          const nameLabel = document.getElementById("user-info-name");
          const displayName = name.length < 50 ? name : name.substring(0, 50) + "...";
          if (nameLabel.textContent === displayName) return void t()("#loader").hide();
          nameLabel.textContent = displayName;
          const uid = o.user_id ? o.user_id : getLocalUser(i).user_id;
          const n = localLeaderboardGetUser(uid);
          var d = "<b>Overall Ranking: #" + n.overall_rank + "</b><br><br>";
          d += "<b>Model Ranks</b><br>";
          var p = [];
          Object.keys(n.model_ranks).forEach((function (e) {
              p.push([e, n.model_ranks[e]])
            })), 0 == p.length ? d += "No times set<br>" : (p.sort((function (e, t) {
              return e[1] - t[1]
            })), p.forEach((function (e) {
              d += leaderboardModelLabel(e[0]) + ": #" + e[1] + "<br>"
            }))), d += "<br><b>Track Ranks</b><br>", p = [], Object.keys(n.track_ranks)
            .forEach((function (e) {
              p.push([e, n.track_ranks[e]])
            })), 0 == p.length ? d += "No times set<br>" : (p.sort((function (e, t) {
              return e[1] - t[1]
            })), p.forEach((function (e) {
              d += u[e[0]].name + ": #" + e[1] + "<br>"
            }))), t()("#user-rank").html(d)
        }
        t()("#loader").hide()
      } else "settings" == e ? (prefetch ? t()("#loader").hide() : (t()("#fps").val(n.fps), t()("#fps").on("change", (
          function () {
            n.fps = parseInt(t()("#fps").val()), n.save()
          })), t()("#shown-best").val(n.showBestFor), t()("#shown-best").on("change", (
            function () {
              n.shownBestFor = parseInt(t()("#shown-best").val()), n.save()
            })), t()("#cdown").val(n.countdownLength), t()("#cdown").on("change", (
            function () {
              n.countdownLength = t()("#cdown").val(), n.save()
            })), t()("#minimap").attr("checked", n.showMiniMap), t()("#minimap").on(
            "change", (function () {
              n.showMiniMap = this.checked, t()("#ctx2").css("display", this.checked ?
                "block" : "none"), this.checked && H(n), n.save()
            })), t()("#max-drift-length").val(n.maxDriftLength), t()("#max-drift-length")
          .on("change", (function () {
            n.maxDriftLength = parseInt(t()("#max-drift-length").val()), n.save()
          })), t()("#smoke-density").val(n.smokeDensity), t()("#smoke-density").on("change",
            (function () {
              n.smokeDensity = parseInt(t()("#smoke-density").val()), n.save()
            })), t()("#max-smoke-volume").val(n.maxSmokeVolume), t()("#max-smoke-volume")
          .on("change", (function () {
            n.maxSmokeVolume = parseInt(t()("#max-smoke-volume").val()), n.save()
          })), t()("#fancy-smoke").attr("checked", n.smokeGraphics), t()("#fancy-smoke").on(
            "change", (function () {
              n.smokeGraphics = this.checked, n.save()
            })), t()("#music").prop("checked", !1 !== n.musicEnabled), t()("#music").on(
            "change", (function () {
              n.musicEnabled = this.checked, __bgm.enabled = this.checked, this.checked ? __bgmPrime() : __bgmStopPlayback(), n.save()
            })), t()("#username").html(i.username), n.online && (t()("#change-username").on(
              "click", (async function () {
                for (;;) {
                  var e = prompt("New Username:");
                  if (null === e) break;
                  var n = await a(i.token, e);
                  if (!0 === n) {
                    i.username = e, t()("#username").html(i.username), localStorage
                      .setItem("username", i.username);
                    break
                  }
                  alert(n)
                }
              })), t()("#change-password").on("click", (async function () {
              for (;;) {
                var e = prompt("New Password:");
                if (null === e) break;
                if (null === prompt("Confirm Password:")) break;
                var t = await l(i.token, e);
                if (!0 === t) break;
                alert(t)
              }
            })), i.email ? t()("#email").html(i.email) : t()("#email").html("No email"), t()
            ("#change-email").on("click", (async function () {
              for (;;) {
                var e = prompt("New Email:");
                if (null === e) break;
                var n = await s(i.token, e);
                if (!0 === n) {
                  i.email = e, t()("#email").html(i.email), localStorage.setItem(
                    "email", i.email);
                  break
                }
                alert(n)
              }
            }))), t()("#loader").hide())) : "controls" != e && "about" != e || t()("#loader")
        .hide();
      prefetch || (t()("#m" + e).show(), t()("#b" + e).addClass("active"))
    }

    async function __reloadAllMenuPages(activeTab, state, user) {
      const tab = String(activeTab || "leaderboard");
      const pages = ne.filter((p => p !== "logout" && p !== tab));
      for (let i = 0; i < pages.length; i++) {
        await se(pages[i], state, user, {
          __prefetch: !0
        });
      }
      await se(tab, state, user);
    }

    function le() {
      ne.forEach((e => {
        t()("#m" + e).hide()
      })), ne.forEach((e => {
        t()("#b" + e).removeClass("active")
      })), t()("#loader").show()
    }

    function __pistonOpenSiblingPage(fileName) {
      try {
        const e = new URL(window.location.href),
          t = e.pathname.endsWith("/") ? e.pathname : e.pathname.substring(0, e.pathname.lastIndexOf("/") + 1);
        e.search = "v=" + Date.now().toString(), e.hash = "", e.pathname = t + fileName,
          window.open(e.toString(), "_blank", "noopener")
      } catch (e) {
        window.open("./" + fileName + "?v=" + Date.now().toString(), "_blank", "noopener")
      }
    }

    function __pistonShowMainMenu() {
      __pistonRestoreStandalonePanel(), t()("#career-page").hide(), t()("#standalone-page")
        .hide(), t()("#pause-menu").hide(), t()("#pause-button").hide(), t()("#main-menu")
        .show()
    }

    async function __pistonOpenMenuTab(tab, state, user) {
      __pistonRestoreStandalonePanel(), t()("#main-menu").hide(), t()("#career-page").hide(),
        t()("#standalone-page").hide(), t()("#pause-menu").show(), t()("#pause-button").hide(),
        state.pause = !0, await __reloadAllMenuPages(tab, state, user)
    }

    function __pistonRestoreStandalonePanel() {
      const e = document.getElementById("standalone-content"),
        n = document.querySelector("#pause-menu .menu-content");
      if (!e || !n) return;
      for (; e.firstChild;) n.appendChild(e.firstChild)
    }

    function observeCareerRun(telemetry) {
      const run = careerRun;
      if (!Number.isInteger(telemetry.career_damage)) {
        document.getElementById("career-lap-status").textContent = "Reload the game to load career physics.";
        return;
      }
      const result = updateCareerDrag(run, telemetry);
      const damage = telemetry.career_damage;
      const newDamage = (damage & ~run.build.damage) !== 0;
      if (!result && !newDamage) return;
      const progress = readCareerProgress(run.progress);
      applyRaceDamage(progress, run.build, damage);
      run.build.damage |= damage;
      run.progress = progress;
      if (result) {
        if (result.invalid) run.message = "Run invalidated · Stay in the lane and drive forward";
        else {
          const earned = recordDragResult(progress, run.event, result.timeMs);
          const outcome = result.timeMs < run.event.targetMs ? "Target beaten" : "Target missed";
          run.message = `${formatDragSplit(result.timeMs)} · ${outcome}${earned ? ` · +${earned.toLocaleString()} cr` : ""}`;
        }
      }
      const saved = saveCareerProgress(progress);
      document.getElementById("career-lap-status").textContent = [
        run.message, run.build.damage ? "Fitted parts damaged" : "",
        saved ? "" : "Progress could not be saved",
      ].filter(Boolean).join(" · ");
    }

    function startCareerAttempt(state, user) {
      __pistonHardPauseShutdown(state);
      const { event } = careerRun;
      careerRun.timing = {};
      careerRun.message = "";
      state.activeTrack = dragStripTrackIndex;
      state.activeModel = 2;
      state.customModelId = null;
      state.autoshift = true;
      state.__pistonOnFinishPrev = false;
      state.previousLap = null;
      state.setAttributes(user, true, true);
      state.x = careerStage.x;
      state.y = careerStage.y;
      state.dir = careerStage.heading;
      state.bestLap = ue;
      state.pause = true;
      state.timeshow = "3";
      state.bigTimeShowing = 120;
      document.getElementById("career-target").textContent =
        `${event.name} · Beat ${formatDragSplit(event.targetMs)}`;
      document.getElementById("career-lap-status").textContent = careerRun.build.damage ? "Fitted parts damaged" : "";
      document.getElementById("career-pause").hidden = true;
      document.getElementById("career-race-info").hidden = false;
      t()("#career-page").hide();
      t()("#pause-button").show();
      window.__pistonFitQuickRaceFrame?.();
    }

    function showCareerBoard(state, user, progress) {
      __pistonRestoreStandalonePanel();
      t()("#main-menu, #standalone-page, #pause-menu, #pause-button").hide();
      t()("#career-page").show();
      renderCareerBoard(progress, {
        race(event) {
          const current = readCareerProgress(progress);
          const build = buildForRace(current);
          if (!build || (build.damage & careerPartSlots.chassis.mask) || !eventUnlocked(current, event)) {
            showCareerBoard(state, user, current);
            return;
          }
          const quickRace = { ...state };
          // setAttributes updates an existing image in place. Keep the Quick Race image intact.
          state.carImg = null;
          careerRun = { event, build, progress: current, quickRace };
          startCareerAttempt(state, user);
        },
      });
      window.__pistonFitQuickRaceFrame?.();
    }

    async function __pistonOpenStandaloneTab(tab, title, state, user) {
      __pistonRestoreStandalonePanel(), await se(tab, state, user);
      const e = document.getElementById("m" + tab),
        n = document.getElementById("standalone-content"),
        r = document.getElementById("standalone-title");
      if (!e || !n) return;
      r && (r.textContent = title), n.appendChild(e), t()(e).show(), t()("#main-menu").hide(),
        t()("#career-page").hide(), t()("#pause-menu").hide(), t()("#pause-button").hide(), t()(
          "#standalone-page").show()
    }

    function __pistonBindMainMenu(state, user) {
      t()("#main-career").off("click").on("click", (function () {
        showCareerBoard(state, user, readCareerProgress());
      })), t()("#career-back").off("click").on("click", (function () {
        __pistonShowMainMenu()
      })), t()("#career-restart").off("click").on("click", () => {
        if (careerRun) startCareerAttempt(state, user);
      }), t()("#career-exit").off("click").on("click", () => {
        if (!careerRun) return;
        const { quickRace, progress } = careerRun;
        __pistonHardPauseShutdown(state);
        Object.assign(state, quickRace);
        careerRun = null;
        document.getElementById("career-race-info").hidden = true;
        document.getElementById("career-pause").hidden = true;
        showCareerBoard(state, user, progress);
      }), t()("#standalone-back").off("click").on("click", (function () {
        __pistonShowMainMenu()
      })), t()("#main-quick-race").off("click").on("click", (function () {
        __pistonOpenMenuTab(["leaderboard", "customs", "overall"].includes(re) ? re :
          "leaderboard", state, user)
      })), t()("#main-car-sandbox").off("click").on("click", (function () {
        window.location.href = "../car_builder/"
      })), t()("#main-track-editor").off("click").on("click", (function () {
        window.open("../track_editor/", "_blank", "noopener") 
      })), t()("#main-replays").off("click").on("click", (function () {
        window.location.href = "../replays/"
      })), t()("#main-controls").off("click").on("click", (function () {
        __pistonOpenStandaloneTab("controls", "Controls", state, user)
      })), t()("#main-settings").off("click").on("click", (function () {
        __pistonOpenStandaloneTab("settings", "Settings", state, user)
      })), t()("#main-about").off("click").on("click", (function () {
        __pistonOpenStandaloneTab("about", "About", state, user)
      })), t()("#main-quit").off("click").on("click", (function () {
        window.close();
        setTimeout((function () {
          window.closed || alert("Use the browser window close button to quit.")
        }), 100)
      })), t()("#main-menu-button").off("click").on("click", (function () {
        state.pause = !0, state.save(), __pistonShowMainMenu()
      }))
    }
    const ce = ["pause", "carImg", "tiledTrack", "acceleratorPressed", "brakePressed",
        "leftPressed", "rightPressed", "ebrakePressed", "bestLap", "driftMarks", "smokes",
        "timeshow", "bigTimeShowing", "offline", "savedX", "savedY", "droneSpeedX",
        "droneSpeedY", "viewingFrameHeight", "viewingFrameWidth", "currentGhostData"
      ],
      ue = {
        ghost: new T([], 0),
        time: 9999999,
        invalid: !0
      };
    var fe = {
      ghost: new T([], 0),
      time: 9999999,
      invalid: !0
    };
    fe.ghost = fe.ghost.toObj();
    class de {
      constructor(e) {
        var t = getProfileStorageItem("savedState1");
        try {
          Object.assign(this, JSON.parse(t))
        } catch (e) {}
        // Reset launch selection every run.
        this.activeModel = 1;
        this.customModelId = null;
        this.showBestFor = 1;
        null == this.musicEnabled && (this.musicEnabled = !0);
        this.setAttributes(e)
      }
      setAttributes(e, t = !1, n = !1) {
        if ((null == this.activeModel || isNaN(this.activeModel) || this.activeModel < 0 ||
            this.activeModel >= 8 && (8 != this.activeModel || !n)) && (this.activeModel =
            1), (null == this.activeTrack || isNaN(this.activeTrack) || this.activeTrack <
            0 || this.activeTrack >= u.length) && (this.activeTrack = 4), (t || null == this.x ||
            isNaN(this.x)) && (this.x = u[this.activeTrack].startX + (__isCustomTrackIndex(this.activeTrack) ? 0 : 1e3)), (t || null ==
            this.y || isNaN(this.y)) && (this.y = u[this.activeTrack].startY + (__isCustomTrackIndex(this.activeTrack) ? 0 : 600)), (t ||
            null == this.dir || isNaN(this.dir)) && (this.dir = u[this.activeTrack]
            .startDir * Math.PI / 180), (t || null == this.v || isNaN(this.v)) && (this.v =
            0), (t || null == this.vlat || isNaN(this.vlat)) && (this.vlat = 0), (t ||
            null == this.turnv || isNaN(this.turnv)) && (this.turnv = 0), (t || null == this
            .gear || isNaN(this.gear)) && (this.gear = 1), (t || null == this.wheelAngle ||
            isNaN(this.wheelAngle)) && (this.wheelAngle = 0), (t || null == this
            .timermili || isNaN(this.timermili)) && (this.timermili = 0), (null == this
            .tractionControlLevel || isNaN(this.tractionControlLevel)) && (this
            .tractionControlLevel = 2), (t || null == this.loop || isNaN(this.loop)) && (
            this.loop = 0), (t || null == this.touched) && (this.touched = !1), (null ==
            this.smokeDensity || isNaN(this.smokeDensity)) && (this.smokeDensity = 1), (
            null == this.fps || isNaN(this.fps)) && (this.fps = 60), (t || null == this
            .properStartCheck) && (this.properStartCheck = !1), null == this
          .countdownLength && (this.countdownLength = "3"), null == this.showMiniMap && (
            this.showMiniMap = !0), (null == this.maxDriftLength || isNaN(this
            .maxDriftLength)) && (this.maxDriftLength = 2e3), (null == this
            .maxSmokeVolume || isNaN(this.maxSmokeVolume)) && (this.maxSmokeVolume = 2e3),
          null == this.smokeGraphics && (this.smokeGraphics = !1), (t || null == this
          .checkpoint2) && (this.checkpoint2 = !1), null == this.autoshift && (this
            .autoshift = !0), null == this.musicEnabled && (this.musicEnabled = !0),
          __bgm.enabled = !1 !== this.musicEnabled, this.musicEnabled || __bgmStopPlayback(), t || (this.pause = !0), this.tiledTrack = new te(this), this
          .acceleratorPressed = 0, this.brakePressed = !1, this.leftPressed = !1, this
          .rightPressed = !1, this.ebrakePressed = 0, this.activeModel == m) this
          .droneSpeedX = 0, this.droneSpeedY = 0, this.savedX = this.x, this.savedY = this
          .y;
        else {
          null == this.carImg && (this.carImg = new Image), this.carImg.src = "../assets/images/" + ((h[
              this.activeModel] && h[this.activeModel].spriteBase) ? h[this.activeModel].spriteBase : h[this.activeModel].called) + ".png", this.savedX && (this.x = this.savedX), this
            .savedY && (this.y = this.savedY), this.savedX = 0, this.savedY = 0, this
            .previousLap ? this.previousLap = {
              ghost: new T(this.previousLap.ghost),
              time: this.previousLap.time,
              invalid: this.previousLap.invalid
            } : this.previousLap = ue, (n || null == this.showBestFor) && (this
              .showBestFor = this.activeModel);
          this.bestLap = e.getBestLap(this), (t || null == this.currentGhostData) && (this.currentGhostData = []), this
            .driftMarks = {
              fl: [],
              fr: [],
              bl: [],
              br: []
            }, this.smokes = [], this.timeshow = "", t || (this.online = !1), 5 == this
            .activeTrack && (n || t) && (this.pause = !0, this.bigTimeShowing = n ? 121 :
              120, this.timeshow = "dragred")
        }
        resetLapClock(this), __isCustomTrackIndex(this.activeTrack) && __initCustomTrackLapState(this)
      }
      currentLap() {
        return {
          ghost: new T(this.currentGhostData, this.activeModel),
          time: this.timermili,
          invalid: this.touched
        }
      }
      loopGhostSave() {
        this.loop % 8 == 0 && this.currentGhostData.push([Math.round(this.x), Math.round(
          this.y), Math.round(100 * this.dir) / 100])
      }
      resetTimer(e = !1, t = !0) {
        this.bigTimeShowing = 120, "" == this.timeshow && (this.timeshow = formatLapTime(this.timermili,
            !1)), e && t && (this.previousLap = this.currentLap()), this
          .currentGhostData = [], this.timermili = 0, this.loop = 0, this.touched = !1, this
          .checkpoint2 = 5 == this.activeTrack, this.properStartCheck = e, __isCustomTrackIndex(this.activeTrack) && __initCustomTrackLapState(this)
        resetLapClock(this)
      }
      loopGhostInfo(e) {
        return [this.previousLap.ghost.getCurrentLoopInfo(e, this.fps), this.bestLap.ghost
          .getCurrentLoopInfo(e, this.fps)
        ]
      }
      save() {
        if (careerRun) return;
        var e = JSON.parse(JSON.stringify(this));
        ce.forEach((t => delete e[t])), setProfileStorageItem("savedState1", JSON.stringify(
          e))
      }
    }
    class he {
      constructor() {
        var e = null == getProfileStorageItem("best");
        try {
          this.bestArrays = JSON.parse(getProfileStorageItem("best"))
        } catch (t) {
          try {
            this.bestArrays = JSON.parse(atob(getProfileStorageItem("best")))
          } catch (t) {
            e = !0
          }
        }
        if (e || localStorage.getItem("version") < 14) {
          this.bestArrays = [];
          for (var t = 0; t < 8; t++) {
            this.bestArrays.push([]);
            for (var n = 0; n < 8; n++) this.bestArrays[t].push(JSON.parse(JSON.stringify(
              fe)))
          }
          e = !0
        }
        this.bestByModelTrack = {};
        try {
          const bmt = JSON.parse(getProfileStorageItem("best_model_track_v2") || "{}");
          if (bmt && "object" == typeof bmt) this.bestByModelTrack = bmt;
        } catch (e) {}
        for (t = 0, t = 0; t < 8; t++) {
          for (this.bestArrays.push([]), n = 0, n = 0; n < 8; n++) n >= this.bestArrays[t]
            .length && this.bestArrays[t].push(JSON.parse(JSON.stringify(fe)));
          for (; this.bestArrays[t].length > 8;) this.bestArrays[t].splice(this.bestArrays[
            t].length - 1, 1)
        }
        for (; this.bestArrays.length > 8;) this.bestArrays.splice(this.bestArrays.length -
          1, 1);
        this.saveBestArrays();
        var r = null == localStorage.getItem("drag");
        try {
          this.dragBests = JSON.parse(i)
        } catch (e) {
          try {
            this.dragBests = JSON.parse(atob(i))
          } catch (e) {
            r = !0
          }
        }
        if (r) {
          this.dragBests = [
            [
              [999999, ""],
              [999999, ""]
            ],
            [
              [999999, ""],
              [999999, ""]
            ],
            [
              [999999, ""],
              [999999, ""]
            ],
            [
              [999999, ""],
              [999999, ""]
            ],
            [
              [999999, ""],
              [999999, ""]
            ],
            [
              [999999, ""],
              [999999, ""]
            ],
            [
              [999999, ""],
              [999999, ""]
            ],
            [
              [999999, ""],
              [999999, ""]
            ]
          ];
          var i = JSON.stringify(this.dragBests);
          localStorage.setItem("drag", i)
        }
        if (null == localStorage.getItem("token") ? this.token = !1 : this.token =
          localStorage.getItem("token"), this.username = localStorage.getItem("username"),
          this.email = localStorage.getItem("email"), localStorage.getItem("version") < 16
          ) {
          try {
            var o = localStorage.getItem("preferences");
            o && (this.username = atob(o))
          } catch (e) {}
          if (this.newUser = !0, !e)
            for (t = 0; t < 8; t++)
              for (n = 0; n < 8; n++) this.bestArrays[t][n] = {
                ghost: new T(this.bestArrays[t][n][0], n),
                time: this.bestArrays[t][n][1],
                invalid: this.bestArrays[t][n][3]
              };
          this.saveBestArrays()
        }
        localStorage.setItem("version", 16)
      }
      _normalizeBestEntry(entry, modelForGhost = 0) {
        let raw = entry;
        if (Array.isArray(raw)) {
          raw = {
            ghost: raw[0] || [],
            time: raw[1],
            invalid: !!raw[3]
          };
        }
        if (!raw || "object" != typeof raw) raw = fe;
        const g = raw.ghost instanceof T ? raw.ghost : new T(raw.ghost || [], modelForGhost);
        const time = Number.isFinite(Number(raw.time)) ? Number(raw.time) : 9999999;
        return {
          ghost: g,
          time: time,
          invalid: !!raw.invalid
        };
      }
      getBestLap(gameState) {
        const track = Number.isFinite(Number(gameState && gameState.activeTrack)) ? (gameState.activeTrack | 0) : 0;
        if (gameState && gameState.customModelId) {
          const key = getBestModelTrackKeyForState(gameState);
          return this._normalizeBestEntry(this.bestByModelTrack[key], gameState.activeModel | 0);
        }
        const model = Number.isFinite(Number(gameState && gameState.showBestFor)) ? (gameState.showBestFor | 0) : (Number(gameState && gameState.activeModel) | 0);
        const row = this.bestArrays[track] || [];
        return this._normalizeBestEntry(row[model], model);
      }
      setBestLap(gameState, lap) {
        const s = {
          ghost: lap && lap.ghost instanceof T ? lap.ghost.data : ((lap && lap.ghost) || []),
          time: Number(lap && lap.time) || 9999999,
          invalid: !!(lap && lap.invalid)
        };
        const track = Number.isFinite(Number(gameState && gameState.activeTrack)) ? (gameState.activeTrack | 0) : 0;
        if (gameState && gameState.customModelId) {
          const key = getBestModelTrackKeyForState(gameState);
          this.bestByModelTrack[key] = s;
          return;
        }
        const model = Number.isFinite(Number(gameState && gameState.activeModel)) ? (gameState.activeModel | 0) : 0;
        this.bestArrays[track] || (this.bestArrays[track] = []);
        this.bestArrays[track][model] = s;
      }
      saveBestArrays() {
        var e = JSON.stringify(this.bestArrays);
        setProfileStorageItem("best", e);
        setProfileStorageItem("best_model_track_v2", JSON.stringify(this.bestByModelTrack || {}))
      }
    }

    function pe(e, n) {
      t()("#signup-modal").show(), t()("#login-modal").hide(), t()("#go-to-login").on("click",
          (function () {
            ge(e, n)
          })), n.username && t()("#signup-username").val(n.username), t()("#submit-signup")
        .on("click", (async function () {
          const r = t()("#signup-username").val(),
            o = t()("#signup-password").val(),
            a = t()("#signup-cpassword").val(),
            s = t()("#signup-email").val();
          if (o != a) alert("Passwords do not match");
          else if ("" == r || "" == o) alert("Fields missing values");
          else if ("" == s) {
            const t = await i(r, o);
            !0 === t ? (n.newUser = !0, localStorage.setItem("username", r), n
              .username = r, ge(e, n)) : alert(t)
          } else {
            const t = await i(r, o, s);
            !0 === t ? (n.newUser = !0, localStorage.setItem("username", r), n
                .username = r, n.email = s, localStorage.setItem("email", s), ge(e, n)
                ) : alert(t)
          }
        })), t()(".stay-offline").on("click", (function () {
          me(e, n)
        }))
    }

    function ge(e, n) {
      async function i() {
        const i = t()("#login-username").val(),
          o = t()("#login-password").val();
        if ("" == i || "" == o) alert("Fields missing values");
        else {
          const a = await async function (e, t) {
            var n = {
              id: e,
              password: t
            };
            try {
              return (await r("user/authenticate", n, !1, "POST")).auth_token
            } catch (e) {
              return !1
            }
          }(i, o);
          if (!1 === a) alert("Incorrect usernamee or password");
          else {
            localStorage.setItem("username", i), localStorage.setItem("token", a);
            const s = new he;
            s.username = i, s.token = a;
            const l = new de(s);
            __preferActiveSessionModelOnStartup(l);
            l.online = !0, me(l, s)
          }
        }
      }
      t()("#signup-modal").hide(), t()("#login-modal").show(), t()("#go-to-signup").on(
        "click", (function () {
          pe(e, n)
        })), t()("#submit-login").on("click", i), t()("#login-username").on("keypress", (
        function (e) {
          "Enter" == e.key && i()
        })), t()("#login-password").on("keypress", (function (e) {
        "Enter" == e.key && i()
      })), n.username && t()("#login-username").val(n.username), t()(".stay-offline").on(
        "click", (function () {
          me(e, n)
        }))
    }

    function me(e, n) {
      __bgmInstallHooks();
      __preferActiveSessionModelOnStartup(e);
      n.newUser && alert("Thank you for installing the game!"), t()("#signup-modal").hide(),
        t()("#login-modal").hide(), t()("#pause-menu").show(), Z(e, n),
        function (e, n) {
          const r = () => {
            const n = h[e.activeModel];
            n && n.img ? t()("#model-img").attr("src", n.img) : t()("#model-img").removeAttr("src");
          };
          le(), H(e), __loadCustomModelCatalog().then((() => {
            __refreshModelSelectUi(e)
          })), t()("#model-select").off("change").on("change", (async function () {
            const r0 = String(t()(this).val() || "");
            if (r0.startsWith("custom:")) {
              const i0 = r0.substring(7);
              await __applyCustomModelSelection(e, n, i0)
            } else "drone" == r0 ? (e.customModelId = null, e.activeModel = m, e.setAttributes(
              n, !0, !0), ie(e)) : r0.startsWith("oem:") && (e.customModelId = null, e
              .activeModel = parseInt(r0.substring(4)), e.setAttributes(n, !0, !0), e
              .activeModel != m && r(), ie(e), async function () {
                try {
                  let t0 = "";
                  1 === e.activeModel ? t0 = "oem:bugatti_chiron" : 2 === e.activeModel && (t0 = "oem:toyota_corolla"), t0 && await r("active-model", {
                    model_id: t0,
                    model_name: h[e.activeModel] && h[e.activeModel].called ? h[e.activeModel].called : ""
                  }, !1, "POST", 1200)
                } catch (e) {}
              }());
            ("leaderboard" == re || "customs" == re) && se(re, e, n)
          })), e.customModelId ? t()("#model-select").val("custom:" + e.customModelId) : e
          .activeModel == m ? t()("#model-select").val("drone") : t()("#model-select").val(
            "oem:" + e.activeModel), r(), ie(
            e), __reloadCustomTracksCatalog(), u.forEach(((e, t) => ae(e.name, t, "track-select"))),
            t()("#track-select").on("change", (function () {
              e.activeTrack = parseInt(t()(this).val()), e.setAttributes(n, !0, !0), u[e.activeTrack] && u[e.activeTrack].file ? t()(
                  "#track-img").attr("src", u[e.activeTrack].file) : t()("#track-img").removeAttr("src"), oe(e),
                ("leaderboard" == re || "customs" == re) && se(re, e, n)
            })), t()("#track-select").val(e.activeTrack), u[e.activeTrack] && u[e.activeTrack].file ? t()("#track-img").attr("src", u[e
              .activeTrack].file) : t()("#track-img").removeAttr("src"), oe(e), ne.forEach((function (r) {
              t()("#b" + r).on("click", (async function () {
                const tab = t()(this).attr("id").substring(1);
                await __reloadAllMenuPages(tab, e, n)
              }))
            })), __pistonBindMainMenu(e, n), t()("#ctx2").css("display", e.showMiniMap ?
              "block" : "none"), n.newUser && (re = "controls"), se(re, e, n),
            new URLSearchParams(location.search).get("career") === "1"
              ? showCareerBoard(e, n, readCareerProgress()) : __pistonShowMainMenu()
        }(e, n), t()(document).on("keydown", (function (t) {
          const n0 = 1 === t.key.length ? t.key.toLowerCase() : t.key;
          ("ArrowUp" == n0 || "ArrowDown" == n0 || "ArrowLeft" == n0 || "ArrowRight" == n0 || " " == n0 || "Shift" == n0 || "t" == n0 || "b" == n0 || "g" == n0 || "x" == n0 || "z" == n0 || "0" == n0 || "." == n0 || "," == n0 || ">" == n0 || "<" == n0) && t.preventDefault(),
            __pistonSetControlKey(e, n0, true)
        })), t()(document).on("keyup", (function (t) {
          const r0 = 1 === t.key.length ? t.key.toLowerCase() : t.key;
          if (careerRun && r0 === "Shift") {
            startCareerAttempt(e, n);
            return;
          }
          "p" == r0 && !(document.getElementById("main-menu") && "none" !== document
              .getElementById("main-menu").style.display) && !(document.getElementById(
              "career-page") && "none" !== document.getElementById("career-page").style
              .display) && !(document.getElementById("standalone-page") && "none" !== document
              .getElementById("standalone-page").style.display) && ve(e, n), "t" == r0 && !e.pause && (function () {
              const c = __pistonCarNameForInit(e);
              __pistonWs.connected && c && c !== __pistonWs.lastCar && (__pistonWs.lastCar = c, __pistonWs.lastState = null, __pistonSend(__pistonInitPayload(e, c)));
              __pistonSend({
                type: "toggle_tc"
              });
            }()),
            "q" == r0 && e.tractionControlLevel <
            2.25 && (e.tractionControlLevel += .25), "a" == r0 && e
            .tractionControlLevel > 1.25 && (e.tractionControlLevel -= .25), "g" == r0 && (e.autoshift = !e.autoshift), "0" == r0 && __pistonAudioShutdown(), ("." == r0 || ">" == r0) && __bgmNextTrack(), ("," == r0 || "<" == r0) && __bgmPrevTrack(), "x" == r0 && (__pistonSend({
              type: "shift",
              dir: 1
            }), Q(e, 1, J(e))), "z" == r0 && (__pistonSend({
              type: "shift",
              dir: -1
            }), Q(e, -1, J(e))), "Shift" == r0 && __pistonReloadRace(e, n), __pistonSetControlKey(e, r0, false)
        })), t()(window).on("blur", (function () {
          __pistonReleaseControlKeys(e)
        })), t()(window).on("keyup", (function (t) {
          __pistonSetControlKey(e, t.key, false)
        })), t()(document).on("visibilitychange", (function () {
          document.hidden && __pistonReleaseControlKeys(e)
        })), t()("#resume-button").on("click", (function () {
          ve(e, n)
        })), t()("#pause-button").on("click", (function () {
          ve(e, n)
        }))
    }

    function ve(e, n) {
      if (careerRun) {
        const panel = document.getElementById("career-pause");
        if (!panel.hidden) startCareerAttempt(e, n);
        else {
          e.pause = true;
          e.timeshow = "";
          __pistonHardPauseShutdown(e);
          panel.hidden = false;
          document.getElementById("career-restart").focus();
        }
        return;
      }
      t()("#ctx2").css("display", e.showMiniMap ? "block" : "none"), e.save(), e.pause ? (t()(
          "#pause-menu").hide(), t()("#pause-button").show(), e.bigTimeShowing = 120,
        "dragred" != e.timeshow && (e.timeshow = e.countdownLength.toString())) : (e
        .pause = !0,
        __pistonHardPauseShutdown(e),
        __loadCustomModelCatalog().then((() => {
          __refreshModelSelectUi(e)
        })),
        __reloadCustomTracksCatalog(),
        function (e) {
          const n = t()("#track-select");
          if (!n.length) return;
          n.empty();
          u.forEach(((e, t) => ae(e.name, t, "track-select")));
          (null == e.activeTrack || e.activeTrack < 0 || e.activeTrack >= u.length) && (e.activeTrack = 4);
          n.val(e.activeTrack);
          u[e.activeTrack] && u[e.activeTrack].file ? t()("#track-img").attr("src", u[e.activeTrack].file) : t()("#track-img").removeAttr("src");
          oe(e)
        }(e),
        function (e, t) {
          se(re, e, t)
        }(e, n), t()("#pause-menu").show(), t()("#pause-button").hide())
    }
    if ("undefined" != typeof window && window.__PISTON_AUDIO_ONLY__) {
      window.PistonGameAudio = {
        update: function(e, t, n) {
          let r = n || {
            activeModel: -1
          };
          if (r && r.dynoAudioModel) {
            h[0] = r.dynoAudioModel;
            r = {
              activeModel: 0
            }
          }
          return __pistonAudioUpdate(!!e, t || null, r)
        },
        shutdown: function(e) {
          return __pistonAudioShutdown(!!e)
        },
        prime: function() {
          return __pistonAudioPrime()
        }
      };
      return
    }
    t()((function () {
      syncLocalLeaderboardFromDisk();
      clearLeaderboardsOnce();
      __loadActiveSessionSpecForRuntime().finally((() => {
        var e = new he;
        const s0 = new de(e);
        __preferActiveSessionModelOnStartup(s0);
        e.newUser = false;
        e.token = false;
        me(s0, e);
        t()("#game-cover").hide();
        t()("canvas").show();
      }))
    })), t()("#signup-information").on("click", (function () {
      alert(
        "By creating an account, you can submit times to the global leaderboard and get your account back on a different device too. \nYou can also choose to stay offline if you want (game will work the same except for the leaderboard)."
        )
    })), t()("#forgot-password").on("click", (function () {
      alert(
        "Automated forgot password is coming soon. (NOTE: This is only for users who made an account with an email) For now, please send an email to webstoreadvr@gmail.com with the subject 'Forgot Password' and the email you made your Time Trial Racing account with in the body. I'll respond with instructions to reset your password. Please be patient in the meantime."
        )
    }))
  })()
})();
