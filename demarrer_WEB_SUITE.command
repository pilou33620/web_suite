#!/bin/sh
# Lancement de WEB_SUITE sur Mac : double-clic dans le Finder, qui l'ouvre dans le Terminal.
exec sh "$(dirname "$0")/demarrer_WEB_SUITE.sh" "$@"
