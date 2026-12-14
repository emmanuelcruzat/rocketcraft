// Launch sounds, made in the browser with Web Audio, so there are no sound files.
// The motor and the wind play all the time, and launch.js sets how loud they are from the
// simulated thrust and speed. Everything else is a short sound played once.
//
// open(muted) returns { set, play, mute, stop }. It also works, silently, where there's no audio.

(function () {
  "use strict";
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  // Builds the sounds on any audio context.
  function build(ctx) {
    const out = ctx.createGain(), limit = ctx.createDynamicsCompressor();
    out.gain.value = 0.7;
    limit.threshold.value = -12; limit.ratio.value = 12; limit.attack.value = 0.002;
    limit.connect(out); out.connect(ctx.destination);

    const hiss = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), data = hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const noise = () => { const n = ctx.createBufferSource(); n.buffer = hiss; n.loop = true; return n; };
    const filter = (type, hz, q) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = hz; if (q) f.Q.value = q; return f; };
    const chain = (...nodes) => { nodes.reduce((a, b) => (a.connect(b), b)).connect(limit); };

    // Noise that never stops, at a volume that starts at zero.
    const steady = f => { const n = noise(), v = ctx.createGain(); v.gain.value = 0; chain(n, f, v); n.start(0, Math.random() * 2); return { f, v }; };
    const roar = steady(filter("lowpass", 900)), rumble = steady(filter("lowpass", 110, 1)), wind = steady(filter("bandpass", 500, 0.8));
    const glide = (param, v) => param.setTargetAtTime(v, ctx.currentTime, 0.05);

    // One-time sounds: a burst of filtered noise, and a tone that can slide down.
    function burst(type, hz, level, length, wait) {
      const n = noise(), v = ctx.createGain(), t = ctx.currentTime + (wait || 0);
      v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(level, t + 0.005); v.gain.exponentialRampToValueAtTime(0.001, t + length);
      chain(n, filter(type, hz), v); n.start(t, Math.random() * 2); n.stop(t + length);
    }
    function tone(from, to, level, length) {
      const o = ctx.createOscillator(), v = ctx.createGain(), t = ctx.currentTime;
      o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + length);
      v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(level, t + 0.008); v.gain.setValueAtTime(level, t + length * 0.5); v.gain.exponentialRampToValueAtTime(0.001, t + length);
      chain(o, v); o.start(t); o.stop(t + length);
    }
    const SOUNDS = {
      beep() { tone(740, 740, 0.16, 0.14); },
      ignite() { burst("highpass", 1400, 0.35, 0.5); burst("lowpass", 500, 0.6, 0.35); },
      pop() { burst("lowpass", 1800, 0.8, 0.1); tone(190, 60, 0.4, 0.14); },
      cloth() { burst("lowpass", 700, 0.45, 0.35, 0.12); burst("bandpass", 1100, 0.2, 0.25, 0.3); },
      thud() { tone(110, 45, 0.6, 0.22); burst("lowpass", 350, 0.5, 0.25); },
      crash() { tone(120, 30, 0.9, 0.5); burst("lowpass", 2400, 0.9, 0.45); burst("bandpass", 1500, 0.35, 0.5, 0.12); }
    };

    return {
      // thrust in newtons, speed in m/s, and near from 0 to 1.
      set(thrust, speed, near) {
        const power = thrust > 0 ? clamp(Math.log10(1 + thrust) / 3, 0.15, 1) : 0; // about 0.3 for a small motor and 0.9 for a big one
        glide(roar.v.gain, power ? (0.36 + 0.25 * power) * near : 0);
        glide(roar.f.frequency, 2600 - 1900 * power); // bigger motors sound deeper
        glide(rumble.v.gain, power ** 2 * 1.5 * near);
        glide(wind.v.gain, clamp((speed - 8) / 220, 0, 1) ** 0.8 * 0.9 * near);
        glide(wind.f.frequency, 350 + clamp(speed, 0, 400) * 3);
      },
      play(name) { SOUNDS[name](); }
    };
  }

  let ctx = null, sounds = null; // made at the first launch, then reused

  function open(muted) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!sounds && Audio) try { ctx = new Audio(); sounds = build(ctx); } catch (e) { sounds = null; }
    if (!sounds) return { set() {}, play() {}, mute() {}, stop() {} };
    let quiet = !!muted, over = false;
    const ready = () => !quiet && !over && !document.hidden;
    // The browser pauses the animation in a hidden tab, so the sound has to pause too.
    const sync = () => { (ready() ? ctx.resume() : ctx.suspend()).catch(() => {}); };
    document.addEventListener("visibilitychange", sync);
    sounds.set(0, 0, 0);
    sync();
    return {
      set(thrust, speed, near) { if (!over) sounds.set(thrust, speed, near); },
      play(name) { if (ready()) sounds.play(name); },
      mute(on) { quiet = on; sync(); },
      stop() { if (over) return; over = true; document.removeEventListener("visibilitychange", sync); sounds.set(0, 0, 0); sync(); }
    };
  }

  window.RC_SOUND = { open, build };
})();
