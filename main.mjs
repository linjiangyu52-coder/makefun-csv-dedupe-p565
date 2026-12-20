// In-place compaction after a single split.
//
// One split turns the file into lines; survivors are then compacted
// back into that same array behind the pinned header, so the only
// allocations are the split itself, one Set, and the final join.
// A row is new exactly when adding it grows the Set, which makes
// each row cost a single hash probe instead of a has()+add() pair.
// The header never enters the Set: a data row that happens to equal
// the header is kept once, like any other first occurrence.
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";

function dedupe(text) {
  if (text === "") return "";
  const lines = text.split("\n");
  // A final newline leaves one empty tail segment: that is the
  // ignored trailing empty line, not a data row. A second empty
  // segment before it is a real empty row and dedupes normally.
  if (lines[lines.length - 1] === "") lines.pop();

  // CRLF input: compare and emit rows without the carriage return.
  // The includes() probe keeps plain LF files on the fast path.
  const crlf = text.includes("\r");
  if (crlf && lines[0].endsWith("\r")) lines[0] = lines[0].slice(0, -1);

  const seen = new Set();
  let write = 1; // lines[0] is the header, always kept, never probed
  for (let read = 1; read < lines.length; read++) {
    let row = lines[read];
    if (crlf && row.endsWith("\r")) row = row.slice(0, -1);
    const before = seen.size;
    seen.add(row);
    if (seen.size !== before) lines[write++] = row;
  }
  lines.length = write;
  return lines.join("\n") + "\n";
}

function run(inputPath, outputPath) {
  writeFileSync(outputPath, dedupe(readFileSync(inputPath, "utf8")));
}

const arg = process.argv[2];
if (arg) {
  // Explicit file: node main.mjs /input/<id>.in [/output/<id>.out]
  const out = process.argv[3] ??
    arg.replace("/input/", "/output/").replace(/\.in$/, ".out");
  run(arg, out);
} else {
  // Judge layout: every /input/<id>.in becomes /output/<id>.out.
  mkdirSync("/output", { recursive: true });
  for (const name of readdirSync("/input")) {
    if (name.endsWith(".in")) {
      run(`/input/${name}`, `/output/${name.slice(0, -3)}.out`);
    }
  }
}
