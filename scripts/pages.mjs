import { copyFile, mkdir, writeFile } from "node:fs/promises";

// GitHub Pages sert des répertoires, sans réécriture des URL côté serveur.
const routes = ["3e", "3e/automatismes", "3e/epreuve", "3e/defi", "4e", "5e", "6e",
  "partage", "prof", "prof/scan"];
for (const path of routes) {
  await mkdir("dist/" + path, { recursive: true });
  await copyFile("dist/index.html", "dist/" + path + "/index.html");
}
await writeFile("dist/.nojekyll", "");
