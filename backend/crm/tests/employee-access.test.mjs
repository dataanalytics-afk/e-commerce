import test from 'node:test';
import assert from 'node:assert/strict';
import { canEmployeeSignIn, mayDiscardEmployeeReference } from '../src/modules/common/auth/employee-access.ts';

test('only active employees can sign in or refresh', () => {
  assert.equal(canEmployeeSignIn('active'), true);
  for (const status of ['inactive', 'terminated', 'on_leave', '', null, undefined]) {
    assert.equal(canEmployeeSignIn(status), false);
  }
});

test('permanent deletion only discards session tokens and the employee identity row', () => {
  assert.equal(mayDiscardEmployeeReference('public', 'users', 'refresh_tokens'), true);
  assert.equal(mayDiscardEmployeeReference('public', 'users', 'employees'), true);
  for (const [schema, parent, table] of [
    ['public', 'users', 'orders'],
    ['public', 'users', 'admin_audit'],
    ['public', 'employees', 'employee_files'],
    ['public', 'employees', 'attendance'],
    ['other', 'users', 'refresh_tokens'],
  ]) assert.equal(mayDiscardEmployeeReference(schema, parent, table), false);
});
