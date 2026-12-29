cd ~/stremio-local-addon
cat > lib/subtitles.js <<'EOF'
const BASE = 'https://opensubtitles-v3.strem.io/subtitles/'

async function attach(streams, type, id) {
	if (!streams.length) return streams
	try {
		const res = await fetch(BASE + type + '/' + id + '.json', { signal: AbortSignal.timeout(6000) })
		const all = (await res.json()).subtitles || []
		const subs = all.filter(s => s.lang === (process.env.SUB_LANG || 'eng')).slice(0, 5)
		console.log('SUBS ' + id + ': ' + subs.length)
		streams.forEach(s => { s.subtitles = subs })
	} catch (e) {
		console.log('SUBS failed: ' + e.message)
	}
	return streams
}

module.exports = { attach }
EOF
node -e '
const fs = require("fs"), f = "lib/streamHandler.js"
let s = fs.readFileSync(f, "utf8")
if (!s.includes("./subtitles")) {
  const old = "cb(null, { streams: streams })"
  if (!s.includes(old)) throw new Error("line not found, nothing changed")
  s = s.replace(old, "require(\x27./subtitles\x27).attach(streams, args.type, args.id).then(() => cb(null, { streams: streams }))")
  fs.writeFileSync(f, s)
}
console.log("patched")
'
pm2 restart droidfiles
