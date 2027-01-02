"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const themeJs = fs.readFileSync("theme.js", "utf8");
const css = fs.readFileSync("preview-parity.css", "utf8");

test("Preview parity stylesheet is registered once and loaded after the base theme", () => {
  assert.equal((themeJs.match(/sambath-preview-parity-styles/g) || []).length, 1);
  assert.match(themeJs, /link\.rel\s*=\s*["']stylesheet["']/);
  assert.match(themeJs, /link\.href\s*=\s*["']\.\/preview-parity\.css["']/);
  assert.match(themeJs, /document\.getElementById\(id\)/);
});

test("Preview parity stylesheet defines both approved themes", () => {
  assert.match(css, /:root\[data-theme=["']dark["']\]/);
  assert.match(css, /:root\[data-theme=["']light["']\]/);
  assert.match(css, /--bg:#100d19/);
  assert.match(css, /--bg:#f6f3f9/);
});

test("Profile avatar stays circular and avoids a decorative glow", () => {
  assert.match(css, /\.sambath-profile-trigger\s*\{[^}]*box-shadow:none/s);
  assert.match(css, /\.sambath-profile-trigger img\s*\{[^}]*border-radius:50%/s);
  assert.match(css, /\.sambath-profile-trigger:focus-visible/);
});


test("My Music cover artwork is centered and fills a square slot without distortion", () => {
  const coverCss = fs.readFileSync("song-cover-preview-parity.css", "utf8");
  assert.match(coverCss, /#songsList \.library-song-card > \.library-song-cover\s*\{[^}]*align-self:center/s);
  assert.match(coverCss, /#songsList \.library-song-card > \.library-song-cover\s*\{[^}]*justify-self:center/s);
  assert.match(coverCss, /#songsList \.library-song-card > \.library-song-cover > img\s*\{[^}]*object-fit:cover/s);
  assert.match(coverCss, /#songsList \.library-song-card > \.library-song-cover > img\s*\{[^}]*object-position:50% 50%/s);
});
