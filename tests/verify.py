#!/usr/bin/env python3
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
REQUIRED = [
    "README.md", "LICENSE", "index.html", "generator.js",
    "docs/DISCOVERY-FA.md", "docs/DISCOVERY-EN.md",
    "docs/HONEST-FA.md", "docs/HONEST-EN.md",
    "docs/LANGUAGE-PACK-STANDARD.md",
    "examples/share-text-fa.md", "examples/share-text-en.md",
    "examples/my-project.json",
    "locales/README.md", "locales/manifest.json",
    "locales/fa.json", "locales/en.json", "locales/template.json",
    "locales/packs.js", "locales/pack-tools.js",
    "tests/pack-tools.test.cjs", "tests/generator.test.cjs", "tests/verify.py",
    "tools/build-locales.py",
]
KEY_PHRASES = {
    "README.md": ["اولین ستارهٔ من", "My First Star",
                  "No tracking", "هیچ ردیابی", "هلو بپر تو گلو", "MIT",
                  "Reality is the final judge"],
    "docs/DISCOVERY-FA.md": ["ستاره خریدنی نیست", "نه اسپم"],
    "docs/DISCOVERY-EN.md": ["A star is not for sale", "No spam"],
    "docs/HONEST-FA.md": ["ما با صداقت", "جای راز نیست"],
    "docs/HONEST-EN.md": ["We give with honesty", "not a place for secrets"],
    "locales/README.md": ["second-person", "نفر دوم", "هلو بپر تو گلو"],
    "docs/LANGUAGE-PACK-STANDARD.md": ["هلو بپر تو گلو", "safetyReviewed", "RTL/LTR"],
}
SECRET_PATTERNS = [
    r"ghp_[A-Za-z0-9]{20,}", r"github_pat_[A-Za-z0-9_]{20,}",
    r"sk-[A-Za-z0-9]{20,}", r"AKIA[0-9A-Z]{16}",
    r"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----",
]

failures = []
for rel in REQUIRED:
    p = ROOT / rel
    if not p.is_file() or p.stat().st_size == 0:
        failures.append(f"missing or empty: {rel}")

for rel, phrases in KEY_PHRASES.items():
    text = (ROOT / rel).read_text(encoding="utf-8") if (ROOT / rel).exists() else ""
    for phrase in phrases:
        if phrase not in text:
            failures.append(f"missing phrase {phrase!r} in {rel}")

for path in ROOT.rglob("*"):
    if path.is_file() and path.suffix.lower() in {".md", ".html", ".py", ".txt", ".json", ".js", ".cjs"}:
        text = path.read_text(encoding="utf-8", errors="ignore")
        for pattern in SECRET_PATTERNS:
            if re.search(pattern, text):
                failures.append(f"possible secret in {path.relative_to(ROOT)}")

html = (ROOT / "index.html").read_text(encoding="utf-8")
for forbidden in ["localStorage", "sessionStorage", "document.cookie",
                  "google-analytics", "gtag("]:
    if forbidden in html:
        failures.append(f"tracking/storage forbidden in index.html: {forbidden}")
for marker in ['lang="fa"', 'dir="rtl"', 'id="examples"', 'id="makeBtn"',
               'id="outAbout"', 'id="outTopics"', 'id="outReadme"',
               'id="outShareShort"', 'id="checklist"',
               'id="langFa"', 'id="langEn"',
               "locales/packs.js", "locales/pack-tools.js", "generator.js",
               "document.documentElement.dir",
               'id="dlFa"', 'id="dlEn"', 'id="dlTemplate"', 'id="packFile"',
               'id="packExport"', "validatePack", "mergePack", "blankTemplate",
               "validateProject", 'id="exportBtn"', 'id="projectFile"',
               'id="dlReadme"', 'id="dlKit"', "data-copy", "data-check"]:
    if marker not in html:
        failures.append(f"missing HTML marker: {marker}")

def key_paths(obj, prefix=""):
    paths = set()
    if isinstance(obj, dict):
        for k, v in obj.items():
            paths |= key_paths(v, f"{prefix}.{k}" if prefix else k)
    elif isinstance(obj, list):
        paths.add(prefix + "[]")
        for item in obj:
            paths |= key_paths(item, prefix + "[]")
    else:
        paths.add(prefix)
    return paths

manifest = json.loads((ROOT / "locales/manifest.json").read_text(encoding="utf-8"))
packs = {}
for entry in manifest["packs"]:
    packs[entry["code"]] = json.loads(
        (ROOT / "locales" / entry["file"]).read_text(encoding="utf-8"))
    meta = packs[entry["code"]]["meta"]
    if meta["code"] != entry["code"] or meta["dir"] != entry["dir"]:
        failures.append(f"manifest/meta mismatch for {entry['code']}")
if packs.get("fa", {}).get("meta", {}).get("dir") != "rtl":
    failures.append("fa pack must be rtl")
if packs.get("en", {}).get("meta", {}).get("dir") != "ltr":
    failures.append("en pack must be ltr")

codes = list(packs)
if len(codes) >= 2:
    base = key_paths(packs[codes[0]])
    for code in codes[1:]:
        other = key_paths(packs[code])
        if base != other:
            failures.append(
                f"key parity {codes[0]} vs {code}: "
                f"only-{codes[0]}={sorted(base - other)} only-{code}={sorted(other - base)}")
    fa_ids = [e["id"] for e in packs["fa"]["examples"]]
    en_ids = [e["id"] for e in packs["en"]["examples"]]
    if fa_ids != en_ids:
        failures.append(f"example id mismatch: {fa_ids} vs {en_ids}")
    if len(en_ids) != 3:
        failures.append(f"expected 3 examples, got {len(en_ids)}")
    for code in codes:
        for i in range(1, 9):
            if not packs[code]["ui"].get(f"check{i}"):
                failures.append(f"{code} pack missing checklist item check{i}")
        for key in ("spam", "secrets", "reviewNote"):
            if not packs[code]["safety"].get(key):
                failures.append(f"{code} pack missing safety.{key}")

policy = manifest.get("policy", {})
for key in ("demandDriven", "wholeAppSwitch", "safetyStrings", "fallback"):
    if key not in policy:
        failures.append(f"manifest policy missing {key}")
if "second-person" not in policy.get("safetyStrings", ""):
    failures.append("safety policy must require second-person review")

template = json.loads((ROOT / "locales/template.json").read_text(encoding="utf-8"))
if key_paths(template) != key_paths(packs["en"]):
    failures.append("template.json shape differs from en.json")
if template["meta"].get("safetyReviewed") is not False:
    failures.append("template must start safetyReviewed=false")
if any(v != "" for v in template["ui"].values()):
    failures.append("template ui values must be blank")

packs_js = (ROOT / "locales/packs.js").read_text(encoding="utf-8")
for code in codes:
    if f'"{code}"' not in packs_js:
        failures.append(f"packs.js missing pack {code} (rerun tools/build-locales.py)")

if failures:
    print("FAIL")
    for failure in failures:
        print("-", failure)
    sys.exit(1)

print(f"PASS: {len(REQUIRED)} required files, {len(codes)} language packs "
      f"({', '.join(codes)}) key parity, 3 examples, 8 checklist items, "
      f"RTL/LTR, safety policy, secret scan clean")
