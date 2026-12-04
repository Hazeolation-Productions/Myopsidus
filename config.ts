import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseBotConfig } from "./Scripts/config-parser.js";

const configPath = fileURLToPath(new URL("../config.json", import.meta.url));
const parsed: unknown = JSON.parse(readFileSync(configPath, "utf8"));
const config = parseBotConfig(parsed);

export default config;
