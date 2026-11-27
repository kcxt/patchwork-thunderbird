"use strict";

const NATIVE_HOST = "thunderbird_mid";
const MENU_ID = "open-in-thunderbird";

// Hidden until refresh() has worked out which Patchwork hosts we may act on.
browser.menus.create({
  id: MENU_ID,
  title: "Open in Thunderbird",
  contexts: ["link"],
  visible: false,
});

async function apiGet(origin, path) {
  const resp = await fetch(`${origin}/api/${path}`, {
    headers: { Accept: "application/json" },
  });
  if (!resp.ok) throw new Error(`${origin}/api/${path}: HTTP ${resp.status}`);
  return resp.json();
}

// Patchwork link -> Message-ID (without angle brackets).
//   /project/<p>/patch/<msgid>/[mbox|raw|...]   msgid is in the URL
//   /project/<p>/cover/<msgid>/[mbox|...]       msgid is in the URL
//   /patch/<id>/ , /cover/<id>/                 numeric -> REST API
//   /series/<id>/[mbox]                         numeric -> REST API
//   any path with ?series=<id>                  numeric -> REST API
async function resolveMessageId(linkUrl) {
  const url = new URL(linkUrl);
  const origin = url.origin.replace(/^http:/, "https:");
  const path = url.pathname;
  let m;

  if ((m = path.match(/^\/project\/[^/]+\/(?:patch|cover)\/([^/]+)\//))) {
    return decodeURIComponent(m[1]);
  }
  if ((m = path.match(/^\/(patch|cover)\/(\d+)\//))) {
    const kind = m[1] === "patch" ? "patches" : "covers";
    return stripBrackets((await apiGet(origin, `${kind}/${m[2]}/`)).msgid);
  }

  let seriesId = null;
  if ((m = path.match(/^\/series\/(\d+)\//))) seriesId = m[1];
  else if (/^\d+$/.test(url.searchParams.get("series") || "")) seriesId = url.searchParams.get("series");
  if (seriesId) {
    const series = await apiGet(origin, `series/${seriesId}/`);
    // Prefer the cover letter; otherwise the first patch of the series.
    const msg = series.cover_letter || (series.patches || [])[0];
    if (!msg) throw new Error(`series ${seriesId} has no messages`);
    return stripBrackets(msg.msgid);
  }

  throw new Error(`Not a recognised patch/series link: ${linkUrl}`);
}

function stripBrackets(msgid) {
  return msgid.replace(/^<|>$/g, "");
}

function notifyError(message) {
  console.error("[patchwork-thunderbird]", message);
  browser.notifications.create({
    type: "basic",
    title: "Open in Thunderbird failed",
    message: String(message),
  });
}

async function openLink(linkUrl) {
  try {
    const msgid = await resolveMessageId(linkUrl);
    const reply = await browser.runtime.sendNativeMessage(NATIVE_HOST, { msgid });
    if (!reply || !reply.ok) throw new Error((reply && reply.error) || "native host gave no reply");
  } catch (e) {
    notifyError(e && e.message ? e.message : e);
  }
}

browser.menus.onClicked.addListener((info) => {
  if (info.menuItemId === "open-in-thunderbird" && info.linkUrl) return openLink(info.linkUrl);
});

// From content.js: the page's own mbox link identifies the patch/cover.
browser.runtime.onMessage.addListener((msg) => {
  if (msg && msg.type === "open-link" && typeof msg.linkUrl === "string") return openLink(msg.linkUrl);
});

// Keep the menu's URL patterns and the page-button content script in sync with
// the configured hosts (only those we actually hold host permission for).
let contentScript = null;

async function refresh() {
  const patterns = [];
  for (const host of await getHosts()) {
    const pattern = originPattern(host);
    if (await browser.permissions.contains({ origins: [pattern] })) patterns.push(pattern);
  }

  if (patterns.length) {
    await browser.menus.update(MENU_ID, { visible: true, targetUrlPatterns: patterns });
  } else {
    await browser.menus.update(MENU_ID, { visible: false });
  }

  if (contentScript) await contentScript.unregister();
  contentScript = patterns.length
    ? await browser.contentScripts.register({ matches: patterns, js: [{ file: "content.js" }] })
    : null;
}

let queue = Promise.resolve();
function scheduleRefresh() {
  queue = queue.then(refresh).catch((e) => console.error("[patchwork-thunderbird] refresh failed:", e));
}

browser.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.hosts) scheduleRefresh();
});
browser.permissions.onAdded.addListener(scheduleRefresh);
browser.permissions.onRemoved.addListener(scheduleRefresh);
scheduleRefresh();
