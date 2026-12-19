import {
  STATUS_META,
  buildDatasetForState,
  classifyItem,
  computeClientHealth,
  computeSummary,
  filterItems,
  formatShortDate,
  groupItems,
} from "./triage.js";

const INITIAL_GROUP_RENDER_LIMIT = 25;

const state = {
  today: "",
  rawItems: [],
  people: [],
  peopleMap: new Map(),
  clientsMeta: [],
  dataMode: "normal", // normal | empty | overloaded
  groupBy: "urgency", // urgency | client | owner
  filters: {
    quick: "all", // all | action_now | due_today | client_review | active
    phase: "all", // all | shoots | post | deliveries
    client: "all",
    status: "all",
    priority: "all",
    owner: "all",
    search: "",
  },
  collapsedGroups: new Set(),
  expandedGroupLimits: new Set(),
  userToggledGroups: new Set(),
  selectedItemId: null,
};

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[c]);
}

function initTheme() {
  const saved = localStorage.getItem("wyrd-theme");
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const theme = saved || (prefersDark ? "dark" : "light");
  applyTheme(theme);
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem("wyrd-theme", theme);
  const label = document.getElementById("theme-label");
  const icon = document.getElementById("theme-icon");
  const mobileBtn = document.getElementById("theme-toggle-mobile");
  if (label) label.textContent = theme === "dark" ? "Light mode" : "Dark mode";
  if (icon) icon.textContent = theme === "dark" ? "☀" : "◐";
  if (mobileBtn) mobileBtn.textContent = theme === "dark" ? "☀ Light" : "◐ Dark";
}

function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme") || "light";
  applyTheme(current === "dark" ? "light" : "dark");
}

function getClassifiedItems() {
  const dataset = buildDatasetForState(state.rawItems, state.dataMode);
  return dataset.map((item) => classifyItem(item, state.today));
}

function hasActiveFilters() {
  const f = state.filters;
  return (
    f.quick !== "all" ||
    f.phase !== "all" ||
    f.client !== "all" ||
    f.status !== "all" ||
    f.priority !== "all" ||
    f.owner !== "all" ||
    f.search.trim() !== ""
  );
}

function clearAllFilters() {
  state.filters = {
    quick: "all",
    phase: "all",
    client: "all",
    status: "all",
    priority: "all",
    owner: "all",
    search: "",
  };
  document.getElementById("search-input").value = "";
  document.getElementById("status-filter").value = "all";
  document.getElementById("priority-filter").value = "all";
  document.getElementById("owner-filter").value = "all";
  render();
}

/** Sidebar entries (phase, client, owner) are mutually exclusive scopes: clear all three. */
function resetSidebarScope() {
  state.filters.phase = "all";
  state.filters.client = "all";
  state.filters.owner = "all";
  const ownerSelect = document.getElementById("owner-filter");
  if (ownerSelect) ownerSelect.value = "all";
}

function renderSidebar(classified) {
  const phaseCounts = {
    all: classified.length,
    shoots: classified.filter((i) => i.phase === "shoots").length,
    post: classified.filter((i) => i.phase === "post").length,
    deliveries: classified.filter((i) => i.phase === "deliveries").length,
  };

  const phaseDefs = [
    { key: "all", label: "All work" },
    { key: "shoots", label: "Shoots & prep" },
    { key: "post", label: "Post-production" },
    { key: "deliveries", label: "Deliveries" },
  ];

  document.getElementById("phase-links").innerHTML = phaseDefs
    .map((p) => {
      const isAllScope = state.filters.client === "all" && state.filters.owner === "all";
      const active = state.filters.phase === p.key && (p.key !== "all" || isAllScope) ? "is-active" : "";
      return `
        <button type="button" class="nav-btn ${active}" data-nav-phase="${p.key}" aria-pressed="${active ? "true" : "false"}">
          <span class="nav-btn-main">${escapeHtml(p.label)}</span>
          <span class="nav-count" title="${phaseCounts[p.key]} jobs" aria-label="${phaseCounts[p.key]} jobs">${phaseCounts[p.key]}</span>
        </button>`;
    })
    .join("");

  const clients = computeClientHealth(classified, state.clientsMeta);
  document.getElementById("client-links").innerHTML = clients
    .map((c) => {
      const active = state.filters.client === c.name ? "is-active" : "";
      const dotClass = c.overdue > 0 ? "is-danger" : c.blocked > 0 ? "is-warning" : "";
      const badge =
        c.attention > 0
          ? `<span class="nav-risk" title="${c.attention} late or blocked" aria-label="${c.attention} late or blocked"><span aria-hidden="true">⚠ </span>${c.attention}</span>`
          : `<span class="nav-count" title="${c.active} active jobs" aria-label="${c.active} active jobs">${c.active}</span>`;
      return `
        <button type="button" class="nav-btn ${active}" data-nav-client="${escapeHtml(c.name)}" aria-pressed="${active ? "true" : "false"}">
          <span class="nav-btn-main">
            <span class="dot ${dotClass}" aria-hidden="true"></span>
            <span>${escapeHtml(c.name)}</span>
          </span>
          ${badge}
        </button>`;
    })
    .join("");

  document.getElementById("owner-links").innerHTML = state.people
    .map((person) => {
      const activeCount = classified.filter((i) => !i.isDone && i.owners.includes(person.initials)).length;
      const active = state.filters.owner === person.initials ? "is-active" : "";
      return `
        <button type="button" class="nav-btn ${active}" data-nav-owner="${escapeHtml(person.initials)}" aria-pressed="${active ? "true" : "false"}">
          <span class="nav-btn-main">${escapeHtml(person.name)}</span>
          <span class="nav-count" title="${activeCount} active jobs" aria-label="${activeCount} active jobs">${activeCount}</span>
        </button>`;
    })
    .join("");
}

function renderTriageStrip(summary) {
  const isEmpty = summary.total === 0;
  const cards = [
    {
      key: "action_now",
      label: "Needs action now",
      value: summary.actionNow,
      sub: isEmpty ? "No items" : `${summary.overdue} late · ${summary.blocked} blocked`,
      tone: "tone-danger",
    },
    {
      key: "due_today",
      label: "Due today",
      value: summary.dueToday,
      sub: isEmpty ? "No items" : `Due ${formatShortDate(state.today)}`,
      tone: "tone-warning",
    },
    {
      key: "client_review",
      label: "Client review",
      value: summary.clientReview,
      sub: isEmpty ? "No items" : "Waiting on client sign-off",
      tone: "tone-review",
    },
    {
      key: "active",
      label: "Active queue",
      value: summary.active,
      sub: isEmpty ? "0 done" : `${summary.done} done collapsed`,
      tone: "tone-neutral",
    },
  ];

  document.getElementById("triage-strip").innerHTML = cards
    .map((c) => {
      const active = state.filters.quick === c.key;
      return `
        <button
          type="button"
          class="kpi-card ${c.tone} ${active ? "is-active" : ""}"
          data-quick="${c.key}"
          aria-pressed="${active ? "true" : "false"}"
        >
          <span class="kpi-label">${escapeHtml(c.label)}</span>
          <span class="kpi-value">${c.value}</span>
          <span class="kpi-sub">${escapeHtml(c.sub)}</span>
        </button>`;
    })
    .join("");
}

function renderClientHealth(classified) {
  const section = document.querySelector(".client-health");
  const toolbar = document.querySelector(".toolbar");
  if (classified.length === 0) {
    section.hidden = true;
    toolbar.hidden = true;
    return;
  }
  section.hidden = false;
  toolbar.hidden = false;

  const clients = computeClientHealth(classified, state.clientsMeta);
  document.getElementById("client-health-pills").innerHTML = clients
    .map((c) => {
      const active = state.filters.client === c.name;
      const dotClass = c.overdue > 0 ? "is-danger" : c.blocked > 0 ? "is-warning" : "";
      const riskParts = [];
      if (c.overdue > 0) riskParts.push(`${c.overdue} late`);
      if (c.blocked > 0) riskParts.push(`${c.blocked} blocked`);
      const riskText = riskParts.length > 0 ? riskParts.join(" · ") : c.dueToday > 0 ? `${c.dueToday} due today` : "All on track";

      return `
        <button
          type="button"
          class="client-pill ${active ? "is-active" : ""}"
          data-client-pill="${escapeHtml(c.name)}"
          aria-pressed="${active ? "true" : "false"}"
        >
          <span class="client-pill-top">
            <span class="dot ${dotClass}" aria-hidden="true"></span>
            <span class="client-pill-name">${escapeHtml(c.name)}</span>
          </span>
          <span class="client-pill-meta ${riskParts.length > 0 ? "has-risk" : ""}">
            ${escapeHtml(riskText)} · ${c.active} active
          </span>
        </button>`;
    })
    .join("");
}

function renderOwnerAvatars(initialsList) {
  return initialsList
    .map((init) => {
      const person = state.peopleMap.get(init);
      const title = person ? `${person.name} (${person.role})` : init;
      return `<span class="avatar-chip" title="${escapeHtml(title)}">${escapeHtml(init)}</span>`;
    })
    .join("");
}

function renderStatusBadge(status) {
  const label = STATUS_META[status]?.label || status;
  const icon = status === "blocked" ? "⊘ " : status === "done" ? "✓ " : "";
  return `<span class="status-badge ${escapeHtml(status)}">${icon}${escapeHtml(label)}</span>`;
}

function renderItemRow(item) {
  const urgencyClass = item.isDone
    ? "is-done"
    : item.isOverdue
      ? "urgency-overdue"
      : item.isBlocked
        ? "urgency-blocked"
        : item.isDueToday
          ? "urgency-today"
          : "";

  const ownerNames = item.owners
    .map((init) => state.peopleMap.get(init)?.name || init)
    .join(", ");

  return `
    <button type="button" class="work-row ${urgencyClass}" data-item-id="${escapeHtml(item.id)}">
      <div class="row-primary">
        <div class="row-title-line">
          <span class="row-id">${escapeHtml(item.id)}</span>
          <span class="row-title">${escapeHtml(item.title)}</span>
        </div>
        <div class="row-meta-sub">${escapeHtml(item.client)} · ${escapeHtml(ownerNames)}</div>
      </div>
      ${renderStatusBadge(item.status)}
      <span class="priority-badge ${escapeHtml(item.priority)}">${escapeHtml(item.priority)}</span>
      <span class="owners-cell">${renderOwnerAvatars(item.owners)}</span>
      <span class="due-pill ${escapeHtml(item.dueCue.tone)}">${escapeHtml(item.dueCue.text)}</span>
    </button>`;
}

function renderGroups(classified, filtered) {
  const container = document.getElementById("work-groups");

  if (classified.length === 0) {
    container.innerHTML = `
      <div class="empty-card">
        <h2>No work items in the tracker</h2>
        <p>Everything is clear — there are currently 0 jobs scheduled across clients.</p>
        <button type="button" class="primary-btn" id="restore-normal-btn">Load normal 50-item dataset</button>
      </div>`;
    return;
  }

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-card">
        <h2>No matching jobs</h2>
        <p>No items match your active search or filters. Clear filters to return to the morning triage view.</p>
        <button type="button" class="primary-btn" id="empty-clear-btn">Clear all filters</button>
      </div>`;
    return;
  }

  const isOverloaded = state.dataMode === "overloaded";
  const groups = groupItems(filtered, state.groupBy, state.peopleMap, isOverloaded);
  const filtering = hasActiveFilters();

  container.innerHTML = groups
    .map((group) => {
      const userSet = state.userToggledGroups.has(group.key);
      const isCollapsed = userSet
        ? state.collapsedGroups.has(group.key)
        : filtering
          ? group.key === "done"
          : group.defaultCollapsed;

      const expandedAll = state.expandedGroupLimits.has(group.key);
      const visibleItems =
        !expandedAll && group.items.length > INITIAL_GROUP_RENDER_LIMIT
          ? group.items.slice(0, INITIAL_GROUP_RENDER_LIMIT)
          : group.items;

      const showMoreHtml =
        !expandedAll && group.items.length > INITIAL_GROUP_RENDER_LIMIT
          ? `
            <div class="show-more-row">
              <span class="mini-hint">Showing ${INITIAL_GROUP_RENDER_LIMIT} of ${group.items.length} items</span>
              <button type="button" class="text-btn" data-show-more="${escapeHtml(group.key)}">
                Show all ${group.items.length} items
              </button>
            </div>`
          : "";

      return `
        <section class="work-group tone-${escapeHtml(group.tone)} ${isCollapsed ? "is-collapsed" : ""}" data-group-key="${escapeHtml(group.key)}">
          <button
            type="button"
            class="group-header"
            data-toggle-group="${escapeHtml(group.key)}"
            aria-expanded="${isCollapsed ? "false" : "true"}"
          >
            <div class="group-title-wrap">
              <span class="group-title">${escapeHtml(group.title)}</span>
              <span class="group-count">${group.items.length}</span>
              <span class="group-sub">${escapeHtml(group.subtitle)}</span>
            </div>
            <span class="group-chevron" aria-hidden="true">▾</span>
          </button>
          <div class="group-body">
            ${visibleItems.map(renderItemRow).join("")}
            ${showMoreHtml}
          </div>
        </section>`;
    })
    .join("");
}

function openDrawer(itemId) {
  const classified = getClassifiedItems();
  const item = classified.find((i) => i.id === itemId);
  if (!item) return;

  if (document.getElementById("detail-drawer").hidden) lastFocusedBeforeDrawer = document.activeElement;
  state.selectedItemId = itemId;
  document.getElementById("drawer-id").textContent = item.id;
  document.getElementById("drawer-title").textContent = item.title;
  document.getElementById("drawer-badges").innerHTML = `
    ${renderStatusBadge(item.status)}
    <span class="priority-badge ${escapeHtml(item.priority)}">${escapeHtml(item.priority)} priority</span>
    <span class="due-pill ${escapeHtml(item.dueCue.tone)}">${escapeHtml(item.dueCue.text)}</span>
  `;

  document.getElementById("drawer-meta").innerHTML = `
    <dt>Client</dt><dd>${escapeHtml(item.client)}</dd>
    <dt>Brand</dt><dd>${escapeHtml(item.brand)}</dd>
    <dt>Work type</dt><dd>${escapeHtml(item.type)}</dd>
    <dt>Due date</dt><dd>${escapeHtml(item.due)} (${escapeHtml(item.dueCue.text)})</dd>
  `;

  document.getElementById("drawer-owners").innerHTML = `
    <div class="mini-label">Assigned team (${item.owners.length})</div>
    <div class="drawer-owners-list">
      ${item.owners
        .map((init) => {
          const person = state.peopleMap.get(init);
          return `
            <div class="owner-card">
              <span class="avatar-chip">${escapeHtml(init)}</span>
              <div>
                <div class="owner-name">${escapeHtml(person ? person.name : init)}</div>
                <div class="owner-role">${escapeHtml(person ? person.role : "Team member")}</div>
              </div>
            </div>`;
        })
        .join("")}
    </div>
  `;

  document.getElementById("drawer-backdrop").hidden = false;
  document.getElementById("detail-drawer").hidden = false;
  document.body.classList.add("no-scroll");
  document.getElementById("drawer-close").focus();
}

let lastFocusedBeforeDrawer = null;

function closeDrawer() {
  const itemId = state.selectedItemId;
  state.selectedItemId = null;
  document.getElementById("drawer-backdrop").hidden = true;
  document.getElementById("detail-drawer").hidden = true;
  document.body.classList.remove("no-scroll");
  // Return focus to the row that opened the drawer (rows re-render, so look it up by id).
  const row = itemId && document.querySelector(`[data-item-id="${CSS.escape(itemId)}"]`);
  const target = row || lastFocusedBeforeDrawer;
  if (target && typeof target.focus === "function") target.focus();
}

/** Keep Tab focus inside the open drawer. */
function trapDrawerFocus(e) {
  const drawer = document.getElementById("detail-drawer");
  if (drawer.hidden || e.key !== "Tab") return;
  const focusable = drawer.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
  if (focusable.length === 0) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (!drawer.contains(document.activeElement)) {
    e.preventDefault();
    first.focus();
  } else if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
}

function setMobileSidebarOpen(open) {
  document.getElementById("sidebar").classList.toggle("is-open", open);
  document.getElementById("mobile-backdrop").hidden = !open;
}

function populateOwnerSelect() {
  const select = document.getElementById("owner-filter");
  select.innerHTML =
    `<option value="all">All owners</option>` +
    state.people
      .map((p) => `<option value="${escapeHtml(p.initials)}">${escapeHtml(p.name)} (${escapeHtml(p.initials)})</option>`)
      .join("");
}

function render() {
  const classified = getClassifiedItems();
  const summary = computeSummary(classified);
  const filtered = filterItems(classified, state.filters, state.peopleMap);

  document.getElementById("eyebrow").textContent = `Production · Today ${formatShortDate(state.today)}`;
  document.getElementById("subtitle").textContent =
    classified.length === 0
      ? "0 items scheduled"
      : `${summary.actionNow} need action (${summary.overdue} late, ${summary.blocked} blocked) · ${summary.dueToday} due today · ${summary.total} total`;

  renderSidebar(classified);
  renderTriageStrip(summary);
  renderClientHealth(classified);
  renderGroups(classified, filtered);

  document.getElementById("results-count").textContent = `Showing ${filtered.length} of ${classified.length}`;
  document.getElementById("reset-filters").hidden = !hasActiveFilters();

  // Sync select controls if changed via sidebar/cards
  document.getElementById("owner-filter").value = state.filters.owner;
  document.getElementById("status-filter").value = state.filters.status;
  document.getElementById("priority-filter").value = state.filters.priority;

  document.querySelectorAll("[data-state]").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.state === state.dataMode);
  });
  document.querySelectorAll("[data-group]").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.group === state.groupBy);
  });
}

function bindEvents() {
  document.getElementById("theme-toggle").addEventListener("click", toggleTheme);
  document.getElementById("theme-toggle-mobile").addEventListener("click", toggleTheme);

  document.getElementById("menu-open").addEventListener("click", () => setMobileSidebarOpen(true));
  document.getElementById("sidebar-close").addEventListener("click", () => setMobileSidebarOpen(false));
  document.getElementById("mobile-backdrop").addEventListener("click", () => setMobileSidebarOpen(false));

  document.getElementById("drawer-close").addEventListener("click", closeDrawer);
  document.getElementById("drawer-backdrop").addEventListener("click", closeDrawer);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!document.getElementById("detail-drawer").hidden) closeDrawer();
      setMobileSidebarOpen(false);
    }
    trapDrawerFocus(e);
  });

  // Phones: filter dropdowns and grouping sit behind a "Filters" button so the job list stays in view.
  document.getElementById("filters-toggle").addEventListener("click", (e) => {
    const open = document.getElementById("toolbar").classList.toggle("is-filters-open");
    e.currentTarget.setAttribute("aria-expanded", String(open));
  });

  document.getElementById("search-input").addEventListener("input", (e) => {
    state.filters.search = e.target.value;
    render();
  });

  document.getElementById("status-filter").addEventListener("change", (e) => {
    state.filters.status = e.target.value;
    render();
  });

  document.getElementById("priority-filter").addEventListener("change", (e) => {
    state.filters.priority = e.target.value;
    render();
  });

  document.getElementById("owner-filter").addEventListener("change", (e) => {
    state.filters.owner = e.target.value;
    render();
  });

  document.getElementById("reset-filters").addEventListener("click", clearAllFilters);

  document.getElementById("toggle-all-groups").addEventListener("click", (e) => {
    const groups = [...document.querySelectorAll(".work-group")];
    const anyOpen = groups.some((g) => !g.classList.contains("is-collapsed"));
    for (const g of groups) {
      const key = g.dataset.groupKey;
      state.userToggledGroups.add(key);
      if (anyOpen) {
        state.collapsedGroups.add(key);
      } else {
        state.collapsedGroups.delete(key);
      }
    }
    e.currentTarget.textContent = anyOpen ? "Expand all" : "Collapse all";
    render();
  });

  // Delegated click handlers
  document.addEventListener("click", (e) => {
    const stateBtn = e.target.closest("[data-state]");
    if (stateBtn) {
      state.dataMode = stateBtn.dataset.state;
      state.userToggledGroups.clear();
      state.collapsedGroups.clear();
      state.expandedGroupLimits.clear();
      render();
      return;
    }

    const groupBtn = e.target.closest("[data-group]");
    if (groupBtn) {
      state.groupBy = groupBtn.dataset.group;
      state.userToggledGroups.clear();
      state.collapsedGroups.clear();
      render();
      return;
    }

    const quickBtn = e.target.closest("[data-quick]");
    if (quickBtn) {
      const val = quickBtn.dataset.quick;
      state.filters.quick = state.filters.quick === val ? "all" : val;
      render();
      return;
    }

    const clientPill = e.target.closest("[data-client-pill], [data-nav-client]");
    if (clientPill) {
      const client = clientPill.dataset.clientPill || clientPill.dataset.navClient;
      // Sidebar items are single-select navigation: picking a client replaces any phase/owner scope.
      if (clientPill.dataset.navClient) resetSidebarScope();
      state.filters.client = state.filters.client === client ? "all" : client;
      setMobileSidebarOpen(false);
      render();
      return;
    }

    const phaseBtn = e.target.closest("[data-nav-phase]");
    if (phaseBtn) {
      if (phaseBtn.dataset.navPhase === "all") {
        // "All work" means everything: clear phase, client and owner scope too.
        resetSidebarScope();
      } else {
        resetSidebarScope();
        state.filters.phase = phaseBtn.dataset.navPhase;
      }
      setMobileSidebarOpen(false);
      render();
      return;
    }

    const ownerBtn = e.target.closest("[data-nav-owner]");
    if (ownerBtn) {
      const init = ownerBtn.dataset.navOwner;
      const wasActive = state.filters.owner === init;
      resetSidebarScope();
      state.filters.owner = wasActive ? "all" : init;
      document.getElementById("owner-filter").value = state.filters.owner;
      setMobileSidebarOpen(false);
      render();
      return;
    }

    const toggleGroupBtn = e.target.closest("[data-toggle-group]");
    if (toggleGroupBtn) {
      const key = toggleGroupBtn.dataset.toggleGroup;
      const groupEl = toggleGroupBtn.closest(".work-group");
      const currentlyCollapsed = groupEl.classList.contains("is-collapsed");
      state.userToggledGroups.add(key);
      if (currentlyCollapsed) {
        state.collapsedGroups.delete(key);
      } else {
        state.collapsedGroups.add(key);
      }
      render();
      return;
    }

    const showMoreBtn = e.target.closest("[data-show-more]");
    if (showMoreBtn) {
      state.expandedGroupLimits.add(showMoreBtn.dataset.showMore);
      render();
      return;
    }

    const rowBtn = e.target.closest("[data-item-id]");
    if (rowBtn) {
      openDrawer(rowBtn.dataset.itemId);
      return;
    }

    if (e.target.id === "empty-clear-btn") {
      clearAllFilters();
      return;
    }

    if (e.target.id === "restore-normal-btn") {
      state.dataMode = "normal";
      render();
    }
  });
}

async function main() {
  initTheme();
  const [workRes, peopleRes] = await Promise.all([
    fetch("data/work-items.json"),
    fetch("data/people-and-clients.json"),
  ]);
  const workData = await workRes.json();
  const peopleData = await peopleRes.json();

  state.today = workData.today;
  state.rawItems = workData.items;
  state.people = peopleData.people || [];
  state.clientsMeta = peopleData.clients || [];
  state.peopleMap = new Map(state.people.map((p) => [p.initials, p]));

  const urlState = new URLSearchParams(window.location.search).get("state");
  if (urlState === "empty" || urlState === "overloaded" || urlState === "normal") {
    state.dataMode = urlState;
  }

  populateOwnerSelect();
  bindEvents();
  render();
}

main();
