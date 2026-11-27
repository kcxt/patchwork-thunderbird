#!/usr/bin/env python3
"""Native messaging host: receive {"msgid": "..."} and run `thunderbird mid:<msgid>`.

The Thunderbird binary can be overridden with $THUNDERBIRD_BIN (default:
"thunderbird"). If Thunderbird is already running, the command is handed to the
running instance.
"""
import json
import os
import struct
import subprocess
import sys
from urllib.parse import quote


def read_message():
    raw_len = sys.stdin.buffer.read(4)
    if len(raw_len) < 4:
        return None
    (length,) = struct.unpack("=I", raw_len)
    return json.loads(sys.stdin.buffer.read(length).decode("utf-8"))


def send_message(obj):
    data = json.dumps(obj).encode("utf-8")
    sys.stdout.buffer.write(struct.pack("=I", len(data)) + data)
    sys.stdout.buffer.flush()


def handle(msg):
    msgid = msg.get("msgid") if isinstance(msg, dict) else None
    if not isinstance(msgid, str) or not msgid.strip():
        return {"ok": False, "error": "missing msgid"}
    msgid = msgid.strip().strip("<>")
    # argv element starts with "mid:", so it can never be parsed as an option.
    url = "mid:" + quote(msgid, safe="@!$&'()*+,;=-._~")
    binary = os.environ.get("THUNDERBIRD_BIN", "thunderbird")
    try:
        subprocess.Popen(
            [binary, url],
            stdin=subprocess.DEVNULL,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            start_new_session=True,
        )
    except OSError as e:
        return {"ok": False, "error": f"cannot run {binary!r}: {e}"}
    return {"ok": True, "url": url}


def main():
    msg = read_message()
    if msg is None:
        return
    send_message(handle(msg))


if __name__ == "__main__":
    main()
