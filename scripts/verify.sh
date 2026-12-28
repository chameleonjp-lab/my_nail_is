#!/usr/bin/env bash
# Run the source tests from any directory. Build node-only tests under the
# checkout so the native canvas package can be resolved from node_modules.
set -euo pipefail
cd "$(dirname "$0")/.."
build=$(mktemp -d ./.test-XXXXXXXX)
trap 'rm -rf -- "$build"' EXIT
esbuild=$(node -p "require.resolve('esbuild/bin/esbuild')")
"$esbuild" tests/{all,adversarial,optics,drill,models,tool-detail}.mjs --platform=node --format=esm --bundle --external:@napi-rs/canvas --outdir="$build" --out-extension:.js=.mjs
for file in tests/{stroke,designs,collections,works,reflection,microrelief,cpu-gel,patterns,weave,boundaries,lattice,multi-mount,pattern-cover,powder,relief,filigree,jewel-finish,tip-size,care,media,service,technique,verify,transfer,structure,clearance,aftercare,pose-check,photo-lifecycle,mirror,copy-matrix,edit-intent,library,creative-layers,palette-sheet,collection-edits,archive-sets,shape-models,setting-plan,material-layers,curves}.mjs "$build"/{adversarial,drill,models,optics,tool-detail,all}.mjs; do
  echo "$file"
  if [[ "$file" == "$build/all.mjs" && "${1:-}" == "--report" ]]; then
    node --expose-gc --max-old-space-size=256 "$file" --report
  else
    node --expose-gc --max-old-space-size=256 "$file"
  fi
done
echo "Passed 47 suites"
