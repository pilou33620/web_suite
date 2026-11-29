#!/bin/sh
# Fabrique WEB_SUITE-macos-aarch64.dmg (sur un Mac : hdiutil) à partir du dossier WEB_SUITE/ de
# l'archive complète.   usage : scripts/macos/creer_dmg.sh <dossier WEB_SUITE> <fichier .dmg>
set -eu
ici=$(cd "$(dirname "$0")" && pwd)
src=$1; dmg=$2
tmp=$(mktemp -d)
app="$tmp/WEB SUITE.app"
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
cp "$ici/Info.plist" "$app/Contents/"
cp "$ici/WEB_SUITE" "$app/Contents/MacOS/"
cp -R "$src" "$app/Contents/Resources/WEB_SUITE"
# le lanceur du Finder, même si l'archive complète précède son ajout au dépôt
cp "$ici/../../demarrer_WEB_SUITE.command" "$app/Contents/Resources/WEB_SUITE/"
chmod +x "$app/Contents/MacOS/WEB_SUITE" "$app/Contents/Resources/WEB_SUITE/demarrer_WEB_SUITE.command"
# signature ad hoc de tout le paquet (pas de compte développeur Apple : Gatekeeper demandera
# quand même une autorisation, mais la signature est cohérente et vérifiable)
codesign --force --deep --sign - "$app"
codesign --verify --deep --strict "$app"
cp "$ici/LISEZ-MOI.txt" "$tmp/"
ln -s /Applications "$tmp/Applications"
rm -f "$dmg"
hdiutil create -volname "WEB SUITE" -srcfolder "$tmp" -fs HFS+ -format UDZO -ov "$dmg"
rm -rf "$tmp"
