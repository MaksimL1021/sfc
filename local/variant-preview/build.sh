#!/bin/sh
set -eu
cd "$(dirname "$0")"
export NODE_PATH="${NODE_PATH:-$PWD/../../frontend/landing/node_modules}"
npx --yes esbuild@0.28.0 screen.jsx --bundle --minify --jsx=automatic --tsconfig=../../frontend/landing/tsconfig.json --define:process.env.NODE_ENV='"production"' --outfile=cache/app.js
