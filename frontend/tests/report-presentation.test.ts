import { test } from 'node:test'
import assert from 'node:assert/strict'
import { eventGroup, executionLabel, fullTimestamp, integrityPresentation, reportStudents } from '../src/lib/report-presentation.ts'
import type { IntegritySummary } from '../src/lib/submission-contract.ts'
const integrity: IntegritySummary = { score: 100, penalty: 0, penalties: { paste: 0, large_insert: 0, focus: 0, fast_pass: 0 }, badge: 'green', flags: [], focus_losses: 0, telemetry_status: 'recorded' }
test('missing telemetry never presents any score band as clean; API scores stay unchanged', () => {
  for (const badge of ['green', 'amber', 'red'] as const) for (const telemetry_status of ['missing', 'missing_lab_opened'] as const) {
    const value = { ...integrity, badge, telemetry_status }
    assert.deepEqual(integrityPresentation(value), { label: 'Not enough data', tone: 'neutral', icon: 'info' })
    assert.equal(value.score, 100)
  }
  assert.equal(integrityPresentation(integrity).label, 'Low signals')
  assert.equal(integrityPresentation({ ...integrity, badge: 'amber' }).label, 'Needs review')
  assert.equal(integrityPresentation({ ...integrity, badge: 'red' }).label, 'Many signals')
})
test('filters and sorting operate on all loaded rows without mutating the report', () => {
  const students = ['Zoe', 'Amy'].map((full_name, i) => ({ student_id: String(i), email: `${full_name}@example.com`, full_name, enrolled: true, first_pass_at: null, practice_attempt_count: i + 1, accepted_submission_count: 0, remaining_submissions: 1, accepted_submission: null, integrity_scope: 'current_lab' as const, integrity: { ...integrity, telemetry_status: i ? 'recorded' as const : 'missing' as const }, events: [], submissions: [] }))
  assert.equal(reportStudents(students, '', 'all', 'name', false)[0].full_name, 'Amy')
  assert.equal(students[0].full_name, 'Zoe')
  assert.equal(reportStudents(students, '', 'missing', 'name', false).length, 1)
  assert.equal(reportStudents(students, '', 'submitted', 'name', false).length, 0)
  assert.equal(reportStudents(students, 'amy', 'pending', 'practice', true)[0].full_name, 'Amy')
})
test('event groups retain raw categories and statuses have nonblank fallbacks', () => {
  assert.equal(eventGroup('window_blur'), 'focus')
  assert.equal(eventGroup('large_insert'), 'flags')
  assert.equal(eventGroup('run'), 'runs')
  assert.equal(eventGroup('future_event'), 'other')
  assert.equal(executionLabel('ok'), 'Ran successfully')
  assert.equal(executionLabel('new_status'), 'New status')
  assert.ok(fullTimestamp('2026-12-01T09:53:10Z').includes('2026'))
})
