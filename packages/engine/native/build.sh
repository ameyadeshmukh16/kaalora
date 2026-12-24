#!/usr/bin/env bash
# Compiles Swiss Ephemeris 2.10.03 + the KAALORA shim to WebAssembly.
# Runs inside the pinned emscripten/emsdk image (see build-wasm.mjs); the repo is mounted at /src.
set -euo pipefail

NATIVE=packages/engine/native
OUT=${OUT_DIR:-packages/engine/wasm}
mkdir -p "$OUT"

SWE_SRC=(swedate swehouse swejpl swemmoon swemplan sweph swephlib swecl swehel)
SOURCES=("$NATIVE/kaalora_shim.c")
for f in "${SWE_SRC[@]}"; do SOURCES+=("$NATIVE/swisseph/$f.c"); done

EXPORTS='["_k_version","_k_set_ephe_path","_k_set_sid_mode","_k_close","_k_calc_ut","_k_calc_tt","_k_rise_trans","_k_houses_ex","_k_deltat_ex","_k_get_ayanamsa_ex_ut","_malloc","_free"]'
RUNTIME='["FS","HEAPF64","HEAPU8","UTF8ToString","stringToUTF8"]'

emcc "${SOURCES[@]}" \
  -O3 \
  -w \
  -sMODULARIZE=1 \
  -sEXPORT_ES6=1 \
  -sEXPORT_NAME=createSwissEph \
  -sENVIRONMENT=web,worker,node \
  -sALLOW_MEMORY_GROWTH=1 \
  -sSTACK_SIZE=1048576 \
  -sFORCE_FILESYSTEM=1 \
  -sEXPORTED_FUNCTIONS="$EXPORTS" \
  -sEXPORTED_RUNTIME_METHODS="$RUNTIME" \
  -o "$OUT/swisseph.mjs"

emcc --version | head -n 1 > "$OUT/.emcc-version"
