(function () {
  "use strict";

  const LS_KEY = "finder_mvp_v1";
  const THRESHOLD = 100;

  function loadState() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {
      /* ignore */
    }
    return {
      currentUserId: null,
      seen: [],
      matches: [],
      chats: {},
      reports: [],
    };
  }

  function saveState() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(state));
    } catch (e) {
      /* ignore */
    }
  }

  let state = loadState();

  function getCurrentUser() {
    return userById(state.currentUserId);
  }

  function otherUsers() {
    const u = getCurrentUser();
    if (!u) return [];
    return DEMO_USERS.filter(
      (x) => x.id !== u.id && !x.isAdmin
    );
  }

  function queue() {
    const u = getCurrentUser();
    if (!u) return [];
    return otherUsers().filter((p) => !state.seen.includes(p.id));
  }

  // ——— UI refs ———
  const el = {
    viewLogin: document.getElementById("view-login"),
    viewApp: document.getElementById("view-app"),
    viewChat: document.getElementById("view-chat"),
    viewAdmin: document.getElementById("view-admin"),
    email: document.getElementById("email"),
    password: document.getElementById("password"),
    btnLogin: document.getElementById("btn-login"),
    cardStage: document.getElementById("card-stage"),
    discoverEmpty: document.getElementById("discover-empty"),
    discoverActions: document.getElementById("discover-actions"),
    btnPass: document.getElementById("btn-pass"),
    btnLike: document.getElementById("btn-like"),
    btnOpenReport: document.getElementById("btn-open-report"),
    panelDiscover: document.getElementById("panel-discover"),
    panelChats: document.getElementById("panel-chats"),
    panelProfile: document.getElementById("panel-profile"),
    chatsList: document.getElementById("chats-list"),
    chatsEmpty: document.getElementById("chats-empty"),
    profileHero: document.getElementById("profile-hero"),
    btnLogout: document.getElementById("btn-logout"),
    btnAdmin: document.getElementById("btn-admin"),
    adminBadge: document.getElementById("admin-badge"),
    appHeaderTitle: document.getElementById("app-header-title"),
    navItems: document.querySelectorAll(".nav-item"),
    chatBack: document.getElementById("chat-back"),
    chatMessages: document.getElementById("chat-messages"),
    chatForm: document.getElementById("chat-form"),
    chatInput: document.getElementById("chat-input"),
    panelHeaderTitle: document.getElementById("panel-header-title"),
    reportModal: document.getElementById("report-modal"),
    reportReason: document.getElementById("report-reason"),
    reportDetails: document.getElementById("report-details"),
    reportCancel: document.getElementById("report-cancel"),
    reportSubmit: document.getElementById("report-submit"),
    adminBack: document.getElementById("admin-back"),
    adminList: document.getElementById("admin-list"),
    toast: document.getElementById("toast"),
  };

  let activeChatWithId = null;
  let pointerActive = null;
  let topCard = null;
  let reportTargetId = null;

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add("is-visible");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.toast.classList.remove("is-visible"), 2600);
  }

  function showView(name) {
    el.viewLogin.classList.toggle("is-active", name === "login");
    el.viewLogin.hidden = name !== "login";
    el.viewApp.classList.toggle("is-active", name === "app");
    el.viewApp.hidden = name !== "app";
    el.viewChat.classList.toggle("is-active", name === "chat");
    el.viewChat.hidden = name !== "chat";
    el.viewAdmin.classList.toggle("is-active", name === "admin");
    el.viewAdmin.hidden = name !== "admin";
  }

  function setPanel(name) {
    const map = { discover: el.panelDiscover, chats: el.panelChats, profile: el.panelProfile };
    Object.keys(map).forEach((k) => {
      const on = k === name;
      map[k].hidden = !on;
    });
    el.navItems.forEach((b) => {
      b.classList.toggle("is-active", b.getAttribute("data-panel") === name);
      b.setAttribute("aria-current", b.getAttribute("data-panel") === name ? "page" : "false");
    });
    el.appHeaderTitle.textContent =
      name === "discover" ? "Finder" : name === "chats" ? "Chats" : "You";
  }

  function initSeedChats() {
    const me = state.currentUserId;
    if (!me) return;
    for (const mid of state.matches) {
      if (!state.chats[mid]) {
        if (SEED_CHATS[mid]) {
          state.chats[mid] = SEED_CHATS[mid].map((m) => ({
            from: m.from === "me" ? me : mid,
            text: m.text,
            ts: Date.now() - 3600000 + Math.random() * 1000,
          }));
        } else {
          state.chats[mid] = [];
        }
      }
    }
  }

  function ensureUser(email) {
    const e = (email || "").trim().toLowerCase();
    const u = DEMO_USERS.find((x) => x.email.toLowerCase() === e);
    return u || null;
  }

  function loginWithEmail(email) {
    const u = ensureUser(email);
    if (!u) {
      showToast("Unknown demo account. Use prefilled or quick buttons.");
      return;
    }
    state.currentUserId = u.id;
    initSeedChats();
    saveState();
    showView("app");
    setPanel("discover");
    renderProfile();
    renderDiscover();
    renderChats();
    updateAdminButton();
  }

  function logout() {
    state.currentUserId = null;
    saveState();
    showView("login");
  }

  function addMatch(userId) {
    if (state.matches.includes(userId)) return;
    state.matches.push(userId);
    if (!state.chats[userId]) {
      state.chats[userId] = SEED_CHATS[userId] ? copySeed(userId) : [];
    }
    saveState();
  }

  function copySeed(mid) {
    const me = state.currentUserId;
    return SEED_CHATS[mid].map((m) => ({
      from: m.from === "me" ? me : mid,
      text: m.text,
      ts: Date.now(),
    }));
  }

  function finishSwipe(liked) {
    const q = queue();
    if (q.length === 0) return;
    const person = q[0];
    state.seen.push(person.id);
    if (liked) {
      addMatch(person.id);
      showToast("It’s a match! Say hi in Chats.");
    }
    saveState();
    topCard = null;
    renderDiscover();
    renderChats();
  }

  function makeCard(p, isNext) {
    const div = document.createElement("div");
    div.className = "card stack-top" + (isNext ? " stack-next" : "");
    div.dataset.id = p.id;
    div.innerHTML = `
      <div class="card-badge" aria-hidden="true">
        <span class="nope">NOPE</span>
        <span class="like">LIKE</span>
      </div>
      <div class="card-inner">
        <div class="card-emoji" aria-hidden="true">${p.emoji}</div>
        <div class="card-meta">
          <h2 class="card-name">${escapeHtml(p.name)} <span style="font-weight:600;opacity:0.85">${p.age || ""}</span></h2>
          <p class="card-bio">${escapeHtml(p.bio || "")}</p>
        </div>
      </div>
    `;
    return div;
  }

  function escapeHtml(s) {
    const d = document.createElement("div");
    d.textContent = s;
    return d.innerHTML;
  }

  function renderDiscover() {
    const q = queue();
    el.discoverEmpty.hidden = q.length > 0;
    el.discoverActions.hidden = q.length === 0;
    if (!el.discoverEmpty) return;

    const existing = el.cardStage.querySelectorAll(".card");
    existing.forEach((n) => n.remove());

    if (q.length === 0) {
      return;
    }

    if (q[1]) el.cardStage.appendChild(makeCard(q[1], true));
    if (q[0]) {
      const c = makeCard(q[0], false);
      el.cardStage.insertBefore(c, el.cardStage.firstChild);
      topCard = c;
      bindCardDrag(c);
    }
    reportTargetId = q[0] ? q[0].id : null;
  }

  function updateBadges() {
    const n = state.reports.length;
    if (el.adminBadge) {
      el.adminBadge.textContent = String(n);
      el.adminBadge.hidden = n === 0;
    }
  }

  function updateAdminButton() {
    const u = getCurrentUser();
    const isAdmin = u && u.isAdmin;
    if (el.btnAdmin) {
      el.btnAdmin.hidden = !isAdmin;
      if (isAdmin) {
        el.btnAdmin.querySelector(".badge-count");
        updateBadges();
      }
    }
  }

  function bindCardDrag(card) {
    let startX = 0;
    let startY = 0;
    let curX = 0;
    let curY = 0;

    function onDown(e) {
      const t = e.touches ? e.touches[0] : e;
      pointerActive = true;
      startX = t.clientX;
      startY = t.clientY;
      curX = 0;
      curY = 0;
    }

    function onMove(e) {
      if (!pointerActive) return;
      e.preventDefault();
      const t = e.touches ? e.touches[0] : e;
      curX = t.clientX - startX;
      curY = t.clientY - startY;
      const rot = curX * 0.04;
      card.style.transform = `translate(${curX}px, ${curY}px) rotate(${rot}deg)`;
      const nope = card.querySelector(".nope");
      const like = card.querySelector(".like");
      if (nope && like) {
        const showN = curX < -40;
        const showL = curX > 40;
        nope.classList.toggle("show", showN);
        like.classList.toggle("show", showL);
        card.classList.toggle("nope-tint", showN);
        card.classList.toggle("like-tint", showL);
      }
    }

    function off() {
      card.removeEventListener("mousedown", onDown);
      card.removeEventListener("touchstart", onDown, { passive: false });
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onUp);
    }

    function onUp() {
      if (!pointerActive) return;
      pointerActive = false;
      if (curX < -THRESHOLD) {
        animateExit(card, -1, () => finishSwipe(false), curY);
        off();
        return;
      }
      if (curX > THRESHOLD) {
        animateExit(card, 1, () => finishSwipe(true), curY);
        off();
        return;
      }
      card.style.transition = "transform 0.25s cubic-bezier(0.2,0.8,0.2,1)";
      card.style.transform = "translate(0,0) rotate(0deg)";
      const nope = card.querySelector(".nope");
      const like = card.querySelector(".like");
      if (nope) nope.classList.remove("show");
      if (like) like.classList.remove("show");
      card.classList.remove("nope-tint", "like-tint");
      setTimeout(() => {
        card.style.transition = "";
      }, 260);
    }

    card.addEventListener("mousedown", onDown);
    card.addEventListener("touchstart", onDown, { passive: true });
    window.addEventListener("mousemove", onMove, { passive: false });
    window.addEventListener("mouseup", onUp);
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("touchend", onUp);
  }

  function animateExit(card, dir, done, yOff) {
    const w = window.innerWidth;
    const x = dir * (w + 80);
    const y = typeof yOff === "number" ? yOff : 0;
    card.style.transition = "transform 0.32s cubic-bezier(0.4, 0, 0.2, 1)";
    card.style.transform = `translate(${x}px, ${y * 0.2}px) rotate(${dir * 20}deg)`;
    setTimeout(() => {
      if (card.parentNode) card.remove();
      if (typeof done === "function") done();
    }, 300);
  }

  el.btnPass.addEventListener("click", () => {
    if (!topCard) return;
    const card = topCard;
    topCard = null;
    animateExit(card, -1, () => finishSwipe(false), 0);
  });

  el.btnLike.addEventListener("click", () => {
    if (!topCard) return;
    const card = topCard;
    topCard = null;
    animateExit(card, 1, () => finishSwipe(true), 0);
  });

  el.btnOpenReport.addEventListener("click", () => {
    if (!reportTargetId) {
      showToast("No one to report.");
      return;
    }
    el.reportModal.hidden = false;
    requestAnimationFrame(() => {
      el.reportModal.classList.add("is-open");
    });
  });

  function closeReportModal() {
    el.reportModal.classList.remove("is-open");
    setTimeout(() => {
      el.reportModal.hidden = true;
      el.reportDetails.value = "";
    }, 280);
  }

  el.reportCancel.addEventListener("click", closeReportModal);
  el.reportModal.addEventListener("click", (e) => {
    if (e.target === el.reportModal) closeReportModal();
  });
  el.reportSubmit.addEventListener("click", () => {
    if (!reportTargetId) return;
    const me = getCurrentUser();
    const reported = userById(reportTargetId);
    state.reports.push({
      id: "r" + Date.now(),
      targetId: reportTargetId,
      targetName: reported ? reported.name : reportTargetId,
      reason: el.reportReason.value,
      details: (el.reportDetails.value || "").trim(),
      reporterId: me ? me.id : "unknown",
      at: new Date().toISOString(),
    });
    saveState();
    showToast("Thanks — we’ll review this report.");
    closeReportModal();
    updateBadges();
  });

  function renderChats() {
    const me = getCurrentUser();
    el.chatsList.innerHTML = "";
    if (!me || !state.matches.length) {
      el.chatsEmpty.hidden = false;
      return;
    }
    el.chatsEmpty.hidden = true;
    state.matches.forEach((mid) => {
      const u = userById(mid);
      if (!u) return;
      const last = (state.chats[mid] && state.chats[mid].length
        ? state.chats[mid][state.chats[mid].length - 1]
        : null);
      const preview = last ? last.text : "Say hello!";
      const row = document.createElement("div");
      row.className = "match-row";
      row.innerHTML = `
        <div class="match-emoji" aria-hidden="true">${u.emoji}</div>
        <div class="match-text">
          <h3>${escapeHtml(u.name)}</h3>
          <p>${escapeHtml(preview.slice(0, 48))}${preview.length > 48 ? "…" : ""}</p>
        </div>
      `;
      row.addEventListener("click", () => openChat(mid));
      el.chatsList.appendChild(row);
    });
  }

  function openChat(otherId) {
    activeChatWithId = otherId;
    const u = userById(otherId);
    el.panelHeaderTitle.textContent = u ? u.name : "Chat";
    showView("chat");
    renderChatMessages();
    setTimeout(() => el.chatInput.focus(), 200);
  }

  function renderChatMessages() {
    if (!activeChatWithId) return;
    const me = state.currentUserId;
    const other = activeChatWithId;
    if (!state.chats[other]) state.chats[other] = [];
    const list = state.chats[other].slice().sort((a, b) => a.ts - b.ts);
    el.chatMessages.innerHTML = "";
    list.forEach((m) => {
      const mine = m.from === me;
      const b = document.createElement("div");
      b.className = "bubble " + (mine ? "me" : "them");
      b.textContent = m.text;
      el.chatMessages.appendChild(b);
    });
    el.chatMessages.scrollTop = el.chatMessages.scrollHeight;
  }

  el.chatBack.addEventListener("click", () => {
    activeChatWithId = null;
    showView("app");
    setPanel("chats");
    renderChats();
  });

  el.chatForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = (el.chatInput.value || "").trim();
    if (!text || !activeChatWithId) return;
    const me = state.currentUserId;
    if (!state.chats[activeChatWithId]) state.chats[activeChatWithId] = [];
    state.chats[activeChatWithId].push({
      from: me,
      text,
      ts: Date.now(),
    });
    el.chatInput.value = "";
    saveState();
    renderChatMessages();
    renderChats();
  });

  function renderProfile() {
    const u = getCurrentUser();
    if (!u) return;
    el.profileHero.innerHTML = `
      <div class="profile-emoji" aria-hidden="true">${u.emoji}</div>
      <h2>${escapeHtml(u.name)}${u.age ? `, ${u.age}` : ""}</h2>
      <div class="email">${escapeHtml(u.email)}</div>
      <p class="bio">${escapeHtml(u.bio || "")}</p>
    `;
  }

  el.btnAdmin.addEventListener("click", () => {
    renderAdmin();
    showView("admin");
  });

  el.adminBack.addEventListener("click", () => {
    showView("app");
    setPanel("profile");
  });

  function renderAdmin() {
    el.adminList.innerHTML = "";
    if (!state.reports.length) {
      el.adminList.innerHTML = "<p class=\"empty-hint\">No reports yet.</p>";
      return;
    }
    const sorted = state.reports.slice().reverse();
    sorted.forEach((r) => {
      const row = document.createElement("div");
      row.className = "report-item";
      const rep = userById(r.reporterId);
      row.innerHTML = `
        <strong>${escapeHtml(r.targetName)}</strong> — ${escapeHtml(r.reason)}<br/>
        ${r.details ? escapeHtml(r.details) + "<br/>" : ""}
        <div class="meta">From ${rep ? escapeHtml(rep.name) : "Unknown"} · ${new Date(r.at).toLocaleString()}</div>
      `;
      el.adminList.appendChild(row);
    });
  }

  el.btnLogout.addEventListener("click", () => {
    if (confirm("Log out?")) logout();
  });

  el.btnLogin.addEventListener("click", () => {
    loginWithEmail(el.email.value);
  });

  document.querySelectorAll("[data-quick]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const em = btn.getAttribute("data-quick");
      if (em) {
        el.email.value = em;
        el.password.value = "demo1234";
        loginWithEmail(em);
      }
    });
  });

  el.navItems.forEach((b) => {
    b.addEventListener("click", () => {
      const p = b.getAttribute("data-panel");
      if (p) setPanel(p);
    });
  });

  // Restore session
  if (state.currentUserId && userById(state.currentUserId)) {
    initSeedChats();
    showView("app");
    setPanel("discover");
    renderProfile();
    renderDiscover();
    renderChats();
    updateAdminButton();
  } else {
    showView("login");
  }
})();
