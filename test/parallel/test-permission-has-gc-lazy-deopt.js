// Flags: --permission --allow-fs-read=* --allow-natives-syntax --expose-gc --no-incremental-marking
'use strict';

// test-fast-api-calls-gc-lazy-deopt.js for process.permission.has().

require('../common');
const assert = require('assert');

const cases = {
  'permission.has with resource': (s) => process.permission.has('fs.read', s),
  'permission.has with scope': (s) => process.permission.has(s),
};

for (const [name, call] of Object.entries(cases)) {
  for (const unit of ['abcdefgh', 'aé中']) {
    const state = { current: undefined };
    // Only object with map "dying": once dropped, the next full GC clears the
    // map that the optimized caller embeds weakly.
    let dying = { x: 1, dying: true };
    const keep = { x: 1, keep: true };

    // `eval` keeps each case's caller distinct for the optimizer.
    const caller = eval(`(function caller(s) {
      const result = call(s);
      return [result, state.current.x];  // Polymorphic map check after the call.
    })`);

    eval('%PrepareFunctionForOptimization(caller)');
    for (let i = 0; i < 10; i++) {
      state.current = i % 2 ? keep : dying;
      caller('http://example.com/' + i);
    }
    eval('%OptimizeFunctionOnNextCall(caller)');
    caller('http://example.com/');
    state.current = keep;
    dying = null;

    // Non-flat old-space strings: flattening them inside the call eventually
    // triggers a full GC there.
    const half = unit.repeat(256 * 1024);
    const strings = [];
    for (let i = 0; i < 16; i++) {
      strings.push('http://example.com/' + half + String(i) + half);
    }
    globalThis.gc();
    globalThis.gc();

    for (let i = 0; i < strings.length; i++) {
      const [result] = caller(strings[i]);
      assert.strictEqual(result, call(strings[i]), `${name} (${i})`);
      strings[i] = null;
    }
  }
}
