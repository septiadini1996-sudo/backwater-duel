// BACKWATER DUEL — every card you throw away sails straight to your rival.
// What you discard arms the other captain, so choose each jettison with care.
import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildDossier } from "./vendor/makefun-game.ts";

const harbor = decodeURIComponent(new URL(".", import.meta.url).pathname);
const dock = process.env.MAKEFUN_OUTPUT_DIR ?? process.env.OUTPUT_DIR ?? "/output";

mkdirSync(dock, { recursive: true });
cpSync(join(harbor, "game"), join(dock, "game"), { recursive: true });
cpSync(join(harbor, "screenshots"), join(dock, "screenshots"), { recursive: true });

const ledger = JSON.stringify(buildDossier(harbor, { text_max_bytes: 163840 }));
writeFileSync(join(dock, "dossier.json"), ledger);
console.log(`BACKWATER DUEL ready — dossier ${Buffer.byteLength(ledger)} bytes`);
