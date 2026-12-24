const soundBank = (() => {
  const music = document.getElementById("bgm"),
    prompt = document.getElementById("startMusic"),
    speaker = document.getElementById("sound");
  let ctx,
    fx,
    bgm,
    muted = false,
    musicLevel = 0.75,
    fxLevel = 0.75,
    playing = false,
    attempt = 0;
  const clips = {},
    active = new Set(),
    duckers = new Set();
  const levels = {
    click: 1.6,
    lever: 0.75,
    register: 0.54,
    shake: 4,
    catch: 0.65,
  };
  function session() {
    try {
      if (navigator.audioSession && navigator.audioSession.type !== "playback")
        navigator.audioSession.type = "playback";
    } catch {}
  }
  session();
  try {
    const Context = window.AudioContext || window.webkitAudioContext;
    ctx = new Context();
    fx = ctx.createGain();
    fx.connect(ctx.destination);
    for (const key of Object.keys(levels)) {
      clips[key] = fetch("audio/" + key + ".mp3")
        .then((r) => {
          if (!r.ok) throw Error(r.status);
          return r.arrayBuffer();
        })
        .then((b) => ctx.decodeAudioData(b))
        .catch((err) => {
          console.warn(key, err);
          return null;
        });
    }
    const channel = ctx.createGain();
    ctx
      .createMediaElementSource(music)
      .connect(channel)
      .connect(ctx.destination);
    bgm = channel;
  } catch (err) {
    console.warn("Audio routing", err);
  }
  function adjust() {
    const target = muted ? 0 : musicLevel * (duckers.size ? 0.22 : 1);
    if (bgm) bgm.gain.setTargetAtTime(target, ctx.currentTime, 0.028);
    else
      try {
        music.volume = target;
      } catch {}
    if (fx) fx.gain.value = muted ? 0 : fxLevel;
  }
  function playClip(buffer, level, duck = false, signal) {
    if (!ctx || !buffer || muted || !fxLevel || document.hidden) return;
    const node = ctx.createBufferSource(),
      gain = ctx.createGain();
    node.buffer = buffer;
    gain.gain.value = level;
    node.connect(gain).connect(fx);
    active.add(node);
    if (duck) {
      duckers.add(node);
      adjust();
    }
    node.onended = () => {
      active.delete(node);
      if (duckers.delete(node)) adjust();
    };
    signal?.addEventListener("abort", () => node.stop(), { once: true });
    node.start();
  }
  function stop(nodes) {
    for (const node of nodes) node.stop();
    nodes.clear();
  }
  function play(name, signal) {
    if (!ctx || muted || !fxLevel || document.hidden) return;
    if (name === "lever") {
      stop(duckers);
      adjust();
    }
    const when = performance.now();
    clips[name]?.then((buffer) => {
      if (!signal?.aborted && performance.now() - when < 450)
        playClip(buffer, levels[name], name === "catch", signal);
    });
  }

  function prepareCry(id) {
    if (!ctx || muted || !fxLevel) return null;
    return loadCry(ctx, id).catch((err) => {
      console.warn("Cry unavailable", err);
      return null;
    });
  }
  async function cry(call, signal) {
    if (!call || muted || !fxLevel || document.hidden) return 0;
    const buffer = signal
      ? await call
      : await Promise.race([
          call,
          new Promise((resolve) => setTimeout(() => resolve(null), 600)),
        ]);
    if (!buffer || signal?.aborted) return 0;
    playClip(buffer, 0.79, true, signal);
    return buffer.duration * 1000;
  }
  function status() {
    const audible =
      playing && !music.paused && (!bgm || ctx.state === "running");
    document.getElementById("waves").style.display =
      !muted && (fxLevel || (musicLevel && audible)) ? "" : "none";
    speaker.title = muted ? "음소거 중" : "소리 설정";
    prompt.hidden = muted || !musicLevel || audible || document.hidden;
  }
  if (ctx) ctx.onstatechange = status;
  music.onplaying = () => {
    playing = true;
    status();
  };
  for (const event of ["pause", "error", "ended", "waiting"])
    music.addEventListener(event, () => {
      playing = false;
      status();
    });
  function unlock() {
    if (muted || document.hidden) return;
    session();
    if (ctx && ctx.state !== "running") ctx.resume().then(status).catch(status);
    if (!musicLevel || (!music.paused && playing)) return;
    if (music.error) music.load();
    const id = ++attempt;
    music.play()?.catch(() => {
      if (id === attempt) {
        playing = false;
        status();
      }
    });
  }
  function setLevels(m, f, silent) {
    musicLevel = m;
    fxLevel = f;
    muted = !!silent;
    if (!fxLevel || muted) {
      stop(active);
      duckers.clear();
    }
    if (!musicLevel || muted) {
      attempt++;
      music.pause();
      playing = false;
    }
    adjust();
    status();
  }
  prompt.onclick = unlock;
  for (const event of [
    "pointerdown",
    "pointerup",
    "touchend",
    "keydown",
    "click",
  ])
    document.addEventListener(event, unlock, true);
  document.addEventListener(
    "click",
    (e) => {
      if (e.target.closest?.("button:enabled")) play("click");
    },
    true,
  );
  document.addEventListener("change", (e) => {
    if (e.target.id === "background") play("click");
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      music.pause();
      stop(active);
      duckers.clear();
      adjust();
      ctx?.suspend().catch(() => {});
    } else unlock();
  });
  window.addEventListener("pageshow", unlock);
  return { play, prepareCry, cry, setLevels, unlock };
})();
