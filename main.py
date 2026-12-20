"""Write the entered Node program (main.mjs) to /output/entry.txt.

The program splits once and compacts survivors back into the same
array behind the pinned header; a row is new exactly when adding it
grows the Set, so each row costs a single hash probe.
"""
import sys
from pathlib import Path

PROGRAM = r'''// In-place compaction after a single split: survivors reuse the
// split array; a row is new exactly when adding it grows the Set,
// so each row costs one hash probe. Header pinned, never probed.
import{readFileSync,writeFileSync,readdirSync,mkdirSync}from"node:fs";
function dedupe(text){
 if(!text)return"";
 const lines=text.split("\n");
 if(lines.at(-1)==="")lines.pop(); // trailing empty line, not a row
 const crlf=text.includes("\r");
 if(crlf&&lines[0].endsWith("\r"))lines[0]=lines[0].slice(0,-1);
 const seen=new Set();let w=1;
 for(let r=1;r<lines.length;r++){
  let row=lines[r];
  if(crlf&&row.endsWith("\r"))row=row.slice(0,-1);
  const n=seen.size;seen.add(row);
  if(seen.size!==n)lines[w++]=row;
 }
 lines.length=w;
 return lines.join("\n")+"\n";
}
mkdirSync("/output",{recursive:true});
for(const f of readdirSync("/input"))
 if(f.endsWith(".in"))
  writeFileSync(`/output/${f.slice(0,-3)}.out`,
   dedupe(readFileSync(`/input/${f}`,"utf8")));
'''

out = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("/output/entry.txt")
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(PROGRAM, encoding="utf-8")
