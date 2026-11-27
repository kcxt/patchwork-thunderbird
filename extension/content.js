"use strict";

// Add an "Open in Thunderbird" button to the button group on patch and cover
// letter pages (pw-id / diff / mbox / series). The group's mbox link
// (/project/<p>/(patch|cover)/<msgid>/mbox/) identifies the message.
const MBOX_RE = /^\/project\/[^/]+\/(?:patch|cover)\/[^/]+\/mbox\/$/;

for (const group of document.querySelectorAll(".btn-group")) {
  const mbox = [...group.querySelectorAll("a[href]")].find((a) => MBOX_RE.test(a.pathname));
  if (!mbox) continue;

  const img = document.createElement("img");
  img.src = browser.runtime.getURL("icons/thunderbird.png");
  img.alt = "Thunderbird";
  img.style.cssText = "height:1.2em;width:1.2em;vertical-align:text-bottom";

  const btn = document.createElement("a");
  btn.className = "btn btn-default";
  btn.setAttribute("role", "button");
  btn.href = "#";
  btn.title = "Open in Thunderbird";
  btn.appendChild(img);
  btn.addEventListener("click", (ev) => {
    ev.preventDefault();
    browser.runtime.sendMessage({ type: "open-link", linkUrl: mbox.href });
  });
  group.appendChild(btn);
}
