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
