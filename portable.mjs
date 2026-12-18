import { build } from "esbuild";
import fs from "node:fs";
const result = await build({
  stdin: {
    contents:
      'import React from "react";import {createRoot} from "react-dom/client";import City from "./apps/web/app/City";createRoot(document.getElementById("root")).render(<City/>)',
    resolveDir: process.cwd(),
    loader: "tsx",
  },
  jsx: "automatic",
  metafile: true,
  bundle: true,
  write: false,
  minify: true,
  define: { "process.env.NODE_ENV": '"production"' },
  legalComments: "inline",
});
let css = fs
  .readFileSync("apps/web/app/global.css", "utf8")
  .replaceAll("../../../node_modules/", "")
  .replace('@import "tailwindcss";', "")
  .replace(
    /url\(['"]?(@fontsource-variable[^'")]+)['"]?\)/g,
    (_, path) =>
      "url(data:font/woff2;base64," +
      fs.readFileSync("node_modules/" + path).toString("base64") +
      ")",
  );
const owners = new Set([
  "@fontsource-variable/space-grotesk",
  "@fontsource-variable/inter",
]);
for (const path of Object.keys(result.metafile.inputs)) {
  const parts = path.split("node_modules/").at(-1).split("/");
  if (path.includes("node_modules/"))
    owners.add(
      parts[0].startsWith("@") ? parts.slice(0, 2).join("/") : parts[0],
    );
}
let notices = "";
for (const pkg of owners) {
  const base = "node_modules/" + pkg + "/";
  if (!fs.existsSync(base + "package.json")) continue;
  const { version, license, author } = JSON.parse(
    fs.readFileSync(base + "package.json", "utf8"),
  );
  const lic = fs.readdirSync(base).find((f) => /^licen[sc]e(\..*)?$/i.test(f));
  notices +=
    "\n" +
    pkg +
    " " +
    version +
    " · " +
    license +
    "\n" +
    (lic
      ? fs.readFileSync(base + lic, "utf8")
      : JSON.stringify(author || pkg + " contributors")) +
    "\n";
}
notices = notices.replace(/\r/g, "").replace(/[ \t]+$/gm, "");
fs.writeFileSync("docs/DEPENDENCIES.txt", notices);
fs.writeFileSync(
  "../CodeCity-Launch.html",
  '<!doctype html><html lang="en" data-portable><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>CodeCity · Explore your GitHub skyline</title><meta name="description" content="Turn any public GitHub profile into a 3D island. Drive its streets, compare friends and discover developers."><meta property="og:title" content="CodeCity · Your code. Your city."><meta property="og:description" content="Build your city with a GitHub username and explore the community leaderboard."><meta property="og:type" content="website"><style>' +
    css +
    '</style></head><body><div id="root"></div><script>' +
    result.outputFiles[0].text.replaceAll(/<\/script/gi, "<\\/script") +
    "</script><template>" +
    notices.replaceAll("&", "&amp;").replaceAll("<", "&lt;") +
    "</template></body></html>",
);
fs.mkdirSync("dist", { recursive: true });
fs.copyFileSync("../CodeCity-Launch.html", "dist/index.html");
fs.writeFileSync("dist/.nojekyll", "");
fs.copyFileSync("docs/codecity.png", "dist/codecity.png");
const address = process.env.SITE_URL;
if (address) {
  const image = new URL("codecity.png", address.replace(/\/?$/, "/"));
  if (image.protocol !== "https:" || image.username || image.password)
    throw new Error("Use a public HTTPS address for SITE_URL");
  const document = fs.readFileSync("dist/index.html", "utf8");
  fs.writeFileSync(
    "dist/index.html",
    document.replace(
      "<head>",
      '<head><meta property="og:image" content="' +
        image.href.replaceAll("&", "&amp;").replaceAll('"', "&quot;") +
        '"><meta property="og:image:alt" content="The Skyport demo of CodeCity"><meta name="twitter:card" content="summary_large_image">',
    ),
  );
}
