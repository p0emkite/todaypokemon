// Decode ahead of the first gesture. Keep a single looping source across spins.
const soundBank = (() => {
  const Context = window.AudioContext || window.webkitAudioContext;
  let ctx,
    master,
    music,
    started = false,
    muted = false,
    fanfare,
    suspendTimer;
  const clips = {};
  const volumes = {
    route1: 0.18,
    click: 1.6,
    lever: 0.75,
    register: 0.54,
    shake: 4,
    catch: 0.65,
  };
  try {
    ctx = new Context();
    master = ctx.createGain();
    master.connect(ctx.destination);
    for (const name of [
      "route1",
      "click",
      "lever",
      "register",
      "shake",
      "catch",
    ]) {
      clips[name] = fetch("audio/" + name + ".mp3")
        .then((r) => {
          if (!r.ok) throw new Error(r.status);
          return r.arrayBuffer();
        })
        .then((bytes) => ctx.decodeAudioData(bytes))
        .catch((err) => {
          console.warn(name, err);
          return null;
        });
    }
  } catch (err) {
    console.warn("Audio unavailable", err);
  }
  function play(name, toggle = false) {
    if (!ctx || (muted && !toggle) || document.hidden) return;
    if (name === "lever" && fanfare) {
      fanfare.stop();
      fanfare = null;
      duck(false);
    }
    const requested = performance.now();
    clips[name]?.then((buffer) => {
      if (
        !buffer ||
        (muted && !toggle) ||
        document.hidden ||
        performance.now() - requested > 450
      )
        return;
      const node = ctx.createBufferSource(),
        gain = ctx.createGain();
      node.buffer = buffer;
      gain.gain.value = volumes[name];
      node.connect(gain).connect(toggle ? ctx.destination : master);
      if (name === "catch") {
        duck(true);
        fanfare = node;
        node.onended = () => {
          if (fanfare === node) {
            fanfare = null;
            duck(false);
          }
        };
      }
      node.start();
    });
  }
  function duck(on) {
    if (music)
      music.gain.setTargetAtTime(
        on ? 0.035 : volumes.route1,
        ctx.currentTime,
        0.09,
      );
  }
  function unlock() {
    if (!ctx || muted || document.hidden) return;
    if (ctx.state !== "running") ctx.resume().catch(() => {});
    if (started) return;
    started = true;
    clips.route1.then((buffer) => {
      if (!buffer) return;
      const node = ctx.createBufferSource();
      music = ctx.createGain();
      music.gain.value = volumes.route1;
      node.buffer = buffer;
      node.loop = true;
      node.connect(music).connect(master);
      node.start();
    });
  }
  function mute(value) {
    muted = !!value;
    if (master) master.gain.value = muted ? 0 : 1;
    clearTimeout(suspendTimer);
    if (muted && ctx)
      suspendTimer = setTimeout(() => {
        if (muted && ctx.state === "running") ctx.suspend().catch(() => {});
      }, 800);
  }
  // Listen before a button can replace its own DOM (e.g. the Pokédex grid).
  document.addEventListener(
    "click",
    (e) => {
      const button = e.target.closest?.("button:enabled");
      if (!button) return;
      if (button.id === "sound") {
        if (ctx && ctx.state !== "running") ctx.resume().catch(() => {});
        play("click", true);
      } else play("click");
    },
    true,
  );
  document.addEventListener("change", (e) => {
    if (e.target.id === "background") play("click");
  });
  for (const event of [
    "pointerdown",
    "pointerup",
    "touchend",
    "keydown",
    "click",
  ])
    document.addEventListener(
      event,
      (e) => {
        if (!e.target.closest?.("#sound")) unlock();
      },
      true,
    );
  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => {});
    else unlock();
  });
  window.addEventListener("pageshow", unlock);
  return { play, mute, unlock };
})();
