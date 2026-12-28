// Run with Node 22 or newer. Checks only files shipped by the editor.
import { readFileSync, statSync, readdirSync } from 'node:fs'
import { strict as assert } from 'node:assert'
const root = new URL('../dist/', import.meta.url)
const at = name => new URL(name, root)
const html = readFileSync(at('index.html'), 'utf8')
for (const id of ['startNew','goLearn','workCount','worksNote','mix','photo','target','shot','newHex','home','saveShot','shareShot','shotStatus','setList','openShoot','setOpen','photograph']) {
  assert.equal(html.split('id="' + id + '"').length, 2, id)
}
for (const name of ['style.css','studio.js','film-controls.css','guide.mp4','technique.mp4','guide.webp','technique.webp','arts.webp','samples.webp','THREE-LICENSE.txt']) {
  assert(statSync(at(name)).size > 100, name)
}
for (const hand of ['R', 'L']) {
  const glb = readFileSync(at('Salon_' + hand + '.glb'))
  assert.equal(glb.toString('ascii', 0, 4), 'glTF')
  assert.equal(glb.readUInt32LE(8), glb.length)
  assert.equal(JSON.parse(readFileSync(at(hand+'.json'))).length, 5)
}
const files = readdirSync(at('sets/'))
const sets = files.filter(f=>f.endsWith('.webp') && !f.endsWith('-small.webp'))
assert(sets.length >= 9)
for (const f of sets) assert(files.includes(f.replace('.webp', '-small.webp')))
assert.equal(JSON.parse(readFileSync(at('book.json'))).length, 4)
console.log('Both hands, both videos, reference book, editor controls and', sets.length, 'designs present.')
