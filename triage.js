// Pure triage, filtering, grouping, and dataset-state helpers for the All Work view.

export const STATUS_META = {
  blocked: { label: "Blocked", order: 0 },
  client_review: { label: "Client review", order: 1 },
  in_progress: { label: "In progress", order: 2 },
  todo: { label: "To do", order: 3 },
  done: { label: "Done", order: 4 },
};

export const PRIORITY_WEIGHT = {
  urgent: 40,
  high: 22,
  normal: 8,
  low: 0,
};

export const PHASE_TYPES = {
  shoots: new Set(["Shoot Prep", "Storyboard", "Script"]),
  post: new Set(["Offline Cut", "Online Cut", "Edit Feedback", "Colour Grade", "Sound Mix"]),
  deliveries: new Set(["Final Delivery", "Thumbnail", "Caption Copy"]),
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Return signed whole days between `todayIso` and `dueIso` (negative => overdue). */
export function diffDays(dueIso, todayIso) {
  const [dy, dm, dd] = dueIso.split("-").map(Number);
  const [ty, tm, td] = todayIso.split("-").map(Number);
  const dueUtc = Date.UTC(dy, dm - 1, dd);
  const todayUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((dueUtc - todayUtc) / 86400000);
}

/** Format YYYY-MM-DD as "Nov 20". */
export function formatShortDate(iso) {
  const [, month, day] = iso.split("-").map(Number);
  return `${MONTHS[month - 1]} ${day}`;
}

/** Human-readable relative due label for rapid 5-second scanning. */
export function formatDueCue(item, todayIso) {
  const delta = diffDays(item.due, todayIso);
  if (item.status === "done") {
    return { text: formatShortDate(item.due), tone: "muted", delta };
  }
  if (delta < 0) {
    const daysLate = Math.abs(delta);
    return { text: `${daysLate}d late`, tone: "overdue", delta };
  }
  if (delta === 0) {
    return { text: "Due today", tone: "today", delta };
  }
  if (delta === 1) {
    return { text: "Tomorrow", tone: "soon", delta };
  }
  if (delta <= 3) {
    return { text: `In ${delta}d`, tone: "soon", delta };
  }
  return { text: formatShortDate(item.due), tone: "normal", delta };
}

/** Determine production phase bucket for sidebar filtering. */
export function getWorkPhase(type) {
  if (PHASE_TYPES.shoots.has(type)) return "shoots";
  if (PHASE_TYPES.post.has(type)) return "post";
  if (PHASE_TYPES.deliveries.has(type)) return "deliveries";
  return "other";
}

/**
 * Compute deterministic triage bucket and numeric urgency score.
 * Higher score always surfaces earlier inside a group.
 */
export function classifyItem(item, todayIso) {
  const delta = diffDays(item.due, todayIso);
  const isDone = item.status === "done";
  const isBlocked = item.status === "blocked";
  const isOverdue = !isDone && delta < 0;
  const isDueToday = !isDone && delta === 0;
  const isUrgent = !isDone && item.priority === "urgent";
  const isClientReview = item.status === "client_review";

  let bucket = "upcoming";
  if (isDone) {
    bucket = "done";
  } else if (isBlocked || isOverdue) {
    bucket = "action_now";
  } else if (isDueToday || isUrgent) {
    bucket = "today_urgent";
  } else if (isClientReview) {
    bucket = "client_review";
  } else if (item.status === "in_progress") {
    bucket = "in_progress";
  }

  let score = PRIORITY_WEIGHT[item.priority] ?? 0;
  if (isDone) {
    score = -10000 - delta;
  } else {
    if (isOverdue) score += 200 + Math.abs(delta) * 25;
    if (isBlocked) score += 160;
    if (isDueToday) score += 90;
    if (delta > 0) score += Math.max(0, 30 - delta * 2);
    if (isClientReview) score += 10;
  }

  return {
    ...item,
    delta,
    isDone,
    isBlocked,
    isOverdue,
    isDueToday,
    isUrgent,
    isClientReview,
    bucket,
    score,
    phase: getWorkPhase(item.type),
    dueCue: formatDueCue(item, todayIso),
  };
}

export function sortByUrgency(a, b) {
  if (b.score !== a.score) return b.score - a.score;
  if (a.delta !== b.delta) return a.delta - b.delta;
  return a.id.localeCompare(b.id);
}

/** Build the 3 dataset states: normal (50), empty (0), overloaded (5x = 250). */
export function buildDatasetForState(baseItems, stateMode) {
  if (stateMode === "empty") return [];
  if (stateMode !== "overloaded") return baseItems;

  const shifts = [0, -1, 1, 2, -2];
  const priorities = ["urgent", "high", "normal", "low"];
  const expanded = [];

  for (let copy = 0; copy < 5; copy++) {
    for (let idx = 0; idx < baseItems.length; idx++) {
      const src = baseItems[idx];
      if (copy === 0) {
        expanded.push(src);
        continue;
      }
      const seqNum = 101 + copy * baseItems.length + idx;
      const shiftedDue = shiftIsoDate(src.due, shifts[(copy + idx) % shifts.length]);
      const altPriority =
        (copy + idx) % 7 === 0
          ? priorities[(priorities.indexOf(src.priority) + copy) % priorities.length]
          : src.priority;

      expanded.push({
        ...src,
        id: `WRD-${seqNum}`,
        due: shiftedDue,
        priority: altPriority,
      });
    }
  }
  return expanded;
}

function shiftIsoDate(iso, offsetDays) {
  if (offsetDays === 0) return iso;
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + offsetDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

/** Compute top KPI metrics across the current dataset state (before triage filter). */
export function computeSummary(classifiedItems) {
  let actionNow = 0;
  let overdue = 0;
  let blocked = 0;
  let dueToday = 0;
  let clientReview = 0;
  let active = 0;
  let done = 0;

  for (const item of classifiedItems) {
    if (item.isDone) {
      done += 1;
      continue;
    }
    active += 1;
    if (item.isOverdue) overdue += 1;
    if (item.isBlocked) blocked += 1;
    if (item.isOverdue || item.isBlocked) actionNow += 1;
    if (item.isDueToday) dueToday += 1;
    if (item.isClientReview) clientReview += 1;
  }

  return {
    total: classifiedItems.length,
    active,
    done,
    actionNow,
    overdue,
    blocked,
    dueToday,
    clientReview,
  };
}

/** Compute per-client health metrics, ordered worst-first so slipping clients stand out. */
export function computeClientHealth(classifiedItems, knownClients = []) {
  const map = new Map();
  for (const client of knownClients) {
    map.set(client.name, {
      name: client.name,
      brands: client.brands || [],
      total: 0,
      active: 0,
      overdue: 0,
      blocked: 0,
      attention: 0,
      dueToday: 0,
      done: 0,
    });
  }

  for (const item of classifiedItems) {
    if (!map.has(item.client)) {
      map.set(item.client, {
        name: item.client,
        brands: [],
        total: 0,
        active: 0,
        overdue: 0,
        blocked: 0,
        attention: 0,
        dueToday: 0,
        done: 0,
      });
    }
    const entry = map.get(item.client);
    entry.total += 1;
    if (item.isDone) {
      entry.done += 1;
    } else {
      entry.active += 1;
      if (item.isOverdue) entry.overdue += 1;
      if (item.isBlocked) entry.blocked += 1;
      if (item.isOverdue || item.isBlocked) entry.attention += 1;
      if (item.isDueToday) entry.dueToday += 1;
    }
  }

  return [...map.values()].sort((a, b) => {
    if (b.attention !== a.attention) return b.attention - a.attention;
    if (b.overdue !== a.overdue) return b.overdue - a.overdue;
    if (b.dueToday !== a.dueToday) return b.dueToday - a.dueToday;
    return a.name.localeCompare(b.name);
  });
}

/** Apply all active filters (quick triage card, phase, client, status, priority, owner, search). */
export function filterItems(classifiedItems, filters, peopleMap) {
  const query = filters.search.trim().toLowerCase();

  return classifiedItems.filter((item) => {
    if (filters.phase !== "all" && item.phase !== filters.phase) return false;
    if (filters.client !== "all" && item.client !== filters.client) return false;
    if (filters.status !== "all" && item.status !== filters.status) return false;
    if (filters.priority !== "all" && item.priority !== filters.priority) return false;
    if (filters.owner !== "all" && !item.owners.includes(filters.owner)) return false;

    if (filters.quick === "action_now" && !(item.isOverdue || item.isBlocked)) return false;
    if (filters.quick === "due_today" && !item.isDueToday) return false;
    if (filters.quick === "client_review" && item.status !== "client_review") return false;
    if (filters.quick === "active" && item.isDone) return false;

    if (query) {
      const ownerNames = item.owners
        .map((init) => {
          const p = peopleMap.get(init);
          return p ? `${init} ${p.name} ${p.role}` : init;
        })
        .join(" ");
      const haystack = `${item.id} ${item.title} ${item.client} ${item.brand} ${item.type} ${ownerNames}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });
}

/** Group filtered items by "urgency" (default), "client", or "owner". */
export function groupItems(filteredItems, groupBy, peopleMap, isOverloaded) {
  const sorted = [...filteredItems].sort(sortByUrgency);

  if (groupBy === "client") {
    const byClient = new Map();
    for (const item of sorted) {
      if (!byClient.has(item.client)) byClient.set(item.client, []);
      byClient.get(item.client).push(item);
    }
    return [...byClient.entries()]
      .map(([client, items]) => {
        const attentionCount = items.filter((i) => !i.isDone && (i.isOverdue || i.isBlocked)).length;
        const overdueCount = items.filter((i) => i.isOverdue).length;
        const blockedCount = items.filter((i) => i.isBlocked).length;
        return {
          key: `client:${client}`,
          title: client,
          subtitle: buildGroupSubtitle({ overdueCount, blockedCount, total: items.length }),
          tone: attentionCount > 0 ? "danger" : "neutral",
          attentionCount,
          defaultCollapsed: false,
          items,
        };
      })
      .sort((a, b) => b.attentionCount - a.attentionCount || a.title.localeCompare(b.title));
  }

  if (groupBy === "owner") {
    const byOwner = new Map();
    for (const item of sorted) {
      for (const init of item.owners) {
        if (!byOwner.has(init)) byOwner.set(init, []);
        byOwner.get(init).push(item);
      }
    }
    return [...byOwner.entries()]
      .map(([init, items]) => {
        const person = peopleMap.get(init);
        const attentionCount = items.filter((i) => !i.isDone && (i.isOverdue || i.isBlocked)).length;
        const overdueCount = items.filter((i) => i.isOverdue).length;
        const blockedCount = items.filter((i) => i.isBlocked).length;
        return {
          key: `owner:${init}`,
          title: person ? `${person.name} (${init})` : init,
          subtitle: `${person ? `${person.role} · ` : ""}${buildGroupSubtitle({ overdueCount, blockedCount, total: items.length })}`,
          tone: attentionCount > 0 ? "danger" : "neutral",
          attentionCount,
          defaultCollapsed: false,
          items,
        };
      })
      .sort((a, b) => b.attentionCount - a.attentionCount || a.title.localeCompare(b.title));
  }

  // Default: Urgency triage buckets
  const defs = [
    {
      key: "action_now",
      title: "Needs action now",
      subtitle: "Late or blocked — unblock and rescue first",
      tone: "danger",
      defaultCollapsed: false,
    },
    {
      key: "today_urgent",
      title: "Due today & urgent",
      subtitle: "Must ship today or marked urgent",
      tone: "warning",
      defaultCollapsed: false,
    },
    {
      key: "client_review",
      title: "Waiting on client",
      subtitle: "In client review — follow up if stalled",
      tone: "review",
      defaultCollapsed: isOverloaded,
    },
    {
      key: "in_progress",
      title: "In progress",
      subtitle: "Active work currently on track",
      tone: "neutral",
      defaultCollapsed: isOverloaded,
    },
    {
      key: "upcoming",
      title: "Upcoming",
      subtitle: "Queued to do later",
      tone: "neutral",
      defaultCollapsed: isOverloaded,
    },
    {
      key: "done",
      title: "Done",
      subtitle: "Completed items (hidden from morning triage)",
      tone: "done",
      defaultCollapsed: true,
    },
  ];

  const groups = [];
  for (const def of defs) {
    const bucketItems = sorted.filter((item) => item.bucket === def.key);
    if (bucketItems.length > 0) {
      groups.push({ ...def, items: bucketItems });
    }
  }
  return groups;
}

function buildGroupSubtitle({ overdueCount, blockedCount, total }) {
  const parts = [];
  if (overdueCount > 0) parts.push(`${overdueCount} late`);
  if (blockedCount > 0) parts.push(`${blockedCount} blocked`);
  parts.push(`${total} total`);
  return parts.join(" · ");
}
