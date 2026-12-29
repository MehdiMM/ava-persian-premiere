#!/bin/bash
set -eu
P="$(cd "$(dirname "$0")/.." && pwd)"
T="$(mktemp -d)"
cargo build --manifest-path "$P/Source/tinyasr/Cargo.toml" --target-dir "$T" --release --features c-api --locked --offline
swiftc -parse-as-library -O -swift-version 5 -target arm64-apple-macos13 -import-objc-header "$P/Source/tinyasr/include/tinyasr.h" "$P/Source/Recognize.swift" "$T/release/libtinyasr.a" -o "$P/engine/recognize"
codesign --force --sign - "$P/engine/recognize"
