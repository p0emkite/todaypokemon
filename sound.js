// Decode ahead of the first gesture. Keep a single looping source across spins.
const soundBank = (() => {
  const Context = window.AudioContext || window.webkitAudioContext;
  let ctx,
    master,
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
    for (const name of ["click", "lever", "register", "shake", "catch"]) {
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

  const music = document.getElementById("bgm"),
    prompt = document.getElementById("startMusic"),
    speaker = document.getElementById("sound");
  // Use the playback category on iOS where supported, including when the ringer is silenced.
  function session() {
    try {
      if (navigator.audioSession && navigator.audioSession.type !== "playback")
        navigator.audioSession.type = "playback";
    } catch {}
  }
  session();
  function duck(on) {
    try {
      music.volume = on ? 0.045 : volumes.route1;
    } catch {}
  }
  duck(false);
  let playing = false,
    attempt = 0;
  function status() {
    const audible = playing && !music.paused && !muted;
    speaker.setAttribute("aria-pressed", String(audible));
    speaker.setAttribute("aria-label", audible ? "소리 끄기" : "소리 켜기");
    document.getElementById("waves").style.display = audible ? "" : "none";
    prompt.hidden = muted || audible || document.hidden;
  }
  music.addEventListener("playing", () => {
    playing = true;
    status();
  });
  for (const name of ["pause", "error", "ended", "waiting"])
    music.addEventListener(name, () => {
      playing = false;
      status();
    });
  function unlock() {
    if (muted || document.hidden) return;
    session();
    if (ctx && ctx.state !== "running") ctx.resume().catch(() => {});
    if (!music.paused && playing) return;
    if (music.error) music.load();
    const id = ++attempt;
    music.play()?.catch(() => {
      if (id === attempt) {
        playing = false;
        status();
      }
    });
  }
  function mute(value) {
    muted = !!value;
    if (master) master.gain.value = muted ? 0 : 1;
    clearTimeout(suspendTimer);
    if (muted) {
      attempt++;
      music.pause();
      playing = false;
      if (ctx)
        suspendTimer = setTimeout(() => {
          if (muted && ctx.state === "running") ctx.suspend().catch(() => {});
        }, 800);
    }
    status();
  }
  prompt.onclick = unlock;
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
        if (!e.target.closest?.("#sound,#startMusic")) unlock();
      },
      true,
    );
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      music.pause();
      ctx?.suspend().catch(() => {});
    } else unlock();
  });
  window.addEventListener("pageshow", unlock);
  return { play, mute, unlock, isPlaying: () => playing && !music.paused };
})();
