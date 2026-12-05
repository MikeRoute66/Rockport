from pathlib import Path
import shutil

root = Path(__file__).resolve().parents[1]
site = root / "target" / "site"
engine = site / "game" / "physics" / "engine.js"
if not engine.is_file():
    raise SystemExit("Run mvn clean package before assembling the site.")

shutil.copy2(root / "index.html", site / "index.html")
shutil.copytree(root / "game", site / "game", dirs_exist_ok=True)
