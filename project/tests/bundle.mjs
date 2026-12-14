import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Script } from 'node:vm'
import { gunzipSync } from 'node:zlib'

const html = readFileSync('Drift Rabat.html', 'utf8')
const {version} = JSON.parse(readFileSync('../package.json', 'utf8'))
assert.ok(html.includes('v' + version + '</div>'), 'Menu version must match package.json')
assert.doesNotMatch(html, /<!--VERSION-->|\bGAME_VERSION\b/)
const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
assert.equal(scripts.length, 1, 'Expected one inline game script')
const [, attributes, code] = scripts[0]
assert.doesNotMatch(attributes, /\bsrc\s*=/i, 'Game must run offline')
assert.doesNotMatch(html, /<!--(?:GAME|LICENSE)-->/)
new Script(code, { filename: 'Drift Rabat.html' })

// Check the actual payload shipped to the browser, including non-ASCII street names.
const payload = code.match(/atob\('([A-Za-z0-9+/=]+)'\)/)
assert.ok(payload, 'Embedded map not found')
const embedded = gunzipSync(Buffer.from(payload[1], 'base64')).toString('utf8')
const source = readFileSync('src/rabat.json', 'utf8').replace(/^\uFEFF/, '')
assert.ok(embedded === source, 'Map differs from the source database')
console.log('Offline script compiled and embedded map verified')
