// Each installation contributes its own counters. A retry or import only raises
// that source's counters, so the same catches are never counted twice.
(() => {
  const guest = save;
  const profile = $("profile"),
    panel = $("account"),
    status = $("cloudState");
  const login = $("googleIn"),
    logout = $("googleOut"),
    merge = $("importGuest");
  let restoring = false,
    session,
    failed = false,
    ready = false,
    api,
    auth,
    db,
    device,
    generation = 0;
  // The official Google button hands the ID token directly to Firebase.
  // Keep it in the callback only; no redirect state or token in web storage.
  const direct = $("googleDirect");
  let directReady = false,
    directLoading = false,
    identity;
  function loginError(err) {
    if (session) return;
    const messages = {
      "auth/popup-closed-by-user":
        "로그인 창이 닫혔어요. Google 버튼으로 다시 시도해 주세요.",
      "auth/popup-blocked":
        "이 사이트에서 팝업을 허용한 뒤 다시 시도해 주세요.",
      "auth/web-storage-unsupported":
        "사이트 저장 공간에 접근할 수 없어요. 일반 브라우저 창에서 열어 주세요.",
      "auth/network-request-failed":
        "인터넷 연결을 확인한 뒤 다시 시도해 주세요.",
      "auth/cancelled-popup-request": "이미 열린 로그인 창을 확인해 주세요.",
    };
    status.textContent =
      messages[err.code] ||
      "로그인에 실패했어요. 다시 시도해 주세요. (" +
        (err.code || "Google") +
        ")";
  }
  function prepareGoogle() {
    if (
      !ready ||
      session ||
      !panel.open ||
      $("infoPane").hidden ||
      directLoading ||
      directReady
    )
      return;
    const renderGoogle = () => {
      directLoading = false;
      if (!panel.open || $("infoPane").hidden || session || directReady) return;
      try {
        const googleId = window.google.accounts.id;
        googleId.initialize({
          client_id:
            "447343025582-iu0oq1hbo06v7nq6lb367d9brf6m8l3r.apps.googleusercontent.com",
          auto_select: false,
          ux_mode: "popup",
          callback: async ({ credential }) => {
            if (!credential || session || !panel.open) return;
            login.disabled = true;
            status.textContent = "Google 계정 확인 중…";
            try {
              await identity.signInWithCredential(
                auth,
                identity.GoogleAuthProvider.credential(credential),
              );
            } catch (err) {
              loginError(err);
            } finally {
              login.disabled = false;
            }
          },
        });
        direct.hidden = false;
        googleId.renderButton(direct, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: "signin_with",
          locale: "ko",
          width: Math.min(340, Math.max(200, direct.clientWidth - 4)),
        });
        directReady = true;
        describe();
      } catch {
        direct.hidden = true;
      }
    };
    if (window.google?.accounts?.id) return renderGoogle();
    directLoading = true;
    describe();
    const delay = setTimeout(() => {
      directLoading = false;
      describe();
    }, 4500);
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () => {
      clearTimeout(delay);
      renderGoogle();
      describe();
    };
    script.onerror = () => {
      clearTimeout(delay);
      directLoading = false;
      script.remove();
      describe();
    };
    document.head.append(script);
  }
  const count = (n) =>
    Number.isSafeInteger(n) && n > 0 && n <= 100000000 ? n : 0;
  const settings = () => {
    for (const k of ["background", "musicLevel", "fxLevel", "mute"])
      guest[k] = save[k];
    try {
      localStorage.todayKantoV2 = JSON.stringify(guest);
    } catch {
      status.textContent = "기기 저장 공간 부족";
    }
  };
  const guestSource = () => {
    const out = {};
    if (count(guest.misses)) out.n0 = guest.misses;
    for (const [id] of data)
      for (const k of ["s", "n"]) {
        const n = count(guest.map[id]?.[k]);
        if (n) out[k + id] = n;
        for(let f=1;f<formsOf(id).length;f++){
          const v=count(guest.map[id]?.forms?.[f]?.[k]);if(v)out["f"+k+id+"_"+f]=v;
        }
      }
    return out;
  };
  function changes(source, previous = {}) {
    const diff = {};
    for (const [key, value] of Object.entries(source)) {
      if (value > count(previous[key])) diff[key] = value;
    }
    return diff;
  }
  function describe() {
    const s = session;
    direct.hidden = !!s || !directReady;
    login.hidden = !!s || directReady;
    login.disabled = (!ready && !failed) || directLoading;
    login.textContent = login.disabled
      ? "로그인 준비 중…"
      : "Google 연결 다시 시도";
    logout.hidden = !s;
    merge.hidden = true;
    $("playerName").textContent = s
      ? s.user.email || "Google 트레이너"
      : "게스트";
    $("cloudCounts").textContent =
      "수집 " +
      Object.keys(save.map).length +
      " / " + TOTAL_SPECIES + " · 총 뽑기 " +
      Number(save.total || 0).toLocaleString("ko-KR") +
      "회";
    $("profileAttempts").textContent = Number(save.total || 0).toLocaleString("ko-KR") + "회";
    $("accountHelp").textContent = s
      ? "로그아웃하면 이 기기의 게스트 도감으로 돌아가요."
      : "다른 기기에서도 같은 Google 계정으로 도감을 이어가세요.";
    if (!s) {
      status.textContent = "이 브라우저에 저장 중";
      return;
    }
    const pending = Object.keys(changes(s.local, s.sources[device])).length;
    const msg =
      s.error ||
      (!s.loaded
        ? "도감 불러오는 중…"
        : !s.online
          ? s.noDisk
            ? "기기 저장 불가 · 창을 닫기 전에 연결하세요"
            : "오프라인 · 연결되면 동기화"
          : s.writing || pending
            ? "저장 중…"
            : "동기화 완료");
    status.textContent = msg;

    logout.disabled = !!s.writing && s.online;
    if (s.loaded && !s.error) {
      const delta = changes(guestSource(), s.sources["guest_" + device]);
      const amount = Object.entries(delta).reduce(
        (sum, [key, n]) => sum + (key.startsWith("f")?0:n - (s.sources["guest_" + device]?.[key] || 0)),
        0,
      );
      if (amount > 0) {
        merge.hidden = false;
        merge.disabled = !!s.writing || !s.online;
        merge.textContent = "게스트 기록 " + amount + "회 가져오기";
        $("accountHelp").textContent =
          "이 기기의 포획 및 뽑기 기록을 위 계정에 더해요. 기존 게스트 도감도 유지돼요.";
      }
    }
  }
  function aggregate(sources) {
    const map = {};
    let caught = 0,
      misses = 0;
    for (const values of Object.values(sources)) {
      // n0 counts escaped encounters only, outside the species range.
      misses += count(values?.n0);
      for (const [key, n] of Object.entries(values || {})) {
        if (!/^[ns][1-9]\d{0,2}$/.test(key) || !count(n)) continue;
        const id = Number(key.slice(1));
        if (id > TOTAL_SPECIES) continue;
        (map[id] ??= { n: 0, s: 0 })[key[0]] += n;
        caught += n;
      }
    }
    // Supplemental alternate-form counters never contribute to species/attempt totals.
    for(const values of Object.values(sources))for(const [key,n] of Object.entries(values||{})){
      const m=/^f([ns])(\d{1,3})_([1-3])$/.exec(key);
      if(!m||!count(n))continue;
      const id=Number(m[2]),form=Number(m[3]);
      if(!map[id]||!validForm(id,form))continue;
      const fr=((map[id].forms??={})[form]??={n:0,s:0});
      fr[m[1]]+=n;
    }
    return { map, caught, misses };
  }
  function summaryFromSources(sources, creationTime) {
    const { map, caught, misses } = aggregate(sources);
    const summary = {
      owned: Object.keys(map).length,
      shiny: Object.values(map).filter((r) => r.s > 0).length,
      caught,
      attempts: caught + misses,
    };
    const joinedAt = Date.parse(creationTime);
    if (Number.isSafeInteger(joinedAt) && joinedAt > 0)
      summary.joinedAt = joinedAt;
    return summary;
  }
  // Share only aggregate collection data, without emails or device counters.
  // Transactions prevent a slower device from overwriting a newer summary.
  async function publishTrainerStats(s) {
    if (s !== session || !s.loaded || !s.online) return;
    if (s.statsWriting) {
      s.statsDirty = true;
      return;
    }
    const next = summaryFromSources(s.sources, s.user.metadata?.creationTime);
    const signature = JSON.stringify(next);
    if (signature === s.statsSent) return;
    s.statsWriting = true;
    try {
      await api.runTransaction(
        api.ref(db, "trainerStats/" + s.user.uid),
        (old) => {
          const merged = { ...next };
          for (const k of ["owned", "shiny", "caught", "attempts"])
            merged[k] = Math.max(
              next[k],
              Number.isSafeInteger(old?.[k]) ? old[k] : 0,
            );
          if (old?.joinedAt) merged.joinedAt = old.joinedAt;
          if (old && Object.keys(merged).every((k) => merged[k] === old[k]))
            return;
          return merged;
        },
        { applyLocally: false },
      );
      s.statsSent = signature;
    } catch (err) {
      console.warn("Trainer summary sync unavailable", err?.code || "");
    } finally {
      s.statsWriting = false;
      if (s.statsDirty) {
        s.statsDirty = false;
        publishTrainerStats(s);
      }
    }
  }
  function refresh(s) {
    if (session !== s) return;
    const sources = {
      ...s.sources,
      [device]: {
        ...s.sources[device],
        ...changes(s.local, s.sources[device]),
      },
    };
    const { map, caught, misses } = aggregate(sources);
    save.map = map;
    save.misses = misses;
    save.total = caught + misses;
    if (!busy) render(entries[selected]?.[0]);
    describe();
    publishTrainerStats(s);
  }
  async function upload(s, importing = false) {
    if (s !== session || !s.loaded || !s.online || s.writing || s.error) return;
    const source = importing ? "guest_" + device : device;
    const delta = changes(
      importing ? guestSource() : s.local,
      s.sources[source],
    );
    if (!Object.keys(delta).length) return;
    s.writing = true;
    describe();
    try {
      await api.runTransaction(
        api.child(s.root, source),
        (old) => ({ ...old, ...changes(delta, old || {}) }),
        { applyLocally: false },
      );
    } catch {
      s.error = "저장 실패 · 계정 메뉴를 다시 열어 재시도";
    } finally {
      s.writing = false;
      if (session === s) {
        describe();
        if (!s.error) upload(s);
      }
    }
  }
  cloud = {
    get active() {
      return !!session;
    },
    get blocked() {
      return restoring || (!!session && !session.loaded);
    },
    saveSettings: settings,
    record(id, rare, form=0) {
      const s=session, key=(rare?"s":"n")+id;
      const counters=JSON.parse(localStorage.getItem(s.key)||"{}");
      const keys=[key];if(id&&form&&validForm(id,form))keys.push("f"+key+"_"+form);
      for(const k of keys)s.local[k]=Math.max(count(s.local[k]),count(counters[k]),count(s.sources[device]?.[k]))+1;
      try {
        localStorage.setItem(
          s.key,
          JSON.stringify({ ...counters, ...s.local }),
        );
      } catch {
        s.noDisk = true;
      }
      describe();
      upload(s);
    },
  };
  profile.onclick = () => {
    if (busy) return;
    if (session?.error && session.loaded) {
      session.error = "";
      upload(session);
    }
    describe();
    social.open();
    panel.showModal();
    prepareGoogle();
  };
  $("infoPane").addEventListener("activate", prepareGoogle);
  $("accountClose").onclick = () => panel.close();
  merge.onclick = () => upload(session, true);
  let adminOff;
  async function switchUser(user) {
    const version = ++generation;
    while (busy) await wait(100);
    if (version !== generation) return;
    restoring = false;
    adminOff?.();
    $("adminLink").hidden = true;
    if (user) {
      const uid = user.uid;
      adminOff = api.onValue(api.ref(db, "admins/" + uid), snap => {
        if (generation === version) $("adminLink").hidden = snap.val() !== true;
      }, () => { if (generation === version) $("adminLink").hidden = true; });
      const entry = {lastSeen: api.serverTimestamp()};
      if (user.email && user.emailVerified) entry.email = user.email;
      api.update(api.ref(db, "userDirectory/" + uid), entry).catch(() => {});
    }
    try {
      localStorage.todayKantoSignedIn = user ? "1" : "0";
    } catch {}
    session?.stop();
    social.connect(api, db, user);
    if (session) $("result").close();
    session = null;
    save = guest;
    research.connect(api, db, user, false, !!user);
    if (user) {
      const key = "todayKanto:" + user.uid + ":" + device;
      const root = api.ref(db, "players/" + user.uid);
      const s = (session = {
        user,
        key,
        root,
        local: JSON.parse(localStorage.getItem(key) || "{}"),
        sources: {},
      });
      save = { ...guest, map: {}, total: 0, misses: 0, recent: [] };
      const off = api.onValue(
        root,
        (snap) => {
          if (s !== session) return;
          s.loaded = true;
          s.sources = snap.val() || {};
          refresh(s);
          if(!s.researchReady){
            s.researchReady=true;
            research.connect(api,db,user,s.online===true);
          } else research.render();
          upload(s);
        },
        () => {
          if (s === session) {
            s.error = "도감 연결 실패 · 다시 로그인해 주세요";
            describe();
          }
        },
      );
      const online = api.onValue(api.ref(db, ".info/connected"), (snap) => {
        if (s !== session) return;
        s.online = snap.val() === true;
        if (s.researchReady) research.setOnline(s.online);
        describe();
        upload(s);
        publishTrainerStats(s);
      });
      s.stop = () => {
        off();
        online();
      };
    }
    view = "all";
    render();
    describe();
  }
  async function init() {
    try {
      restoring = localStorage.todayKantoSignedIn === "1";
      device = localStorage.todayKantoDevice ||= crypto.randomUUID();
      const [app, authSdk, database] = await Promise.all([
        import("https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js"),
        import("https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js"),
        import("https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js"),
      ]);
      const instance = app.initializeApp({
        apiKey: "AIzaSyBBkAj4g64FqMSVYUPwYtsJQ6eK6Ug5WHo",
        authDomain: "todaypokemon.firebaseapp.com",
        databaseURL: "https://todaypokemon-default-rtdb.firebaseio.com",
        projectId: "todaypokemon",
        appId: "1:447343025582:web:98f11b41f5b6cd4fc73c3f",
      });
      identity = authSdk;
      auth = identity.getAuth(instance);
      api = database;
      db = api.getDatabase(instance);
      identity.onAuthStateChanged(auth, switchUser);
      login.onclick = prepareGoogle;
      logout.onclick = () => {
        window.google?.accounts?.id?.disableAutoSelect();
        return identity.signOut(auth);
      };
      ready = true;
      prepareGoogle();

      describe();
    } catch {
      restoring = false;
      failed = true;
      login.textContent = "Google 연결 다시 시도";
      login.onclick = init;
      login.disabled = false;
    }
  }
  init();
})();
