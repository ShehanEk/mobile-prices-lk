import assert from 'node:assert/strict'
import { test } from 'node:test'

import { finishes, phoneLook, slabLabel, thumb } from './phone-art'

test('a model we know gets its own camera layout', () => {
  assert.equal(phoneLook('Samsung', 'Galaxy S26 Ultra').back, 's26u')
  assert.equal(phoneLook('Apple', 'iPhone 17 Pro Max').back, 'i17pm')
  assert.equal(phoneLook('Samsung', 'Galaxy A16 5G').back, 'trio')
})

test('a model we do not know is a plain slab, never a near match', () => {
  for (const [brand, model] of [
    ['Honor', '600'],
    ['Apple', 'iPhone 17e'],
    ['Apple', 'iPhone Air'],
    ['Samsung', 'Galaxy S26 Ultra Max'],
    ['Google', 'Pixel 9 Pro Fold'],
    ['Xiaomi', 'Galaxy S26 Ultra'],
  ]) {
    assert.deepEqual([phoneLook(brand, model).back, phoneLook(brand, model).front], ['plain', 'bare'], `${brand} ${model}`)
  }
})

test('a slab carries the model number, not the network', () => {
  assert.equal(slabLabel('600'), '600')
  assert.equal(slabLabel('Galaxy A07 5G'), 'A07')
  assert.equal(slabLabel('Redmi Note 15 Pro Plus'), '15')
  assert.equal(slabLabel('Phone (3a)'), '3a')
  assert.equal(slabLabel('iPhone Air'), 'Air')
})

test('colour names become swatches; the first real colour leads and unknown names are left out', () => {
  const f = finishes('Acme One', 'Titanium Black, Cobalt Violet, Zzyzx, White')
  assert.deepEqual(f.map((x) => x.name), ['Cobalt Violet', 'Titanium Black', 'White'])
})

test('two names for one shade give one swatch', () => {
  assert.equal(finishes('Acme One', 'Black, Phantom Black').length, 1)
})

test('with no colour list there is one unnamed finish, the same every time', () => {
  const [a] = finishes('Acme One', null)
  assert.equal(a.name, null)
  assert.deepEqual(finishes('Acme One', ''), [a])
  assert.equal(thumb('Acme', 'Acme One', null).base, a.base)
})
