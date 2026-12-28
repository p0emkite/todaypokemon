const social = (() => {
  const tabs = [...document.querySelectorAll("#account [data-panel]")];
  const byName = /^[가-힣]{2,12}$/;
  const ball = "assets/ball.webp";
  let current,
    active = "infoPane",
    photo,
    editor,
    epoch = 0,
    inspected;
  const canvas = $("portraitCrop"),
    ctx = canvas.getContext("2d"),
    size = canvas.width;
  const imageSrc = (value) =>
    typeof value === "string" && value.startsWith("data:image/jpeg;base64,")
      ? value
      : ball;
  function tab(id) {
    active = id;
    const note = $("socialNote");
    note.textContent = !current
      ? "계정 정보에서 Google 로그인을 먼저 해 주세요."
      : current.failed
        ? "프로필 서버에 연결할 수 없어요. 잠시 후 다시 열어 주세요."
        : !current.loaded
          ? "프로필을 불러오는 중…"
          : "";
    note.hidden = id === "infoPane" || !note.textContent;
    for (const t of tabs) {
      const selected = t.dataset.panel === id;
      t.setAttribute("aria-pressed", selected);
      $(t.dataset.panel).hidden = !selected || !note.hidden;
    }
    if (id === "infoPane") $("infoPane").dispatchEvent(new Event("activate"));
    if(id==="profilePane")refreshTitles(true);
  }
  for (const t of tabs) t.onclick = () => tab(t.dataset.panel);
  function report(id, text, warn = false) {
    $(id).textContent = text;
    $(id).classList.toggle("warn", warn);
  }
  function draw() {
    ctx.fillStyle = "#e5f4f6";
    ctx.fillRect(0, 0, size, size);
    if (!editor) {
      if (photo?.naturalWidth) ctx.drawImage(photo, 0, 0, size, size);
      return;
    }
    const e = editor,
      scale =
        (size / Math.min(e.img.naturalWidth, e.img.naturalHeight)) *
        Number($("photoZoom").value);
    const w = e.img.naturalWidth * scale,
      h = e.img.naturalHeight * scale;
    const clamp = (v, range) => Math.max(-range, Math.min(range, v));
    e.x = clamp(e.x, (w - size) / 2);
    e.y = clamp(e.y, (h - size) / 2);
    ctx.drawImage(e.img, (size - w) / 2 + e.x, (size - h) / 2 + e.y, w, h);
  }
  function resetCrop() {
    epoch++;
    editor = null;
    $("photoFile").value = "";
    $("photoZoom").value = "1";
    $("editPhoto").hidden = true;
    $("photoOps").hidden = false;
    canvas.classList.remove("editing");
    draw();
  }
  function avatar(src) {
    const has = imageSrc(src) !== ball;
    photo = new Image();
    photo.onload = draw;
    photo.src = imageSrc(src);
    $("removePhoto").hidden = !has;
    const p = $("profile");
    p.querySelector("svg").style.display = has ? "none" : "";
    p.querySelector("img")?.remove();
    if (has) {
      const img = new Image();
      img.alt = "";
      img.src = src;
      p.append(img);
    }
  }
  $("choosePhoto").onclick = () => $("photoFile").click();
  $("photoFile").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const token = ++epoch,
      src = URL.createObjectURL(file),
      img = new Image();
    try {
      img.src = src;
      await img.decode();
      if (epoch !== token) return;
      editor = { img, x: 0, y: 0 };
      canvas.classList.add("editing");
      $("editPhoto").hidden = false;
      $("photoOps").hidden = true;
      report("profileMsg", "");
      draw();
    } catch {
      if (token === epoch)
        report(
          "profileMsg",
          "사진을 열 수 없어요. JPG나 PNG로 다시 시도해 주세요.",
          true,
        );
    } finally {
      URL.revokeObjectURL(src);
      e.target.value = "";
    }
  };
  canvas.onpointerdown = (e) => {
    if (!editor) return;
    canvas.setPointerCapture(e.pointerId);
    editor.drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
  };
  canvas.onpointermove = (e) => {
    const d = editor?.drag;
    if (!d || d.id !== e.pointerId || !canvas.hasPointerCapture(e.pointerId))
      return;
    const k = size / canvas.getBoundingClientRect().width;
    editor.x += (e.clientX - d.x) * k;
    editor.y += (e.clientY - d.y) * k;
    d.x = e.clientX;
    d.y = e.clientY;
    draw();
  };
  canvas.onkeydown = (e) => {
    if (!editor) return;
    const delta = {
      ArrowUp: [0, -8],
      ArrowDown: [0, 8],
      ArrowLeft: [-8, 0],
      ArrowRight: [8, 0],
    }[e.key];
    if (delta) {
      e.preventDefault();
      editor.x += delta[0];
      editor.y += delta[1];
      draw();
    }
  };
  $("photoZoom").oninput = draw;
  for (const [id, step] of [
    ["plusZoom", 0.2],
    ["minusZoom", -0.2],
  ])
    $(id).onclick = () => {
      $("photoZoom").value = Number($("photoZoom").value) + step;
      draw();
    };
  $("cancelPhoto").onclick = resetCrop;
  $("account").addEventListener("close", resetCrop);
  function action(button, out, fn) {
    const s = current;
    if (!s || button.disabled) return;
    button.disabled = true;
    report(out, "");
    const say = (text, warn = false) => {
      if (s === current) report(out, text, warn);
    };
    Promise.resolve()
      .then(() => fn(s, say))
      .catch(() =>
        say(
          "처리하지 못했어요. 연결 상태를 확인하고 다시 시도해 주세요.",
          true,
        ),
      )
      .finally(() => (button.disabled = false));
  }
  function saveAvatar(button, value) {
    action(button, "profileMsg", async (s, say) => {
      await s.set("avatars/" + s.id, value);
      if (s === current) resetCrop();
      say(value ? "프로필 사진을 저장했어요." : "기본 사진으로 변경했어요.");
    });
  }
  $("savePhoto").onclick = () => {
    if (!editor) return;
    const out = document.createElement("canvas");
    out.width = out.height = 192;
    const c = out.getContext("2d");
    c.beginPath();
    c.arc(96, 96, 96, 0, Math.PI * 2);
    c.clip();
    c.drawImage(canvas, 0, 0, 192, 192);
    saveAvatar($("savePhoto"), out.toDataURL("image/jpeg", 0.8));
  };
  $("removePhoto").onclick = () => saveAvatar($("removePhoto"), null);
  const normalized = (id) => $(id).value.trim().normalize("NFC");
  $("nameForm").onsubmit = (e) => {
    e.preventDefault();
    const name = normalized("nickname");
    action(
      $("nameForm").querySelector("button"),
      "profileMsg",
      async (s, say) => {
        if (!byName.test(name))
          return say("한글 2~12자로 입력해 주세요.", true);
        if (s.name === name) return say("현재 닉네임이에요.");
        const patch = { ["names/" + name]: s.id, ["handles/" + s.id]: name };
        if (s.name) patch["names/" + s.name] = null;
        try {
          await s.update(patch);
          say("닉네임을 저장했어요.");
        } catch (err) {
          if (await s.get("names/" + name))
            say("이미 사용 중인 닉네임이에요.", true);
          else throw err;
        }
      },
    );
  };
  $("greeting").oninput = () =>
    ($("remaining").textContent = $("greeting").value.length + " / 100");
  $("requestForm").onsubmit = (e) => {
    e.preventDefault();
    const name = normalized("friendName"),
      message = $("greeting").value.trim() || "우리 친구 해요!";
    action(
      $("requestForm").querySelector("button"),
      "friendMsg",
      async (s, say) => {
        if (!s.name)
          return say("프로필 탭에서 먼저 닉네임을 설정해 주세요.", true);
        if (!byName.test(name))
          return say("친구의 한글 닉네임을 확인해 주세요.", true);
        if (message.length > 100)
          return say("메시지는 100자까지 가능해요.", true);
        const other = await s.get("names/" + name);
        if (!other) return say("해당 닉네임을 찾을 수 없어요.", true);
        if (other === s.id) return say("자신에게 요청할 수 없어요.", true);
        if (s.friends[other]) return say("이미 친구예요.", true);
        if (s.inbox[other])
          return say("이미 받은 요청이 있어요. 아래에서 승인해 주세요.");
        const path = "inbox/" + other + "/" + s.id;
        if (await s.get(path)) return say("이미 요청을 보냈어요.");
        if (current !== s) return;
        await s.set(path, message);
        if (current === s) {
          $("requestForm").reset();
          $("greeting").oninput();
        }
        say(name + " 님에게 친구 요청을 보냈어요.");
      },
    );
  };
  function decide(button, other, approve) {
    action(button, "friendMsg", async (s, say) => {
      const patch = { ["inbox/" + s.id + "/" + other]: null };
      if (approve) {
        patch["friends/" + s.id + "/" + other] = true;
        patch["friends/" + other + "/" + s.id] = true;
      }
      await s.update(patch);
      say(approve ? "친구가 되었어요!" : "친구 요청을 거절했어요.");
    });
  }
  function refreshTitles(force=false) {
    const select=$("trainerTitleSelect"),selected=force?current?.title||"":select.value;
    const unlocked=current?research.titles():[];
    const options=[{key:"",name:"칭호 없음"},...unlocked];
    const signature=options.map(x=>x.key).join("|");
    if(select.dataset.signature!==signature){
      select.replaceChildren(...options.map(x=>new Option(x.name,x.key)));
      select.dataset.signature=signature;
    }
    if(options.some(x=>x.key===selected))select.value=selected;
    else select.value=current?.title||"";
    select.disabled=!current||research.blocked();
    $("titleSave").disabled=select.disabled;
  }
  document.addEventListener("researchchange",()=>refreshTitles());
  $("titleSave").onclick=()=>{
    const key=$("trainerTitleSelect").value;
    action($("titleSave"),"profileMsg",async(s,say)=>{
      if(key&&!research.titles().some(t=>t.key===key))return say("획득한 칭호만 설정할 수 있어요.",true);
      await s.set("trainerTitles/"+s.id,key||null);
      say(key?"칭호를 설정했어요.":"칭호를 해제했어요.");
    });
  };
  const detailDialog = $("buddyDetail");
  function paintIdentity(s) {
    if (inspected?.session !== s) return;
    const person = s.people.get(inspected.id);
    $("buddyPhoto").src = imageSrc(person?.photo);
    $("buddyName").textContent = person?.name || "친구";
    const title=research.titleName(person?.title);
    $("buddyTrainerTitle").textContent=title; $("buddyTrainerTitle").hidden=!title;
  }
  function showBuddy(s, id) {
    if (s !== current || !s.friends[id]) return;
    inspected?.stop?.();
    const selection = (inspected = { session: s, id });
    paintIdentity(s);
    $("buddyJoined").textContent = "가입일 —";
    $("buddyStatus").textContent = "수집 기록 불러오는 중…";
    $("buddyStats").hidden = true;
    if (!detailDialog.open) detailDialog.showModal();
    selection.stop = s.watch(
      "trainerStats/" + id,
      (stats) => {
        if (inspected !== selection || !detailDialog.open) return;
        if (!stats) {
          $("buddyStats").hidden = true;
          $("buddyStatus").textContent =
            "친구가 다음에 접속하면 수집 기록이 표시돼요.";
          return;
        }
        $("buddyStatus").textContent = "";
        $("buddyJoined").textContent =
          "가입일 " +
          (stats.joinedAt
            ? new Intl.DateTimeFormat("ko-KR", {
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
                timeZone: "Asia/Seoul",
              }).format(new Date(stats.joinedAt))
            : "—");
        $("buddyOwned").textContent = stats.owned + " / " + TOTAL_SPECIES;
        $("buddyProgress").max = TOTAL_SPECIES;
        $("buddyProgress").value = stats.owned;
        $("buddyShiny").textContent = stats.shiny + "종";
        $("buddyCaught").textContent =
          stats.caught.toLocaleString("ko-KR") + "회";
        $("buddyAttempts").textContent =
          stats.attempts.toLocaleString("ko-KR") + "회";
        $("buddyStats").hidden = false;
      },
      () => {
        if (inspected === selection) {
          $("buddyStats").hidden = true;
          $("buddyStatus").textContent = "친구의 기록을 불러오지 못했어요.";
        }
      },
    );
  }
  $("buddyClose").onclick = () => detailDialog.close();
  detailDialog.addEventListener("close", () => {
    inspected?.stop?.();
    inspected = null;
  });
  function paint(s) {
    if (s !== current) return;
    paintIdentity(s);
    const incoming = Object.keys(s.inbox),
      friends = Object.keys(s.friends);
    $("requestCount").textContent = incoming.length;
    $("friendCount").textContent = friends.length;
    $("profile").classList.toggle("pending", !!incoming.length);
    $("profile").setAttribute(
      "aria-label",
      incoming.length
        ? "계정 및 동기화 · 받은 요청 " + incoming.length + "건"
        : "계정 및 동기화",
    );
    tabs[2].classList.toggle("pending", !!incoming.length);
    for (const [ids, box, request] of [
      [incoming, "requests", true],
      [friends, "buddies", false],
    ]) {
      const container = $(box);
      container.replaceChildren();
      if (!ids.length)
        container.textContent = request
          ? "받은 요청이 없어요."
          : "아직 등록한 친구가 없어요.";
      for (const id of ids) {
        const row = document.createElement(request ? "div" : "button");
        row.className = "friendRow" + (request ? "" : " friendInspect");
        if (!request) {
          row.type = "button";
          row.onclick = () => showBuddy(s, id);
        }
        const detail = s.people.get(id);
        const pic = new Image();
        pic.alt = "";
        pic.src = imageSrc(detail?.photo);
        const text = document.createElement(request ? "div" : "span");
        text.className = "friendText";
        text.textContent = detail?.name || "불러오는 중…";
        row.append(pic, text);
        if (request) {
          const msg = document.createElement("p");
          msg.textContent = s.inbox[id];
          text.append(msg);
          const actions = document.createElement("div");
          actions.className = "friendActions";
          for (const yes of [true, false]) {
            const b = document.createElement("button");
            b.textContent = yes ? "승인" : "거절";
            if (yes) b.className = "sun";
            b.onclick = () => decide(b, id, yes);
            actions.append(b);
          }
          row.append(actions);
        } else {
          const title=research.titleName(detail?.title);
          if(title){const badge=document.createElement("small");badge.className="earnedTitle";badge.textContent=title;text.append(badge);}
          const chevron = document.createElement("span");
          chevron.className = "friendChevron";
          chevron.setAttribute("aria-hidden", "true");
          row.append(chevron);
          row.setAttribute(
            "aria-label",
            (detail?.name || "친구") + " 프로필 보기",
          );
        }
        container.append(row);
      }
    }
  }
  function reconcile(s) {
    const ids = new Set([...Object.keys(s.inbox), ...Object.keys(s.friends)]);
    for (const [id, p] of s.people)
      if (!ids.has(id)) {
        p.stop();
        s.people.delete(id);
      }
    for (const id of ids)
      if (!s.people.has(id)) {
        const p = {};
        s.people.set(id, p);
        const off = ["handles", "avatars"].map((key, i) =>
          s.watch(
            key + "/" + id,
            (value) => {
              p[i ? "photo" : "name"] = value;
              paint(s);
            },
            () => {},
          ),
        );
        p.stop = () => {off.forEach((f) => f());p.stopTitle?.();};
      }
    for(const [id,p] of s.people){
      if(s.friends[id]&&!p.stopTitle){
        p.stopTitle=s.watch("trainerTitles/"+id,value=>{p.title=value;paint(s);},()=>{});
      }else if(!s.friends[id]&&p.stopTitle){
        p.stopTitle();p.stopTitle=null;p.title=null;
      }
    }
    paint(s);
  }
  function connect(api, db, user) {
    if (detailDialog.open) detailDialog.close();
    inspected?.stop?.();
    inspected = null;
    current?.stop();
    current = null;
    refreshTitles(true);
    $("nameForm").reset();
    $("requestForm").reset();
    $("greeting").oninput();
    resetCrop();
    avatar(null);
    report("profileMsg", "");
    report("friendMsg", "");
    $("requests").replaceChildren();
    $("buddies").replaceChildren();
    $("profile").classList.remove("pending");
    tabs[2].classList.remove("pending");
    $("profile").setAttribute("aria-label", "계정 및 동기화");
    tab("infoPane");
    if (!user) return;
    const id = user.uid,
      ref = (path) => api.ref(db, path);
    const s = (current = {
      id,
      inbox: {},
      friends: {},
      people: new Map(),
      get: async (path) => (await api.get(ref(path))).val(),
      set: (path, value) => api.set(ref(path), value),
      update: (patch) => api.update(api.ref(db), patch),
      watch: (path, fn, error) =>
        api.onValue(
          ref(path),
          (snap) => {
            if (s === current) fn(snap.val());
          },
          error ||
            (() => {
              if (current === s) {
                s.failed = true;
                tab(active);
              }
            }),
        ),
    });
    const off = [
      s.watch("handles/" + id, (v) => {
        s.name = v;
        $("nickname").value = v || "";
        s.loaded = true;
        tab(active);
      }),
      s.watch("avatars/" + id, avatar),
      s.watch("trainerTitles/" + id, v=>{s.title=v;refreshTitles(true);}),
      s.watch("inbox/" + id, (v) => {
        s.inbox = v || {};
        reconcile(s);
      }),
      s.watch("friends/" + id, (v) => {
        s.friends = v || {};
        reconcile(s);
      }),
    ];
    s.stop = () => {
      off.forEach((f) => f());
      s.people.forEach((p) => p.stop());
    };
  }
  return { connect, open: () => tab("infoPane") };
})();
