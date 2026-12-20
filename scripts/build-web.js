const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const output = path.join(root, "www");

fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });

for (const entry of ["index.html", "manifest.webmanifest", "sw.js", "icons"]) {
  const source = path.join(root, entry);
  const destination = path.join(output, entry);
  if (!fs.existsSync(source)) {
    throw new Error("Required web asset is missing: " + entry);
  }
  fs.cpSync(source, destination, { recursive: true });
}

console.log("SAMBATH AI MUSIC web assets prepared in ./www");
