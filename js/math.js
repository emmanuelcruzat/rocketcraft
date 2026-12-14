// Turns a small subset of LaTeX into MathML, which browsers draw natively, so
// lessons can have equations without loading a library.
//   $...$    inline        $$...$$    on its own line
// Supports ^ _ {} \frac \sqrt \text \dot \bar \hat \vec, Greek letters, common
// functions, and the symbols listed below. Unknown commands throw an error.

(function () {
  "use strict";

  const GREEK = {
    alpha: "α", beta: "β", gamma: "γ", delta: "δ", theta: "θ", lambda: "λ", mu: "μ", nu: "ν", pi: "π", rho: "ρ",
    sigma: "σ", tau: "τ", phi: "φ", omega: "ω", zeta: "ζ", eta: "η", varepsilon: "ε", Delta: "Δ", Sigma: "Σ", Omega: "Ω", ell: "ℓ", infty: "∞"
  };
  const OPS = {
    cdot: "⋅", times: "×", le: "≤", ge: "≥", lt: "<", gt: ">", ne: "≠", approx: "≈", pm: "±", propto: "∝", to: "→",
    Rightarrow: "⇒", sum: "∑", int: "∫", partial: "∂", degree: "°", "%": "%"
  };
  const FUNCTIONS = ["ln", "log", "sin", "cos", "tan", "arctan", "arcsin", "tanh", "cosh", "exp", "max", "min"];
  const ACCENTS = { dot: "˙", bar: "¯", hat: "^", vec: "→" };
  const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  function toMathML(tex, display) {
    tex = tex.replace(/\\(left|right)(?![A-Za-z])/g, ""); // MathML brackets already stretch
    let i = 0;
    const fail = m => { throw new Error(`${m} in "${tex}"`); };
    const space = () => { while (/\s/.test(tex[i] || "")) i++; };

    function row(end) {
      let out = "";
      for (space(); i < tex.length && tex[i] !== end; space()) out += scripts(atom());
      if (end) { if (tex[i] !== end) fail("Missing " + end); i++; }
      return `<mrow>${out}</mrow>`;
    }

    // One thing: a braced group, a command, a number, a letter, or a symbol.
    function atom() {
      space();
      const c = tex[i];
      if (c === undefined) fail("Unexpected end");
      if (c === "{") { i++; return row("}"); }
      if (c === "\\") return command();
      // Keep brackets and their contents together so both sides match and exponents sit outside.
      if (c === "(" || c === "[") {
        const close = c === "(" ? ")" : "]";
        i++;
        return `<mrow><mo>${c}</mo>${row(close)}<mo>${close}</mo></mrow>`;
      }
      if (c === "|") { i++; return `<mo stretchy="false" lspace="0" rspace="0">|</mo>`; }
      const n = /^\d+(\.\d+)?/.exec(tex.slice(i));
      if (n) { i += n[0].length; return `<mn>${n[0]}</mn>`; }
      i++;
      if (/[A-Za-z]/.test(c)) return `<mi>${c}</mi>`;
      return `<mo>${c === "-" ? "−" : esc(c)}</mo>`;
    }

    function command() {
      const name = (/^\\([A-Za-z]+|.)/.exec(tex.slice(i)) || fail("Bad command"))[1];
      i += name.length + 1;
      if (name === "frac") { const a = atom(), b = atom(); return `<mfrac>${a}${b}</mfrac>`; }
      if (name === "sqrt") return `<msqrt>${atom()}</msqrt>`;
      if (name === "text") {
        space();
        const end = tex.indexOf("}", i);
        if (tex[i] !== "{" || end < 0) fail("Bad \\text");
        const s = tex.slice(i + 1, end);
        i = end + 1;
        return `<mtext>${esc(s).replace(/ /g, "\u00a0")}</mtext>`;
      }
      if (ACCENTS[name]) return `<mover accent="true">${atom()}<mo stretchy="false">${ACCENTS[name]}</mo></mover>`;
      if (name === "," || name === " ") return `<mspace width="0.2em"/>`;
      if (name === "quad") return `<mspace width="1.2em"/>`;
      if (GREEK[name]) return `<mi>${GREEK[name]}</mi>`;
      if (OPS[name]) return `<mo>${esc(OPS[name])}</mo>`;
      if (FUNCTIONS.includes(name)) return `<mi mathvariant="normal">${name}</mi><mspace width="0.12em"/>`;
      fail("Unknown command \\" + name);
    }

    function scripts(base) {
      let sub = "", sup = "";
      for (space(); tex[i] === "_" || tex[i] === "^"; space()) {
        if (tex[i++] === "_") sub = atom(); else sup = atom();
      }
      const b = `<mrow>${base}</mrow>`;
      if (/[∑]/.test(base) && display) return sub && sup ? `<munderover>${b}${sub}${sup}</munderover>` : sub ? `<munder>${b}${sub}</munder>` : base;
      return sub && sup ? `<msubsup>${b}${sub}${sup}</msubsup>` : sub ? `<msub>${b}${sub}</msub>` : sup ? `<msup>${b}${sup}</msup>` : base;
    }

    return `<math display="${display ? "block" : "inline"}">${row()}</math>`;
  }

  // Replaces $...$ and $$...$$ inside a piece of lesson HTML.
  window.RC_MATH = html => html.replace(/\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g, (_, block, inline) =>
    block ? `<div class="equation" tabindex="0">${toMathML(block, true)}</div>` : toMathML(inline, false));
})();
