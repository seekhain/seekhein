import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkUploadFile, filesMayBeSwapped, fileLimit } from '../src/lib/upload-file-checks.ts'
test('file checks preserve exact files and reject only known invalid contents and sizes', async () => {
  for (const content of ['', ' \n ', '\0', new Uint8Array([0xff]), 'x'.repeat(65537)]) {
    assert.ok((await checkUploadFile('starter', new File([content], 'starter.py'))).error)
  }
  const file = new File(['# 😀\r\nx = 1\n'], 'anything.txt')
  const result = await checkUploadFile('starter', file)
  assert.equal(result.file, file)
  assert.equal(result.text, '# 😀\r\nx = 1\n')
  assert.equal(result.error, undefined)
  assert.equal(fileLimit('instructions'), 1048576)
  assert.equal((await checkUploadFile('starter', new File(['x'.repeat(65536)], 's.py'))).error, undefined)
})
test('test style and swapped files are hints only', async () => {
  const bare = await checkUploadFile('tests', new File(['def test_add():\n    expect(1)\n'], 'tests.py'))
  assert.equal(bare.error, undefined)
  assert.equal(bare.warnings.length, 1)
  const text = 'import unittest\nclass TestAdd(unittest.TestCase):\n    def test_add(self):\n        self.assertEqual(1, 1)\n'
  assert.equal((await checkUploadFile('tests', new File([text], 'tests.py'))).warnings.length, 0)
  assert.equal(filesMayBeSwapped('def add(a,b): return a+b', text), true)
  assert.equal(filesMayBeSwapped(text, 'def add(a,b): return a+b'), false)
})
