/* Minimal DOM stand-in, just enough to execute app.js under JavaScriptCore.
 * Adapted from the same shim in keatish/ckad-quiz.
 *
 * localStorage is backed by a real object here, because the study-notes reader
 * persists which topics have been read and the smoke test asserts on it.
 */
function El(tag) {
  this.tag = tag || "div";
  this.children = [];
  this.classes = {};
  this.attrs = {};
  this.handlers = {};
  this.style = {};
  this.hidden = false;
  this.disabled = false;
  this._text = "";
  this._html = "";
  this.value = "";
  this.checked = false;
  this.tagName = (tag || "div").toUpperCase();
  var self = this;
  this.classList = {
    add: function (c) { self.classes[c] = true; },
    remove: function (c) { delete self.classes[c]; },
    contains: function (c) { return !!self.classes[c]; },
    toggle: function (c, on) { if (on === undefined) on = !self.classes[c]; if (on) self.classes[c] = true; else delete self.classes[c]; }
  };
}
Object.defineProperty(El.prototype, "textContent", {
  get: function () { return this._text; },
  set: function (v) { this._text = String(v); this.children = []; }
});
Object.defineProperty(El.prototype, "innerHTML", {
  get: function () { return this._html; },
  set: function (v) { this._html = String(v); this.children = []; }
});
Object.defineProperty(El.prototype, "className", {
  get: function () { return Object.keys(this.classes).join(" "); },
  set: function (v) { this.classes = {}; var self = this; String(v).split(/\s+/).forEach(function (c) { if (c) self.classes[c] = true; }); }
});
El.prototype.appendChild = function (c) { this.children.push(c); return c; };
El.prototype.addEventListener = function (t, fn) { (this.handlers[t] = this.handlers[t] || []).push(fn); };
El.prototype.fire = function (t, ev) {
  var hs = this.handlers[t] || [], self = this;
  hs.forEach(function (fn) { fn.call(self, ev || {}); });
};
El.prototype.click = function () { this.fire("click"); };
El.prototype.focus = function () {};
El.prototype.scrollIntoView = function () {};
El.prototype.getAttribute = function (k) { return k in this.attrs ? this.attrs[k] : null; };
El.prototype.setAttribute = function (k, v) { this.attrs[k] = String(v); };
El.prototype.removeAttribute = function (k) { delete this.attrs[k]; };
El.prototype.descendants = function () {
  var out = [];
  this.children.forEach(function (c) { out.push(c); out = out.concat(c.descendants()); });
  return out;
};
El.prototype.querySelectorAll = function (sel) {
  var cls = sel.replace(/^\./, "");
  return this.descendants().filter(function (e) { return e.classes[cls]; });
};

var byId = {};
/* ids whose real element is a form field — the keydown handler branches on tagName */
var FIELDS = { "domain-filter": "select", shuffle: "input" };
var modeCards = [];
var document = {
  documentElement: new El("html"),
  getElementById: function (id) {
    if (!byId[id]) byId[id] = new El(FIELDS[id] || "div");
    return byId[id];
  },
  createElement: function (t) { return new El(t); },
  handlers: {},
  addEventListener: function (t, fn) { (this.handlers[t] = this.handlers[t] || []).push(fn); },
  fire: function (t, ev) { (this.handlers[t] || []).forEach(function (fn) { fn(ev); }); },
  querySelectorAll: function (sel) { return sel === ".mode-card" ? modeCards : []; }
};
["learn", "quiz", "cards"].forEach(function (m) {
  var c = new El("button");
  c.setAttribute("data-mode", m);
  modeCards.push(c);
});

var window = {
  matchMedia: function () { return { matches: false, addEventListener: function () {} }; },
  setInterval: function () { return 1; },
  clearInterval: function () {},
  scrollTo: function () {}
};

var store = {};
var localStorage = {
  getItem: function (k) { return k in store ? store[k] : null; },
  setItem: function (k, v) { store[k] = String(v); },
  clear: function () { store = {}; }
};
