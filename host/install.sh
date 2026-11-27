#!/bin/sh
# Install (or with --uninstall, remove) the native messaging host for Firefox.
#
# The host script is copied to ~/.local/share/patchwork-thunderbird/ so this
# checkout can move or be deleted afterwards. The manifest is written to both
# the legacy (~/.mozilla) and XDG (~/.config/mozilla) locations, since which
# one Firefox reads depends on its version.
set -eu

name=thunderbird_mid
ext_id=patchwork-thunderbird@local
here=$(cd "$(dirname "$0")" && pwd)
dest="${XDG_DATA_HOME:-$HOME/.local/share}/patchwork-thunderbird"
manifest_dirs="$HOME/.mozilla/native-messaging-hosts ${XDG_CONFIG_HOME:-$HOME/.config}/mozilla/native-messaging-hosts"

if [ "${1:-}" = "--uninstall" ]; then
    rm -rf "$dest"
    for dir in $manifest_dirs; do
        rm -f "$dir/$name.json" && echo "removed $dir/$name.json"
    done
    exit 0
fi

command -v python3 >/dev/null || { echo "python3 is required" >&2; exit 1; }

mkdir -p "$dest"
install -m 755 "$here/thunderbird_mid.py" "$dest/thunderbird_mid.py"
echo "installed $dest/thunderbird_mid.py"

for dir in $manifest_dirs; do
    mkdir -p "$dir"
    cat > "$dir/$name.json" <<EOF
{
  "name": "$name",
  "description": "Open a Message-ID in Thunderbird",
  "path": "$dest/thunderbird_mid.py",
  "type": "stdio",
  "allowed_extensions": ["$ext_id"]
}
EOF
    echo "wrote $dir/$name.json"
done
