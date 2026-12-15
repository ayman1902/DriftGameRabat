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

// Check the actual payload shipped to the browser, including non-ASCII street
// names. The whole city is embedded as one compressed map.
const embedded = code.match(/atob\("([A-Za-z0-9+\/=]+)"\)/)
assert.ok(embedded, 'Embedded map not found')
const unpacked = gunzipSync(Buffer.from(embedded[1], 'base64')).toString('utf8')
assert.ok(unpacked === readFileSync('src/rabat.json', 'utf8').replace(/^\uFEFF/, ''), 'Embedded map differs from the source database')
assert.deepEqual(JSON.parse(unpacked).quarters.map(q => q[0]), ['yacoub', 'medina', 'agdal_riad', 'souissi', 'takadoum'])
console.log('Offline script compiled and embedded map verified')
