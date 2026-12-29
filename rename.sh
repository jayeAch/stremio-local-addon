cat > ~/fixeps.js <<'EOF'
#!/usr/bin/env node
const fs = require('fs')
const path = require('path')

const args = process.argv.slice(2)
const apply = args.includes('--apply')
const dirs = args.filter(a => a !== '--apply')
if (!dirs.length) {
  console.log('Usage: node fixeps.js <folder>... [--apply]')
  process.exit(1)
}

let count = 0

function walk(dir) {
  let items
  try { items = fs.readdirSync(dir, { withFileTypes: true }) }
  catch (e) { return console.log('SKIP ' + dir + ': ' + e.code) }

  for (const item of items) {
    if (item.name.startsWith('.')) continue
    const from = path.join(dir, item.name)
    if (item.isDirectory()) { walk(from); continue }
    if (!/\.(mkv|mp4|avi|srt|sub)$/i.test(item.name)) continue

    const name = item.name.replace(/(?<![a-z0-9])s(\d{1,2})[ ._-]+e(\d{1,3})(?!\d)/gi,
      (m, s, e) => 'S' + s.padStart(2, '0') + 'E' + e.padStart(2, '0'))
    if (name === item.name) continue

    const to = path.join(dir, name)
    if (fs.existsSync(to)) { console.log('EXISTS, skipped: ' + to); continue }
    console.log(from + '\n  -> ' + name)
    count++
    if (apply) {
      try { fs.renameSync(from, to) }
      catch (e) { console.log('  FAILED: ' + e.code) }
    }
  }
}

dirs.forEach(walk)
console.log(count + (apply ? ' processed' : ' to rename (preview only, add --apply)'))
EOF
node ~/fixeps.js /storage/emulated/0 /storage/882E-17EE
