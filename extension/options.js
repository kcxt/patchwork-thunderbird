"use strict";

const listEl = document.getElementById("hosts");
const statusEl = document.getElementById("status");

function say(text, isError) {
  statusEl.textContent = text;
  statusEl.className = isError ? "error" : "";
}

async function render() {
  listEl.textContent = "";
  for (const host of await getHosts()) {
    const granted = await browser.permissions.contains({ origins: [originPattern(host)] });

    const li = document.createElement("li");
    const name = document.createElement("span");
    name.className = "host";
    name.textContent = host;
    li.appendChild(name);

    if (!granted) {
      const warn = document.createElement("span");
      warn.className = "warn";
      warn.textContent = "no permission";
      li.appendChild(warn);

      const grant = document.createElement("button");
      grant.textContent = "Grant";
      grant.addEventListener("click", async () => {
        const ok = await browser.permissions.request({ origins: [originPattern(host)] });
        say(ok ? `Granted ${host}` : `Permission for ${host} denied`, !ok);
        render();
      });
      li.appendChild(grant);
    }

    const remove = document.createElement("button");
    remove.textContent = "Remove";
    remove.addEventListener("click", async () => {
      await setHosts((await getHosts()).filter((h) => h !== host));
      try {
        // Fails for hosts bundled in the manifest; those stay granted but unused.
        await browser.permissions.remove({ origins: [originPattern(host)] });
      } catch (e) {}
      say(`Removed ${host}`);
      render();
    });
    li.appendChild(remove);
    listEl.appendChild(li);
  }
}

document.getElementById("add").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const input = document.getElementById("host");
  const host = normalizeHost(input.value);
  if (!host) return say(`"${input.value}" is not a valid hostname`, true);

  // Request first, with no await before it: Firefox only honours it while
  // still handling the user's click.
  const ok = await browser.permissions.request({ origins: [originPattern(host)] });
  if (!ok) return say(`Permission for ${host} denied`, true);

  const hosts = await getHosts();
  if (hosts.includes(host)) return say(`${host} is already in the list`, true);

  await setHosts([...hosts, host]);
  input.value = "";
  say(`Added ${host}`);
  render();
});

render();
