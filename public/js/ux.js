// ตัวช่วยใช้งาน (โหลดท้ายสุด): ค้นหาในรายการ, ค้นหาเมนู, แถบเมนูล่างบนมือถือ, เลื่อนเมนูไปหน้าที่เปิดอยู่
(() => {
  // ---------- ค้นหาในรายการ ----------
  const SEARCH = new Set(["certificates", "documents", "evidence", "trainings", "works", "plans", "albums", "media", "orders", "responsibilities", "activities",
    "meetings", "projects", "reflections", "supervision", "care", "attendance", "grades", "leaves", "videos", "reports"]);
  const ROWS = ".data tbody > tr, .grid > .card, .stack > .card, .album-grid > .album, .video-grid > .card, .orders > .card, .stu-list > li";
  const MIN = 6; // รายการน้อยกว่านี้มองเห็นหมดอยู่แล้ว
  let word = "", wordRoute = "";
  const norm = (s) => String(s).toLowerCase().replace(/\s+/g, " ").trim();
  const textOf = (el) => { const c = el.cloneNode(true); c.querySelectorAll(".acts, .stu-acts, .item-tools").forEach((x) => x.remove()); return norm(c.textContent); };
  function addSearch(route, q) {
    const key = route.replace(/^admin\//, "");
    if (wordRoute !== route) { word = ""; wordRoute = route; }
    if (!SEARCH.has(key) || (key === "albums" && q.id)) return;
    const rows = [...main.querySelectorAll(ROWS)];
    if (rows.length < MIN && !word) return;
    const first = rows[0]?.closest(".table-wrap, .grid, .stack, .album-grid, .video-grid, .orders, .stu-list");
    if (!first) return;
    const texts = rows.map(textOf);
    const box = document.createElement("div");
    box.className = "find";
    box.innerHTML = `<input type="search" placeholder="ค้นหาในหน้านี้" aria-label="ค้นหาในหน้านี้" autocomplete="off" enterkeyhint="search"><span role="status"></span>`;
    first.before(box);
    const input = box.querySelector("input"), out = box.querySelector("span");
    input.value = word;
    const run = () => {
      word = input.value;
      const keys = norm(word).split(" ").filter(Boolean);
      let n = 0;
      rows.forEach((el, i) => { const ok = keys.every((k) => texts[i].includes(k)); el.hidden = !ok; if (ok) n++; });
      out.textContent = keys.length ? (n ? `พบ ${n} จาก ${rows.length}` : "ไม่พบรายการ ลองคำอื่น") : "";
    };
    input.addEventListener("input", run);
    run();
  }

  // ---------- เมนู ----------
  const nav = $("#nav");
  if (IS_ADMIN) {
    nav.insertAdjacentHTML("beforebegin", `<div class="nav-find"><input type="search" id="navFind" placeholder="ค้นหาเมนู" aria-label="ค้นหาเมนู" autocomplete="off"></div>`);
    $("#navFind").addEventListener("input", filterNav);
    $("#navFind").addEventListener("keydown", (e) => { if (e.key === "Enter") nav.querySelector("a:not([hidden])")?.click(); });
  }
  function filterNav() {
    const k = norm($("#navFind").value);
    let group = null, any = false;
    const close = () => { if (group) group.hidden = !any; };
    for (const el of nav.children) {
      if (el.matches(".nav-group")) { close(); group = el; any = false; continue; }
      el.hidden = !!k && !norm(el.textContent).includes(k);
      if (!el.hidden) any = true;
    }
    close();
  }
  const showActive = () => {
    const a = nav.querySelector("a.active");
    if (!a) return;
    const n = nav.getBoundingClientRect(), r = a.getBoundingClientRect();
    if (r.top < n.top + 40 || r.bottom > n.bottom - 40) nav.scrollTop += r.top - n.top - n.height / 2 + r.height / 2;
  };

  // แถบล่างบนมือถือ (หน้าครู): 4 เมนูที่ใช้บ่อย + เมนูทั้งหมด เมนูที่ครูซ่อนไว้จะข้ามไปใช้ตัวถัดไป
  const QUICK = [["admin", "หน้าหลัก"], ["admin/schedule", "ตารางสอน"], ["admin/attendance", "เช็กชื่อ"], ["admin/certificates", "เกียรติบัตร"],
    ["admin/trainings", "อบรม"], ["admin/evidence", "หลักฐาน"], ["admin/documents", "หนังสือ"], ["admin/albums", "อัลบั้ม"]];
  let bar = null;
  function quickBar(route) {
    if (!IS_ADMIN) return;
    if (!bar) {
      bar = document.createElement("nav");
      bar.className = "quick";
      bar.setAttribute("aria-label", "เมนูลัด");
      document.body.append(bar);
      bar.addEventListener("click", (e) => { if (e.target.closest("[data-all]")) $("#menuBtn").click(); });
    }
    const items = QUICK.map(([r, label]) => ({ i: navItem(r), r, label })).filter((x) => x.i).slice(0, 4);
    bar.innerHTML = items.map(({ i, r, label }) => `<a href="${hrefOf(r)}" style="--c:${esc(i.c)}" ${r === route ? 'aria-current="page"' : ""}>${navIcon(i.icon || r)}<span>${label}</span></a>`).join("") +
      `<button type="button" data-all ${items.some((x) => x.r === route) ? "" : 'aria-current="page"'}><svg class="nav-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg><span>เมนู</span></button>`;
  }

  // แถบบนมือถือ: ชื่อหน้าขึ้นเมื่อเลื่อนพ้นหัวข้อแล้ว ไม่ซ้ำกับหัวหน้าเพจ
  let io = null;
  function topTitle() {
    io?.disconnect();
    const band = main.querySelector(".band h1, .pa-hero h1"), t = $("#topbarTitle"), page = t.textContent;
    if (!band || !("IntersectionObserver" in window)) return;
    const site = App.DATA?.profile?.name || page;
    t.textContent = site;
    io = new IntersectionObserver(([en]) => { t.textContent = en.isIntersecting ? site : page; }, { rootMargin: "-56px 0px 0px" });
    io.observe(band);
  }

  const prev = App.afterRender;
  App.afterRender = () => {
    prev?.();
    if (IS_ADMIN) syncPick();
    const { route, q } = parseHash();
    addSearch(route, q);
    quickBar(route);
    if (IS_ADMIN && $("#navFind").value) { $("#navFind").value = ""; filterNav(); }
    queueMicrotask(() => { showActive(); topTitle(); }); // หลัง render ตั้งเมนูที่เลือกและชื่อหน้าเสร็จ
  };
  $("#menuBtn").addEventListener("click", showActive);
})();
