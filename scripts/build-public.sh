#!/bin/sh
set -eu

project_root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
output_dir="$project_root/dist"

rm -rf "$output_dir"
mkdir -p "$output_dir"
cp "$project_root/index.html" "$project_root/app.js" "$project_root/styles.css" "$output_dir/"
cp -R "$project_root/about" "$project_root/content" "$output_dir/"
mkdir -p "$output_dir/assets/maps"
cp "$project_root/assets/maps/china-provinces.svg" "$project_root/assets/maps/world.svg" "$output_dir/assets/maps/"
mkdir -p "$output_dir/images"
cp "$project_root"/images/*.jpg "$output_dir/images/"
cp -R "$project_root/images/albums" "$output_dir/images/"
