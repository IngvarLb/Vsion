#!/usr/bin/env python3
"""vieV-Website lokal ausliefern. Wie `python3 -m http.server`, aber mit Teilabrufen (HTTP Range):
ohne sie kann der Browser in den grossen Videos des Kopfbereichs nicht springen – die Dauerschleife stockt dann
am Ende, und das zweite Video (Blender-Fassung) laesst sich nicht im Takt halten.
Aufruf:  python3 server.py [port=8089]"""
import os, re, sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

class Handler(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def end_headers(self):
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def send_head(self):
        bereich = re.fullmatch(r"bytes=(\d*)-(\d*)", self.headers.get("Range", "").strip())
        pfad = self.translate_path(self.path)
        if not bereich or not os.path.isfile(pfad):
            return super().send_head()
        groesse = os.path.getsize(pfad); a, b = bereich.groups()
        if a == "" and b == "":
            return super().send_head()
        if a == "":                                  # die letzten b Bytes
            start, ende = max(0, groesse - int(b)), groesse - 1
        else:
            start, ende = int(a), min(int(b) if b else groesse - 1, groesse - 1)
        if start >= groesse or start > ende:
            self.send_response(416); self.send_header("Content-Range", f"bytes */{groesse}"); self.send_header("Content-Length", "0"); self.end_headers()
            return None
        f = open(pfad, "rb"); f.seek(start)
        self.send_response(206)
        self.send_header("Content-Type", self.guess_type(pfad))
        self.send_header("Content-Range", f"bytes {start}-{ende}/{groesse}")
        self.send_header("Content-Length", str(ende - start + 1))
        self.send_header("Last-Modified", self.date_time_string(os.path.getmtime(pfad)))
        self.end_headers()
        self._rest = ende - start + 1
        return f

    def copyfile(self, quelle, ziel):
        rest = getattr(self, "_rest", None)
        if rest is None:
            return super().copyfile(quelle, ziel)
        self._rest = None
        while rest > 0:
            stueck = quelle.read(min(65536, rest))
            if not stueck: break
            ziel.write(stueck); rest -= len(stueck)

    def log_message(self, *a):
        pass

if __name__ == "__main__":
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8089
    with ThreadingHTTPServer(("127.0.0.1", port), Handler) as s:
        print(f"vieV-Website: http://localhost:{port}/")
        try: s.serve_forever()
        except (KeyboardInterrupt, BrokenPipeError): pass
