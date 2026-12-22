#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
npm run build
node_modules/.bin/esbuild worker.js --bundle --format=esm --outfile=dist/_worker.js
