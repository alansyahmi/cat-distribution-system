#!/usr/bin/env python3
"""Local server for the procedural model viewer.

Serves this folder and accepts POST /save/<name>.glb from the viewer's
"Save .glb to repo" button, writing the file to assets/models/cats/.
Listens on 127.0.0.1 only.

    python3 tools/procedural_models/serve.py [port]   # default 8765
"""

from __future__ import annotations

import http.server
import re
import sys
from functools import partial
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[1]
SAVE_DIR = REPO / "assets" / "models" / "cats"
SAVE_PATH = re.compile(r"^/save/([a-z0-9_]{1,64})\.glb$")
MAX_BYTES = 64 * 1024 * 1024


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_POST(self) -> None:  # noqa: N802 (http.server naming)
        match = SAVE_PATH.match(self.path)
        length = int(self.headers.get("Content-Length") or 0)
        if not match or not 0 < length <= MAX_BYTES:
            self.send_error(400, "expected POST /save/<name>.glb with a body")
            return
        data = self.rfile.read(length)
        if data[:4] != b"glTF":
            self.send_error(400, "body is not a binary glTF")
            return
        SAVE_DIR.mkdir(parents=True, exist_ok=True)
        out = HERE / "g_mane_source.glb" if match.group(1) == "g_mane_source" else SAVE_DIR / f"{match.group(1)}.glb"
        out.write_bytes(data)
        body = str(out.relative_to(REPO)).encode()
        self.send_response(200)
        self.send_header("Content-Type", "text/plain")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


def main() -> None:
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    server = http.server.ThreadingHTTPServer(("127.0.0.1", port), partial(Handler, directory=str(HERE)))
    print(f"viewer on http://127.0.0.1:{port}/  (saves to {SAVE_DIR.relative_to(REPO)})", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()
