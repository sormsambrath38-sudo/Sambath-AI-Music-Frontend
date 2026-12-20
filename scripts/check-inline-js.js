const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const htmlPath = path.resolve(__dirname, "..", "index.html");
const html = fs.readFileSync(htmlPath, "utf8");
const tags = [...html.matchAll(/<script\\b([^>]*)>([\\s\\S]*?)<\\/script>/gi)];
let checked = 0;

for (let index = 0; index < tags.length; index += 1) {
  const attributes = tags[index][1] || "";
  const source = tags[index][2] || "";
  if (/\\bsrc\\s*=/i.test(attributes) || !source.trim()) continue;

  const typeMatch = attributes.match(/\\btype\\s*=\\s*["']([^"']+)["']/i);
  const type = (typeMatch?.[1] || "").toLowerCase();
  if (type && !["text/javascript", "application/javascript", "module"].includes(type)) continue;
  if (type === "module" && /\\b(import|export)\\s/m.test(source)) {
    console.warn("SKIP module script with import/export syntax; browser module parsing is required.");
    continue;
  }

  new vm.Script(source, { filename: "index.html inline script #" + (index + 1) });
  checked += 1;
}

console.log("Inline JavaScript syntax passed (" + checked + " script blocks checked).");
