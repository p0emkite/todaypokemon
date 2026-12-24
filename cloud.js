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
    for (const [id] of data)
      for (const k of ["s", "n"]) {
        const n = count(guest.map[id]?.[k]);
        if (n) out[k + id] = n;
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
    login.hidden = !!s;
    login.disabled = !ready && !failed;
    logout.hidden = !s;
    merge.hidden = true;
    $("playerName").textContent = s
      ? s.user.email || "Google 트레이너"
      : "게스트";
    $("cloudCounts").textContent =
      "수집 " +
      Object.keys(save.map).length +
      " / 151 · 총 " +
      save.total +
      "회";
    $("accountHelp").textContent = s
      ? "로그아웃하면 이 기기의 게스트 도감으로 돌아가요."
      : "다른 기기에서도 같은 Google 계정으로 도감을 이어가세요.";
    if (!s) {
      delete profile.dataset.state;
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
    profile.dataset.state = msg === "동기화 완료" ? "saved" : "waiting";
    logout.disabled = !!s.writing && s.online;
    if (s.loaded && !s.error) {
      const delta = changes(guestSource(), s.sources["guest_" + device]);
      const amount = Object.entries(delta).reduce(
        (sum, [key, n]) => sum + n - (s.sources["guest_" + device]?.[key] || 0),
        0,
      );
      if (amount > 0) {
        merge.hidden = false;
        merge.disabled = !!s.writing || !s.online;
        merge.textContent = "게스트 기록 " + amount + "회 가져오기";
        $("accountHelp").textContent =
          "이 기기에서 잡은 포켓몬을 위 계정에 더해요. 기존 게스트 도감도 유지돼요.";
      }
    }
  }
  function refresh(s) {
    if (session !== s) return;
    const map = {};
    let total = 0;
    const sources = {
      ...s.sources,
      [device]: {
        ...s.sources[device],
        ...changes(s.local, s.sources[device]),
      },
    };
    for (const values of Object.values(sources)) {
      for (const [key, n] of Object.entries(values || {})) {
        if (!/^[ns][1-9]\d{0,2}$/.test(key) || !count(n)) continue;
        const id = Number(key.slice(1));
        if (id > 151) continue;
        (map[id] ??= { n: 0, s: 0 })[key[0]] += n;
        total += n;
      }
    }
    save.map = map;
    save.total = total;
    if (!busy) render(entries[selected]?.[0]);
    describe();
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
    catch(id, rare) {
      const s = session,
        key = (rare ? "s" : "n") + id;
      const counters = JSON.parse(localStorage.getItem(s.key) || "{}");
      s.local[key] =
        Math.max(
          count(s.local[key]),
          count(counters[key]),
          count(s.sources[device]?.[key]),
        ) + 1;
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
    panel.showModal();
  };
  $("accountClose").onclick = () => panel.close();
  merge.onclick = () => upload(session, true);
  async function switchUser(user) {
    const version = ++generation;
    while (busy) await wait(100);
    if (version !== generation) return;
    restoring = false;
    try {
      localStorage.todayKantoSignedIn = user ? "1" : "0";
    } catch {}
    session?.stop();
    if (session) $("result").close();
    session = null;
    save = guest;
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
      save = { ...guest, map: {}, total: 0, recent: [] };
      const off = api.onValue(
        root,
        (snap) => {
          if (s !== session) return;
          s.loaded = true;
          s.sources = snap.val() || {};
          refresh(s);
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
        describe();
        upload(s);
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
      const [app, identity, database] = await Promise.all([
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
      auth = identity.getAuth(instance);
      api = database;
      db = api.getDatabase(instance);
      identity.onAuthStateChanged(auth, switchUser);
      login.onclick = async () => {
        const provider = new identity.GoogleAuthProvider();
        provider.setCustomParameters({ prompt: "select_account" });
        try {
          await identity.signInWithPopup(auth, provider);
        } catch (e) {
          status.textContent =
            e.code === "auth/popup-closed-by-user"
              ? "로그인 취소"
              : "로그인 실패 · 팝업을 허용하고 다시 시도해 주세요";
        }
      };
      logout.onclick = () => identity.signOut(auth);
      ready = true;
      login.textContent = "Google 계정으로 로그인";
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
