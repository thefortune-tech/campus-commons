#!/usr/bin/env bash
# security-scan.sh - run from the ROOT of the repo you are authorised to test.
# Static, dependency, secret and pattern scans. Reports go to security/reports/ (git-ignored).
# Optional dynamic scan: TARGET_URL=http://localhost:5173 bash security-scan.sh   (LOCAL or STAGING YOU OWN ONLY)
set -u

OUT="security/reports"
mkdir -p "$OUT" security/findings security/pocs
have() { command -v "$1" >/dev/null 2>&1; }
note() { echo "   -> $1"; }

# reports can contain secrets (gitleaks), so never commit them
if [ -f .gitignore ] && ! grep -qx "security/reports/" .gitignore; then echo "security/reports/" >> .gitignore; fi
[ -f .gitignore ] || echo "security/reports/" > .gitignore

echo "==> 1/7 Dependency audit (npm)"
find . -name package.json -not -path "*/node_modules/*" -not -path "./security/*" | while read -r pj; do
  d="$(dirname "$pj")"; name="$(echo "$d" | tr '/.' '__')"
  if have npm && [ -f "$d/package-lock.json" ]; then
    (cd "$d" && npm audit --json > "$OLDPWD/$OUT/npm-audit-$name.json" 2>&1); note "$d -> $OUT/npm-audit-$name.json"
  else
    note "$d: no package-lock.json or npm missing, skipped"
  fi
done

echo "==> 2/7 Secrets in files and git history (gitleaks)"
if have gitleaks; then
  gitleaks git --no-banner -f json -r "$OUT/gitleaks.json" . >/dev/null 2>&1 \
    || gitleaks detect --no-banner -f json -r "$OUT/gitleaks.json" . >/dev/null 2>&1
  note "$OUT/gitleaks.json (contains real secrets if any, treat as sensitive)"
else note "gitleaks not installed (https://github.com/gitleaks/gitleaks), skipped"; fi

echo "==> 3/7 Static analysis (semgrep)"
if have semgrep; then
  semgrep scan --config auto --metrics=off --json -o "$OUT/semgrep.json" . >/dev/null 2>&1
  note "$OUT/semgrep.json"
else note "semgrep not installed (pipx install semgrep), skipped"; fi

echo "==> 4/7 Known-vulnerable dependencies, all ecosystems (osv-scanner / trivy)"
if have osv-scanner; then
  osv-scanner scan source -r . --format json --output "$OUT/osv.json" >/dev/null 2>&1 \
    || osv-scanner -r . --format json --output "$OUT/osv.json" >/dev/null 2>&1
  note "$OUT/osv.json"
else note "osv-scanner not installed, skipped"; fi
if have trivy; then
  trivy fs --scanners vuln,secret,misconfig --format json -o "$OUT/trivy.json" . >/dev/null 2>&1
  note "$OUT/trivy.json"
else note "trivy not installed, skipped"; fi

echo "==> 5/7 Go services (govulncheck, gosec)"
find . -name go.mod -not -path "./security/*" | while read -r gm; do
  d="$(dirname "$gm")"; name="$(echo "$d" | tr '/.' '__')"
  if have govulncheck; then (cd "$d" && govulncheck ./... > "$OLDPWD/$OUT/govulncheck-$name.txt" 2>&1); note "$OUT/govulncheck-$name.txt"
  else note "govulncheck not installed (go install golang.org/x/vuln/cmd/govulncheck@latest)"; fi
  if have gosec; then (cd "$d" && gosec -fmt=json -out="$OLDPWD/$OUT/gosec-$name.json" ./... >/dev/null 2>&1); note "$OUT/gosec-$name.json"
  else note "gosec not installed, skipped"; fi
done

echo "==> 6/7 Risky code patterns (grep, needs human review)"
P="$OUT/pattern-grep.txt"; : > "$P"
scan() {  # label, regex
  echo "### $1" >> "$P"
  grep -rnE "$2" . --include=*.ts --include=*.tsx --include=*.js --include=*.jsx --include=*.go --include=*.prisma \
    --include=*.env* --include=*.yml --include=*.yaml --include=Dockerfile* \
    --exclude-dir=node_modules --exclude-dir=dist --exclude-dir=build --exclude-dir=.git --exclude-dir=security 2>/dev/null | head -40 >> "$P"
  echo >> "$P"
}
scan "Raw SQL (injection risk)"            '\$queryRawUnsafe|\$executeRawUnsafe|\$queryRaw|\$executeRaw|db\.(Query|Exec)\(.*(\+|Sprintf)'
scan "XSS sinks"                           'dangerouslySetInnerHTML|innerHTML\s*=|document\.write|v-html'
scan "Dynamic code or command execution"   '\beval\(|new Function\(|child_process|exec\(|execSync|os/exec'
scan "TLS or CORS disabled/wide open"      'rejectUnauthorized:\s*false|InsecureSkipVerify|origin:\s*(true|["'\'']\*["'\''])|Access-Control-Allow-Origin.*\*'
scan "Hardcoded secrets or weak JWT"      '(secret|password|api[_-]?key|token)\s*[:=]\s*["'\''][^"'\'' ]{6,}["'\'']|expiresIn:\s*["'\'']?(365d|30d|never)'
scan "Tokens in browser storage"           'localStorage\.(set|get)Item\(.*(token|jwt|auth|session)'
scan "Secrets exposed to the browser"      'VITE_[A-Z_]*(SECRET|PRIVATE|PASSWORD|KEY|TOKEN)'
scan "Auth bypass or debug leftovers"      'skipAuth|bypassAuth|TODO.*(auth|secur)|FIXME.*(auth|secur)|console\.log\(.*(password|token|secret)'
scan "File upload or path handling"        'multer|FileInterceptor|path\.join\(.*(req|params|query)|readFile\(.*(req|params|query)|os\.Open\(.*(r\.|req)'
scan "Outbound requests from user input (SSRF)" 'fetch\(.*(req|params|query|body)|axios\.(get|post)\(.*(req|params|query|body)|http\.Get\(.*(r\.|req)'
scan "Weak crypto or randomness"           'createHash\(["'\'']md5|createHash\(["'\'']sha1|Math\.random\(\)|math/rand'
note "$P"

echo "==> 7/7 Dynamic baseline scan (OWASP ZAP, optional)"
if [ -n "${TARGET_URL:-}" ]; then
  if have docker; then
    echo "   Target: $TARGET_URL  (only run this against systems you own or have written permission to test)"
    docker run --rm --network host -v "$PWD/$OUT:/zap/wrk:rw" ghcr.io/zaproxy/zaproxy:stable \
      zap-baseline.py -t "$TARGET_URL" -r zap-baseline.html -J zap-baseline.json >/dev/null 2>&1
    note "$OUT/zap-baseline.html"
  else note "docker not installed, ZAP skipped"; fi
else note "set TARGET_URL=http://localhost:PORT to enable (local or staging you own only)"; fi

echo
echo "DONE. Raw output is in $OUT/. These are leads, not findings: verify each one (see SECURITY-AUDIT.md, Phase 5)."
