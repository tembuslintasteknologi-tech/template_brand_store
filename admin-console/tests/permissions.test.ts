import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BRANCH_ADMIN_DEFAULTS,
  buildNavItems,
  capabilitiesFor,
  landingPath,
  roleLabel,
} from '../src/lib/permissions';

test('a pusat admin with no catalog yet is treated as holding every scope', () => {
  const capabilities = capabilitiesFor({ role: 'admin' }, null);

  assert.equal(capabilities.isCenterAdmin, true);
  assert.equal(capabilities.canViewDashboard, true);
  assert.equal(capabilities.canViewMonitoring, true);
  assert.equal(capabilities.scopesKnown, false);
  // Plan editing lives on the branch router, so pusat never gets it.
  assert.equal(capabilities.canManageBranchPlans, false);
});

test('a pusat admin is limited by the scopes the server actually grants', () => {
  const capabilities = capabilitiesFor({ role: 'admin' }, ['subsidy.view']);

  assert.equal(capabilities.scopesKnown, true);
  assert.equal(capabilities.canViewDashboard, false);
  assert.equal(capabilities.canViewSubsidy, true);
  assert.equal(capabilities.canViewMonitoring, true);
  assert.equal(capabilities.canManageSubsidy, false);
});

test('a branch admin gets the branch defaults and no pusat surfaces', () => {
  const capabilities = capabilitiesFor({ role: 'branch_admin' }, null);

  assert.equal(capabilities.isBranchAdmin, true);
  assert.equal(capabilities.scopesKnown, true);
  assert.equal(capabilities.canManageBranchPlans, true);
  assert.equal(capabilities.canViewDashboard, false);
  assert.equal(capabilities.canViewMonitoring, false);
  assert.deepEqual([...BRANCH_ADMIN_DEFAULTS], ['subsidy.view', 'subsidy.manage']);
});

test('a customer holds nothing in the console', () => {
  const capabilities = capabilitiesFor({ role: 'customer' }, null);

  assert.equal(capabilities.canViewDashboard, false);
  assert.equal(capabilities.canViewSubsidy, false);
  assert.equal(capabilities.canManageBranchPlans, false);
  assert.equal(capabilities.canViewMonitoring, false);
  assert.equal(landingPath(capabilities), '/tanpa-akses');
});

test('navigation follows the role and never lists a pusat page for a branch admin', () => {
  const branchNav = buildNavItems(capabilitiesFor({ role: 'branch_admin' }, null)).map(
    (item) => item.label
  );
  assert.deepEqual(branchNav, ['Rencana ongkir', 'Performa cabang']);

  const centerNav = buildNavItems(capabilitiesFor({ role: 'admin' }, null)).map(
    (item) => item.label
  );
  assert.deepEqual(centerNav, ['Dashboard', 'Monitoring pusat']);
});

test('the subsidy nav entry does not stay active on performance or monitoring', () => {
  const [plans] = buildNavItems(capabilitiesFor({ role: 'branch_admin' }, null));

  assert.ok(plans);
  assert.equal(plans.match('/subsidy'), true);
  assert.equal(plans.match('/subsidy/new'), true);
  assert.equal(plans.match('/subsidy/performance'), false);
  assert.equal(plans.match('/subsidy/monitoring'), false);
});

test('landing path prefers dashboard, then branch plans, then monitoring', () => {
  assert.equal(landingPath(capabilitiesFor({ role: 'admin' }, null)), '/dashboard');
  assert.equal(landingPath(capabilitiesFor({ role: 'branch_admin' }, null)), '/subsidy');
  assert.equal(
    landingPath(capabilitiesFor({ role: 'admin' }, ['subsidy.view'])),
    '/subsidy/monitoring'
  );
});

test('roleLabel speaks the operator language, not the schema language', () => {
  assert.equal(roleLabel('admin'), 'Admin pusat');
  assert.equal(roleLabel('branch_admin'), 'Admin cabang');
  assert.equal(roleLabel(''), 'Tanpa role');
});
