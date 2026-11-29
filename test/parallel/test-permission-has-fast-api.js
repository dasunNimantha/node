// Flags: --permission --allow-fs-read=* --allow-fs-write=* --allow-natives-syntax --expose-internals --no-warnings
'use strict';

const common = require('../common');
const assert = require('assert');
const dc = require('diagnostics_channel');
const { internalBinding } = require('internal/test/binding');

// Test that process.permission.has() uses the V8 fast API path.

const denied = [];
dc.subscribe('node:permission-model:child', (msg) => denied.push(msg));

function testHasScope() {
  assert.strictEqual(process.permission.has('fs.read', '/tmp/permission-has'), true);
  assert.strictEqual(process.permission.has('fs.write', '/tmp'), true);
  assert.strictEqual(process.permission.has('fs.read', '/nonexistent'), true);
  assert.strictEqual(process.permission.has('fs.read'), true);
  assert.strictEqual(process.permission.has('fs.write'), true);
  assert.strictEqual(process.permission.has('child'), false);
  assert.strictEqual(process.permission.has('worker'), false);
  assert.strictEqual(process.permission.has('invalid-key'), false);
}

eval('%PrepareFunctionForOptimization(testHasScope)');
testHasScope();
testHasScope();
eval('%OptimizeFunctionOnNextCall(testHasScope)');
testHasScope();
// The first optimized call deopts once.
eval('%OptimizeFunctionOnNextCall(testHasScope)');
testHasScope();

const deniedBefore = denied.length;
if (common.isDebug) {
  const { getV8FastApiCallCount } = internalBinding('debug');
  const before = getV8FastApiCallCount('permission.has');
  testHasScope();
  assert.strictEqual(getV8FastApiCallCount('permission.has') - before, 8);
} else {
  testHasScope();
}
assert.strictEqual(denied.length, deniedBefore + 1);

assert.strictEqual(process.permission.has('fs.read', Buffer.from('/tmp')), true);
assert.strictEqual(process.permission.has('fs.read', '/tmp/é'), true);
assert.strictEqual(process.permission.has('fs.read', ''), false);
