#!/bin/bash
# Essai du .dmg sur un Mac (CI) : installation par l'application comme après un téléchargement
# (fichiers en quarantaine), puis le lanceur et les trois outils démarrés pour de bon, en local,
# et le mode réseau en HTTPS avec le LibreSSL de macOS.   usage : essai_dmg.sh <fichier .dmg>
set -euo pipefail
dmg=$1
maison=$(mktemp -d)     # le dossier personnel de l'essai : rien n'est écrit dans le vrai
vol=$(mktemp -d)
faux=$(mktemp -d)       # un faux « open » : l'essai n'ouvre ni Terminal ni navigateur
journal="$maison/journal.txt"

fin() {
  pkill -f "bin/web_(suite|cao|antenna|3d)" 2>/dev/null || true
  hdiutil detach "$vol" -quiet 2>/dev/null || true
}
trap fin EXIT
echec() {
  echo "::error::$1"
  echo "----- journal -----"; cat "$journal" 2>/dev/null || true
  exit 1
}
attendre() { # url : jusqu'à 90 s qu'elle réponde
  for _ in $(seq 90); do
    code=$(curl -sk -m 5 -o /dev/null -w '%{http_code}' "$1" || true)
    [ "$code" != 000 ] && { echo "  $1 -> $code"; return 0; }
    sleep 1
  done
  return 1
}

echo "== Le .dmg"
hdiutil attach "$dmg" -nobrowse -readonly -mountpoint "$vol" >/dev/null
app="$vol/WEB SUITE.app"
[ -x "$app/Contents/MacOS/WEB_SUITE" ] || echec "application absente du .dmg"
[ -L "$vol/Applications" ] || echec "raccourci Applications absent"
codesign --verify --deep --strict "$app" || echec "signature du paquet invalide"
file "$app/Contents/Resources/WEB_SUITE/bin/web_suite" | grep -q arm64 || echec "lanceur pas arm64"
spctl --assess --type execute "$app" 2>&1 || echo "  Gatekeeper : refusé sans compte développeur Apple (attendu)"

echo "== Installation (comme glissée depuis un .dmg téléchargé : en quarantaine)"
cp -R "$app" "$maison/"
xattr -rw com.apple.quarantine "0081;$(printf %x "$(date +%s)");Safari;" "$maison/WEB SUITE.app"
printf '#!/bin/sh\necho "$@" >> "%s/open.txt"\n' "$faux" > "$faux/open" && chmod +x "$faux/open"
HOME="$maison" PATH="$faux:$PATH" "$maison/WEB SUITE.app/Contents/MacOS/WEB_SUITE"
d="$maison/WEB_SUITE"
for f in bin/web_suite WEB_CAO/bin/web_cao WEB_ANTENNA/bin/web_antenna WEB_3D/bin/web_3d; do
  [ -x "$d/$f" ] || echec "$f absent après installation"
done
[ -x "$d/demarrer_WEB_SUITE.command" ] || echec "demarrer_WEB_SUITE.command absent ou non exécutable"
if xattr -r "$d" | grep -q quarantine; then echec "quarantaine restée sur l'installation"; fi
grep -qx -- "-a Terminal $d/demarrer_WEB_SUITE.command" "$faux/open.txt" || echec "le Terminal n'est pas ouvert sur le lanceur : $(cat "$faux/open.txt")"
# relancer l'application ne recopie rien et rouvre le Terminal
touch "$d/temoin"
HOME="$maison" PATH="$faux:$PATH" "$maison/WEB SUITE.app/Contents/MacOS/WEB_SUITE"
[ -f "$d/temoin" ] && [ "$(wc -l < "$faux/open.txt")" -eq 2 ] || echec "le second lancement a mal tourné"
echo "  installé dans ~/WEB_SUITE, quarantaine levée, Terminal ouvert sur le lanceur"

echo "== Lanceur et outils (local), comme le Terminal ouvre le .command"
HOME="$maison" PATH="$faux:$PATH" sh "$d/demarrer_WEB_SUITE.command" --local --sans-maj >"$journal" 2>&1 </dev/null &
attendre http://127.0.0.1:8100/ || echec "le lanceur ne répond pas"
page=$(curl -sf -m 10 http://127.0.0.1:8100/) || echec "page du lanceur illisible"
grep -qi "web" <<<"$page" || echec "page du lanceur vide"
curl -sf -m 10 -X POST -H "X-WebSuite: 1" -H "Content-Type: application/json" -d '{"id":"tous"}' \
  http://127.0.0.1:8100/api/lancer >/dev/null || echec "/api/lancer refusé"
for port in 8000 8732 8139; do
  attendre "http://127.0.0.1:$port/" || echec "l'outil du port $port ne répond pas"
  code=$(curl -s -m 10 -o /dev/null -w '%{http_code}' "http://127.0.0.1:$port/")
  [ "$code" = 200 ] || echec "l'outil du port $port répond $code"
done
pkill -f "bin/web_(suite|cao|antenna|3d)" || true; sleep 2

echo "== Mode réseau : HTTPS avec l'openssl de macOS (LibreSSL)"
/usr/bin/openssl version
HOME="$maison" PATH="/usr/bin:/bin:/usr/sbin:/sbin:$faux" sh "$d/demarrer_WEB_SUITE.sh" --reseau --sans-maj --sans-navigateur --port 8101 >"$journal" 2>&1 </dev/null &
attendre https://127.0.0.1:8101/ || echec "le lanceur en mode réseau ne répond pas"
[ -f "$maison/.web_tools/tls/ca.pem" ] || echec "autorité TLS non créée"
curl -s -m 10 --cacert "$maison/.web_tools/tls/ca.pem" -o /dev/null https://localhost:8101/ || echec "certificat refusé par curl (autorité du poste)"
echo "  certificat du serveur accepté avec l'autorité du poste"
echo "== Tout marche sur ce Mac"
