"use strict";

// Shared by background.js and options.js: the list of Patchwork instances.
// Defaults must also be listed in manifest.json "permissions" so they work
// without a permission prompt; custom hosts are granted via the options page.
const DEFAULT_HOSTS = ["patchwork.ozlabs.org", "patchwork.kernel.org"];

async function getHosts() {
  const { hosts } = await browser.storage.local.get("hosts");
  return Array.isArray(hosts) ? hosts : DEFAULT_HOSTS.slice();
}

function setHosts(hosts) {
  return browser.storage.local.set({ hosts });
}

function originPattern(host) {
  return `*://${host}/*`;
}

// "https://Patchwork.Example.org/project/x/" or "patchwork.example.org" -> hostname.
// Returns null if it isn't a plain DNS hostname.
function normalizeHost(input) {
  const s = String(input).trim();
  if (!s) return null;
  let host;
  try {
    host = new URL(s.includes("://") ? s : `https://${s}`).hostname;
  } catch (e) {
    return null;
  }
  return /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*$/.test(host) ? host : null;
}
