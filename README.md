# Patchwork: open in Thunderbird

Firefox extension that opens a [Patchwork](https://github.com/getpatchwork/patchwork)
patch, cover letter or series in Thunderbird, by Message-ID (`thunderbird mid:<id>`).

- Right-click a patch/series link → **Open in Thunderbird**.
- Patch and cover letter pages get a Thunderbird button next to the
  pw-id / diff / mbox / series buttons.
- Series open at their cover letter (or the first patch if there is none).
- Works on `patchwork.ozlabs.org` and `patchwork.kernel.org` out of the box; add
  more instances on the options page.

The message must already be in a folder Thunderbird has indexed (e.g. your
mailing list subscription), otherwise Thunderbird reports "message not found".

## Layout

| Path | What |
|------|------|
| `extension/` | The Firefox extension (`background.js`, `content.js`, options page) |
| `host/thunderbird_mid.py` | Native messaging host; runs `thunderbird mid:<id>` |
| `host/install.sh` | Registers the host with Firefox (`--uninstall` removes it) |

## Install

Requires Firefox 140+ and `python3`.

### 1. Native host

```sh
host/install.sh
```

Copies the host to `~/.local/share/patchwork-thunderbird/` and writes the
manifest `thunderbird_mid.json` to `~/.mozilla/native-messaging-hosts/` and
`~/.config/mozilla/native-messaging-hosts/`.

The host runs `thunderbird`. To use another binary (e.g. `betterbird`, or a
wrapper script), set `THUNDERBIRD_BIN` in the environment Firefox is started
from. The extension calls the binary directly; it does not go through the
desktop's `x-scheme-handler/mid` association.

### 2. Extension

Release Firefox only installs signed extensions (and `xpinstall.enabled` must
not be disabled by policy/`user.js`).

Sign it once as an unlisted (self-distributed) add-on, using API credentials
from <https://addons.mozilla.org/developers/addon/api/key/>:

```sh
cd extension
npx web-ext sign --channel=unlisted \
    --api-key=<JWT issuer> --api-secret=<JWT secret>
```

This writes a signed `.xpi` to `extension/web-ext-artifacts/`. Install it in
Firefox via `about:addons` → gear icon → **Install Add-on From File…**.

If AMO rejects the add-on id `patchwork-thunderbird@local`, change it in
`extension/manifest.json` (`browser_specific_settings.gecko.id`) **and**
`ext_id` in `host/install.sh`, then rerun `host/install.sh`.

For development, load `extension/manifest.json` as a temporary add-on from
`about:debugging#/runtime/this-firefox`, or run `npx web-ext run` in `extension/`.

### Adding Patchwork instances

`about:addons` → this extension → **Preferences**. Enter a hostname or paste any
URL on the instance; Firefox asks for permission to access that host. Instances
can be removed again from the same page.

## Uninstall

```sh
host/install.sh --uninstall
```

then remove the extension in `about:addons`.

## How it works

1. The context menu entry (or button) takes the link. If it contains the
   Message-ID (`/project/<p>/patch/<msgid>/`, `/project/<p>/cover/<msgid>/`) it
   is used as is. Otherwise (`/patch/<id>/`, `/cover/<id>/`, `/series/<id>/`,
   any `?series=<id>`) the Patchwork REST API supplies it.
2. The extension sends `{"msgid": "..."}` to the native host via native
   messaging.
3. The host runs `thunderbird mid:<percent-encoded msgid>`; a running
   Thunderbird picks that up.

## Notes

- The page button relies on Patchwork's stock markup (`.btn-group` containing
  the `/mbox/` link). Logged-out `patchwork.kernel.org` pages don't have that
  group at all, so there you only get the context menu entry.
- Errors (unrecognised link, API failure, `thunderbird` not found) show up as
  desktop notifications and in the extension's console.

## AI disclosure

This project was written by an LLM.

## License

Apache License 2.0. See [LICENSE](LICENSE).
