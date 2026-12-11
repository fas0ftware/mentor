"""Fail if the app's code holds something that looks like a token or a home address.

Tokens belong on the phone (pasted at pairing), never in the repository.
    python3 tools/check_secrets.py
"""
import re
import sys
from pathlib import Path

LITERAL = re.compile(r"""['"`]([A-Za-z0-9_\-]{24,})['"`]""")
# Font names from @expo-google-fonts: "JetBrainsMono_400Regular", "Poppins_600SemiBold"
FONT = re.compile(r"[A-Z][A-Za-z]+_[1-9]00[A-Za-z]*")
PRIVATE_IP = re.compile(r"\b(?:192\.168|10\.\d+|172\.(?:1[6-9]|2\d|3[01]))\.\d+\.\d+\b")


def looks_like_token(s: str) -> bool:
    if FONT.fullmatch(s):
        return False
    return bool(re.search(r"[A-Z]", s) and re.search(r"[a-z]", s) and re.search(r"\d", s))


bad = []
root = Path(__file__).resolve().parent.parent
for path in list((root / "src").rglob("*.ts*")) + [root / "app.json", root / "eas.json", root / "index.ts"]:
    if "__tests__" in path.parts or not path.is_file():
        continue
    for n, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        if any(looks_like_token(m) for m in LITERAL.findall(line)) or PRIVATE_IP.search(line):
            bad.append(f"{path.relative_to(root)}:{n}: {line.strip()[:120]}")
print("\n".join(bad) or "no tokens or private addresses in the code")
sys.exit(1 if bad else 0)
