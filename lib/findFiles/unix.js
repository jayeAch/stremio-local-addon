const child = require('child_process')
const events = require('events')
const fs = require('fs')
const readline = require('readline')

const isAndroid = fs.existsSync('/system/build.prop')

function readable(dir) {
	try {
		fs.readdirSync(dir)
		return true
	} catch (e) {
		return false
	}
}

// Internal storage plus every mounted SD card / USB drive
function androidVolumes() {
	const found = new Set(['/storage/emulated/0'])
	const volume = /\/(?:storage|mnt\/media_rw)\/([^\/\s]+)/g

	// /storage itself is often not listable, so also check the mount table
	try {
		const mounts = fs.readFileSync('/proc/mounts', 'utf8')
		let m
		while ((m = volume.exec(mounts))) found.add('/storage/' + m[1])
	} catch (e) {}

	try {
		fs.readdirSync('/storage').forEach(function(name) { found.add('/storage/' + name) })
	} catch (e) {}

	found.delete('/storage/emulated')
	found.delete('/storage/self')
	return Array.from(found)
}

function getRoots() {
	let roots
	if (process.env.MEDIA_DIRS) roots = process.env.MEDIA_DIRS.split(':').filter(Boolean)
	else if (isAndroid) roots = androidVolumes()
	else roots = [process.env.HOME]
	return roots.filter(readable)
}

function findArgs(roots) {
	return ['-L'].concat(roots, [
		'-maxdepth', '8',
		// skip hidden folders and app data
		'(', '-name', '.*', '-o', '-name', 'node_modules', '-o', '-path', '*/Android/data', '-o', '-path', '*/Android/obb', ')',
		'-prune', '-o',
		'-type', 'f',
		'(', '-iname', '*.torrent', '-o', '-iname', '*.mp4', '-o', '-iname', '*.mkv', '-o', '-iname', '*.avi', ')',
		'-print',
	])
}

function findFilesUnix() {
	const ev = new events.EventEmitter()

	setImmediate(function() {
		const roots = getRoots()
		if (!roots.length) {
			console.log('No readable media folders. On Termux run termux-setup-storage or set MEDIA_DIRS.')
			return ev.emit('finished')
		}
		console.log('Scanning: ' + roots.join(', '))

		const p = child.spawn('find', findArgs(roots), { stdio: ['ignore', 'pipe', 'ignore'] })
		p.on('error', function(err) { console.log('find failed: ' + err.message) })

		readline.createInterface({ input: p.stdout })
			.on('line', function(line) { ev.emit('file', line) })
			.on('close', function() { ev.emit('finished') })
	})

	return ev
}

module.exports = findFilesUnix
