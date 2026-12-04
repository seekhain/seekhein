export const uploadFields = ['instructions', 'starter', 'tests', 'solution'] as const
export type UploadField = typeof uploadFields[number]
export const fileLimit = (field: UploadField) => field === 'instructions' ? 1_048_576 : 65_536
export const limitLabel = (field: UploadField) => field === 'instructions' ? '1 MiB' : '64 KiB'
export type FileCheck = { file: File; text?: string; error?: string; warnings: string[] }
export async function checkUploadFile(field: UploadField, file: File): Promise<FileCheck> {
  const result: FileCheck = { file, warnings: [] }
  if (!file.size) return { ...result, error: 'This file is empty.' }
  if (file.size > fileLimit(field)) return { ...result, error: `File exceeds the ${limitLabel(field)} limit.` }
  let text: string
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer()) }
  catch { return { ...result, error: 'Could not read valid UTF-8 text from this file.' } }
  if (text.includes('\0')) return { ...result, error: 'File contains null characters.' }
  if (!text.trim()) return { ...result, error: 'File contains only whitespace.' }
  result.text = text
  if (field === 'tests' && (!/class\s+\w+\s*\([^)]*(?:unittest\.)?TestCase\b/.test(text) || /^(?:async\s+)?def\s+test_\w*\s*\(/m.test(text) || /\bexpect\s*\(/.test(text))) {
    result.warnings.push('Hint: this may not run. Use unittest.TestCase methods; bare test_* functions and expect(...) are incompatible. The server makes the final check.')
  }
  return result
}
export function filesMayBeSwapped(tests?: string, solution?: string) {
  return !!tests && !!solution && !/\b(?:import\s+unittest|from\s+unittest\s+import)\b/.test(tests) && /\bunittest\.TestCase\b/.test(solution)
}
