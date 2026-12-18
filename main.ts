import { buildDossier } from "./vendor/makefun-game.ts";

const root = new URL(".", import.meta.url).pathname;
const output = `${root}output`;

await Deno.mkdir(output, { recursive: true });
await Deno.mkdir(`${output}/game`, { recursive: true });
await Deno.mkdir(`${output}/screenshots`, { recursive: true });

async function copyTree(from: string, to: string): Promise<void> {
  for await (const entry of Deno.readDir(from)) {
    const src = `${from}/${entry.name}`;
    const dst = `${to}/${entry.name}`;
    if (entry.isDirectory) {
      await Deno.mkdir(dst, { recursive: true });
      await copyTree(src, dst);
    } else if (entry.isFile) {
      await Deno.copyFile(src, dst);
    }
  }
}

await copyTree(`${root}game`, `${output}/game`);
await copyTree(`${root}screenshots`, `${output}/screenshots`);

const dossier = await buildDossier({
  root,
  gameDir: `${root}game`,
  screenshotsDir: `${root}screenshots`,
  outputDir: output,
  text_max_bytes: 163840,
});

await Deno.writeTextFile(
  `${output}/dossier.txt`,
  typeof dossier === "string" ? dossier : JSON.stringify(dossier, null, 2),
);

console.log("BACKWATER DUEL ready");
