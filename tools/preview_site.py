from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser


def main():
    site = Path(__file__).resolve().parents[1] / "target" / "site"
    if not (site / "index.html").is_file() or not (site / "game/physics/engine.js").is_file():
        raise SystemExit("Rockport has not been built yet. See the build commands in README.md.")

    handler = partial(SimpleHTTPRequestHandler, directory=str(site))
    try:
        server = ThreadingHTTPServer(("127.0.0.1", 8177), handler)
    except OSError as error:
        raise SystemExit("Port 8177 is already in use. If Rockport is running, open http://127.0.0.1:8177/.") from error
    with server:
        url = f"http://127.0.0.1:{server.server_port}/"
        print(f"Rockport is ready at {url}", flush=True)
        print("Keep this window open while playing. Press Ctrl+C to stop.", flush=True)
        webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
