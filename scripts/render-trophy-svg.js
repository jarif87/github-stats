import "dotenv/config";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { GithubApiService } from "../src/Services/GithubApiService.js";
import { Card } from "../src/card.js";
import { getTrophyTheme } from "../src/common/themeRegistry.js";

const [username, outputPath = "./assets/trophy.svg", themeName = "default"] =
  process.argv.slice(2);

/**
 *
 */
async function main() {
  if (!username) {
    console.error(
      "Usage: node ./scripts/render-trophy-svg.js USERNAME [OUTPUT_PATH] [THEME]",
    );
    process.exitCode = 1;
    return;
  }

  console.log("Starting trophy render...");
  console.log("Username:", username);
  console.log("Output path:", outputPath);
  console.log("Theme:", themeName);

  const service = new GithubApiService();
  const userInfo = await service.requestUserInfo(username);

  if (!userInfo || userInfo.totalCommits === undefined) {
    console.error(
      "Failed to fetch user info. Check token, username and rate limits.",
    );
    process.exitCode = 2;
    return;
  }

  const card = new Card([], [], -1, 10, 115, 10, 10, false, false);
  const theme = getTrophyTheme(themeName);
  const svg = card.render(userInfo, theme);

  try {
    const directory = dirname(outputPath);
    if (directory) {
      await mkdir(directory, { recursive: true });
    }
  } catch {
    console.error("Failed to create directory. No permission?");
    process.exitCode = 3;
    return;
  }

  await writeFile(outputPath, svg, "utf8");
  console.log(`Wrote ${outputPath}`);
}

await main();
