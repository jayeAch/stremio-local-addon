const fs = require('fs')
const http = require('http')
const path = require('path')

const PORT = Number(process.env.FILE_PORT) || 1223
// Set HOST to the Shield's LAN IP to play from other devices
const HOST = process.env.HOST || '127.0.0.1'

const TYPES = { '.mp4': 'video/mp4', '.mkv': 'video/x-matroska', '.avi': 'video/x-msvideo' }

function urlFor(filePath) {
	return 'http://' + HOST + ':' + PORT + '/' + Buffer.from(filePath).toString('base64') + '/' + encodeURIComponent(path.basename(filePath))
}

function parseRange(header, size) {
	const m = /^bytes=(\d*)-(\d*)$/.exec(header || '')
	if (!m || (!m[1] && !m[2])) return null
	const start = m[1] ? Number(m[1]) : Math.max(size - Number(m[2]), 0)
	const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1
	return { start: start, end: end }
}

// isAllowed limits serving to files the addon has indexed
function start(isAllowed) {
	const server = http.createServer(function(req, res) {
		const encoded = req.url.slice(1, req.url.lastIndexOf('/'))
		const filePath = Buffer.from(encoded, 'base64').toString()

		if (!isAllowed(filePath)) {
			res.writeHead(404)
			return res.end()
		}

		fs.stat(filePath, function(err, stat) {
			if (err) {
				res.writeHead(404)
				return res.end()
			}

			const headers = {
				'Content-Type': TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
				'Accept-Ranges': 'bytes',
				'Access-Control-Allow-Origin': '*',
			}
			const range = parseRange(req.headers.range, stat.size)

			if (range && range.start > range.end) {
				res.writeHead(416, { 'Content-Range': 'bytes */' + stat.size })
				return res.end()
			}

			const from = range ? range.start : 0
			const to = range ? range.end : stat.size - 1
			headers['Content-Length'] = to - from + 1
			if (range) headers['Content-Range'] = 'bytes ' + from + '-' + to + '/' + stat.size
			res.writeHead(range ? 206 : 200, headers)

			if (req.method === 'HEAD' || !stat.size) return res.end()

			const stream = fs.createReadStream(filePath, { start: from, end: to })
			stream.on('error', function() { res.destroy() })
			res.on('close', function() { stream.destroy() })
			stream.pipe(res)
		})
	})

	server.on('error', function(err) { console.log('file server: ' + err.message) })
	server.listen(PORT, HOST)
	return server
}

module.exports = { start, urlFor }
