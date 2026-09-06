#!/usr/bin/env bash
# Measures whether O3DE can actually run on free infrastructure.
#
# Lives in a script rather than inline in YAML on purpose: the discovery step
# needs regexes full of quotes, and embedding those in a YAML block scalar is
# how a workflow silently becomes unparseable.
set -uo pipefail

say() { printf '\n== %s ==\n' "$1"; }
gb()  { echo "$(( $1 / 1024 / 1024 )) GB"; }

say "baseline"
nproc
grep -m1 'model name' /proc/cpuinfo || true
free -h | head -2
df -h / | tail -1
# O3DE's stated minimum is 4+ physical cores; a private repo gets 2. Recorded
# rather than glossed over: it matters for the editor, less for a headless run.

say "reclaiming disk the way a real build would have to"
before=$(df --output=avail -k / | tail -1)
sudo rm -rf /usr/share/dotnet /usr/local/lib/android /opt/ghc \
            /usr/local/share/boost "${AGENT_TOOLSDIRECTORY:-}" 2>/dev/null || true
sudo docker image prune --all --force >/dev/null 2>&1 || true
after=$(df --output=avail -k / | tail -1)
echo "  freed     $(gb $((after - before)))"
echo "  available $(gb "$after")"

say "locating the official Linux package"
# Discovered, not hardcoded. A probe that guesses a URL and 404s tells us
# nothing about O3DE.
curl -sfL --max-time 60 "https://api.github.com/repos/o3de/o3de/releases?per_page=5" -o /tmp/rel.json
if [ -s /tmp/rel.json ]; then
  python3 - <<'PY'
import json
try:
    rs = json.load(open('/tmp/rel.json'))
except Exception as e:
    print('  releases unreadable:', e); raise SystemExit
for r in rs if isinstance(rs, list) else []:
    print(f"  {r['tag_name']}  {r['published_at'][:10]}  assets={len(r['assets'])}")
    for a in r['assets']:
        print(f"      {a['name']}  {a['size']/1e9:.2f} GB")
        print(f"        {a['browser_download_url']}")
PY
else
  echo "  releases API returned nothing"
fi

DEB_URL=""
if curl -sfL --max-time 60 https://o3debinaries.org/ -o /tmp/o3de.html; then
  echo "  download page: $(wc -c < /tmp/o3de.html) bytes"
  grep -oE 'https?://[^"'"'"'[:space:]]+\.deb' /tmp/o3de.html | sort -u | head -10 | sed 's/^/      /'
  DEB_URL=$(grep -oE 'https?://[^"'"'"'[:space:]]+\.deb' /tmp/o3de.html | sort -u | head -1)
else
  echo "  o3debinaries.org not reachable"
fi

if [ -z "$DEB_URL" ] && [ -s /tmp/rel.json ]; then
  DEB_URL=$(python3 -c "
import json
rs=json.load(open('/tmp/rel.json'))
for r in rs if isinstance(rs,list) else []:
    for a in r['assets']:
        if a['name'].endswith('.deb'): print(a['browser_download_url']); raise SystemExit
" 2>/dev/null)
fi

if [ -z "$DEB_URL" ]; then
  echo "  NO .deb DISCOVERED. That is a real answer: the documented Linux"
  echo "  package could not be located automatically, so any O3DE CI path"
  echo "  would need a pinned mirror before it could be relied on."
  exit 0
fi
echo "  selected: $DEB_URL"

if [ "${ATTEMPT_INSTALL:-true}" = "false" ]; then
  echo "  install skipped by request"
  exit 0
fi

say "download and install"
t0=$(date +%s)
if ! curl -fL --retry 3 --max-time 3600 -o /tmp/o3de.deb "$DEB_URL"; then
  echo "  DOWNLOAD FAILED"; exit 1
fi
t1=$(date +%s)
echo "  downloaded $(( $(stat -c%s /tmp/o3de.deb) / 1024 / 1024 )) MB in $((t1 - t0))s"

avail_before=$(df --output=avail -k / | tail -1)
sudo apt-get update -qq
sudo apt-get install -y -qq /tmp/o3de.deb || sudo dpkg -i /tmp/o3de.deb || true
sudo apt-get -f install -y -qq || true
t2=$(date +%s)
avail_after=$(df --output=avail -k / | tail -1)
echo "  install took $((t2 - t1))s"
echo "  install consumed $(gb $((avail_before - avail_after)))"
echo "  remaining        $(gb "$avail_after")"
rm -f /tmp/o3de.deb

say "what did we actually get"
for d in /opt/O3DE /opt/o3de /usr/lib/o3de; do
  [ -d "$d" ] && du -sh "$d" 2>/dev/null && ls "$d" | head
done
find /opt /usr/lib -maxdepth 6 \
  \( -name 'o3de' -o -name 'Editor' -o -name 'AssetProcessorBatch' -o -name 'AssetBuilder' \) \
  2>/dev/null | head -20

say "headless execution — the decisive test"
# A hosted runner has no GPU. O3DE documents --rhi=null for exactly this, and
# it is what any CI proof of the substrate would use. If it cannot run headless
# then O3DE leaves us where UE left us, and that is worth knowing now.
bin=$(find /opt /usr/lib -maxdepth 6 -type f -name 'o3de' 2>/dev/null | head -1)
echo "  o3de binary: ${bin:-none found}"
if [ -n "$bin" ]; then
  timeout 180 "$bin" --help 2>&1 | head -25
  echo "  exit: $?"
fi
ap=$(find /opt /usr/lib -maxdepth 6 -type f -name 'AssetProcessorBatch' 2>/dev/null | head -1)
echo "  AssetProcessorBatch: ${ap:-none found}"
if [ -n "$ap" ]; then
  timeout 300 "$ap" --help 2>&1 | head -20
  echo "  exit: $?"
fi

say "budget remaining"
df -h / | tail -1
