import fs from "node:fs";
import path from "node:path";

const sourcePath = "/Users/xun/Desktop/捷众权哥_大众奥迪专修_全部视频文案.md";
const outputDir = path.join(process.cwd(), "knowledge", "权哥风格");

fs.mkdirSync(outputDir, { recursive: true });

const markdown = fs.readFileSync(sourcePath, "utf8");
const rows = markdown
  .split(/\r?\n/)
  .filter((line) => /^\|\s*\d+\s*\|/.test(line));

let count = 0;

for (const row of rows) {
  const columns = row.split("|").map((item) => item.trim());
  const index = columns[1];
  const videoId = columns[2];
  const copy = columns[3];
  const link = columns[4];

  if (!index || !copy) {
    continue;
  }

  const cleanName =
    copy
      .replace(/#[^#]+/g, "")
      .replace(/[\\/:*?"<>|\s]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 38) || `video-${index}`;

  const fileName = `${String(index).padStart(3, "0")}-${cleanName}.txt`;
  const content = [
    `序号：${index}`,
    `视频ID：${videoId}`,
    `视频文案：${copy}`,
    `链接：${link}`,
  ].join("\n");

  fs.writeFileSync(path.join(outputDir, fileName), content, "utf8");
  count += 1;
}

console.log(`created ${count} txt files`);
