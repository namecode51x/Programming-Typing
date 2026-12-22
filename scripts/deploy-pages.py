#!/usr/bin/env python3
# ─────────────────────────────────────────────────────────────────────────────
# deploy-pages.py — empuja los archivos corregidos a namecode51x/Programming-Typing
# vía la API de Contents de GitHub (un commit por archivo).
#
# Uso:  GH_TOKEN="github_pat_..." python3 scripts/deploy-pages.py
#
# Requiere un token (fine-grained PAT o el GitHub App del plugin) con permiso
# Contents: read & write sobre el repositorio. Verifica cada push comparando
# el blob SHA remoto con el local (git hash-object) — si no coincide, avisa.
# ─────────────────────────────────────────────────────────────────────────────

import base64
import hashlib
import json
import os
import subprocess
import sys
import time
import urllib.request
import urllib.error

OWNER = "namecode51x"
REPO = "Programming-Typing"
BRANCH = "main"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# (ruta en repo, mensaje de commit). .github/workflows es creación (sin sha previo).
FILES = [
    (".github/workflows/deploy-pages.yml",
     "ci(pages): workflow de deploy automático a GitHub Pages"),
    ("next.config.ts",
     "fix(config): dominio apex en allowedDevOrigins + export estático condicional"),
    ("package.json",
     "chore: sincroniza versiones de dependencias con bun.lock"),
    ("src/lib/teach.ts",
     "fix(engine): ruleAt iteraba sin flag g → bucle infinito al pasar el cursor (pestaña congelada)"),
    ("src/lib/runtime/interpreter.ts",
     "fix(runtime): parser Lua giraba infinito con end/else/until sueltos + tope de repetición de strings"),
    ("src/components/codetype/CodeTypeApp.tsx",
     "fix(ui): overlay de foco no tapa popover/diálogo abierto + selección de texto en resultados"),
    ("src/lib/lessons/progress.ts",
     "fix(data): sanea registros de progreso de localStorage (evita NaN en récords)"),
    ("src/lib/lessons/javascript.ts",
     "fix(lessons): correcciones de texto (pt/es)"),
    ("src/lib/lessons/python.ts",
     "fix(lessons): correcciones de texto (pt/es)"),
]

API = f"https://api.github.com/repos/{OWNER}/{REPO}"


def token() -> str:
    tok = os.environ.get("GH_TOKEN", "").strip()
    if not tok:
        print("ERROR: exporta GH_TOKEN antes de ejecutar.")
        sys.exit(1)
    return tok


def api_req(url: str, tok: str, method: str = "GET", body: dict | None = None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(
        url, data=data, method=method,
        headers={
            "Authorization": f"Bearer {tok}",
            "Accept": "application/vnd.github+json",
            "Content-Type": "application/json",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            raw = resp.read().decode()
            return resp.status, (json.loads(raw) if raw else {})
    except urllib.error.HTTPError as e:
        raw = e.read().decode()
        try:
            return e.code, json.loads(raw)
        except Exception:
            return e.code, raw


def local_blob_sha(path: str) -> str:
    out = subprocess.run(
        ["git", "hash-object", path], cwd=ROOT, capture_output=True, text=True
    )
    return out.stdout.strip()


def push_file(tok: str, path: str, message: str) -> bool:
    full = os.path.join(ROOT, path)
    with open(full, "rb") as f:
        raw = f.read()
    content = base64.b64encode(raw).decode()

    # SHA remoto actual (None si el archivo no existe aún → creación)
    status, data = api_req(f"{API}/contents/{path}?ref={BRANCH}", tok)
    sha = data.get("sha") if isinstance(data, dict) and status == 200 else None

    body = {"message": message, "content": content, "branch": BRANCH}
    if sha:
        body["sha"] = sha

    status, resp = api_req(f"{API}/contents/{path}", tok, method="PUT", body=body)
    if status not in (200, 201):
        msg = resp.get("message") if isinstance(resp, dict) else str(resp)
        print(f"  X {path}: HTTP {status} — {msg}")
        return False

    # verificación: el blob remoto debe coincidir con el local
    remote_blob = resp.get("content", {}).get("sha")
    local_blob = local_blob_sha(path)
    ok = remote_blob == local_blob
    mark = "OK" if ok else "sha NO coincide"
    print(f"  [{mark}] {path} ({'creado' if not sha else 'actualizado'})")
    if not ok:
        print(f"    local={local_blob} remoto={remote_blob}")
    return ok


def wait_run(tok: str, before_sha: str, timeout_s: int = 900) -> None:
    """Espera al último run de Actions disparado después de before_sha."""
    print("\nEsperando run de GitHub Actions…")
    t0 = time.time()
    while time.time() - t0 < timeout_s:
        status, data = api_req(f"{API}/actions/runs?per_page=1", tok)
        runs = data.get("workflow_runs", []) if isinstance(data, dict) else []
        if runs:
            r = runs[0]
            if r["head_sha"] != before_sha and r["status"] == "completed":
                print(f"  run {r['id']}: {r['conclusion']} — {r['html_url']}")
                return
        time.sleep(15)
        print(f"  … {int(time.time()-t0)}s", end="\r")
    print("\n  Timeout esperando el run; revisa Actions manualmente.")


def main() -> None:
    tok = token()

    status, data = api_req(f"{API}/commits?per_page=1", tok)
    before_sha = data[0]["sha"] if status == 200 and data else ""

    print(f"Empujando {len(FILES)} archivos a {OWNER}/{REPO}@{BRANCH}…\n")
    results = []
    for path, message in FILES:
        results.append(push_file(tok, path, message))
        time.sleep(1)  # evita rate-limit/abuso

    ok_count = sum(results)
    print(f"\n{ok_count}/{len(FILES)} archivos empujados y verificados.")

    if ok_count:
        wait_run(tok, before_sha)


if __name__ == "__main__":
    main()
