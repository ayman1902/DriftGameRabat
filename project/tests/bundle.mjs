import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Script } from 'node:vm'
import { gunzipSync } from 'node:zlib'

const html = readFileSync('Rabat Rush.html', 'utf8')
const {version} = JSON.parse(readFileSync('../package.json', 'utf8'))
assert.ok(html.includes('v' + version + '</div>'), 'Menu version must match package.json')
assert.doesNotMatch(html, /<!--VERSION-->|\bGAME_VERSION\b/)
const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
assert.equal(scripts.length, 1, 'Expected one inline game script')
const [, attributes, code] = scripts[0]
assert.doesNotMatch(attributes, /\bsrc\s*=/i, 'Game must run offline')
assert.doesNotMatch(html, /<!--(?:GAME|LICENSE)-->/)
new Script(code, { filename: 'Rabat Rush.html' })

// Check the actual payloads shipped to the browser, including non-ASCII street
// names. Every Rabat quarter is embedded as its own compressed map.
const embedded = code.match(/const maps=(\{[^}]*\});/)
assert.ok(embedded, 'Embedded maps not found')
const maps = JSON.parse(embedded[1])
assert.deepEqual(Object.keys(maps), ['yacoub', 'agdal_riad', 'souissi', 'takadoum', 'medina'])
for (const [quarter, payload] of Object.entries(maps)) {
  const unpacked = gunzipSync(Buffer.from(payload, 'base64')).toString('utf8')
  const source = readFileSync('src/maps/' + quarter + '.json', 'utf8').replace(/^\uFEFF/, '')
  assert.ok(unpacked === source, quarter + ' map differs from the source database')
}
console.log('Offline script compiled and embedded maps verified')
