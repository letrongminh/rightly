// Lưu trạng thái dự án vào một file JSON, ghi nguyên tử (tmp + rename).
import fs from "node:fs";
import path from "node:path";

export function openStore(dir, project) {
  const file = path.join(dir, `${project}.state.json`);
  fs.mkdirSync(dir, { recursive: true });
  const blank = { version: 4, project, threads: {}, nodes: {}, seeds: {}, rules: {}, removed: [], outcomes: {}, replies: {}, runs: [] };
  const state = fs.existsSync(file) ? Object.assign(blank, JSON.parse(fs.readFileSync(file, "utf8"))) : blank;
  return {
    state, file,
    save() { const tmp = file + ".tmp"; fs.writeFileSync(tmp, JSON.stringify(state)); fs.renameSync(tmp, file); },
  };
}
