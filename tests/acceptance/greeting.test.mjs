import { test } from 'node:test';
import assert from 'node:assert/strict';
import { greet } from '../../src/greeting.mjs';
test('greeting', () => { for (const name of ['Alex', 'Ada Lovelace', 'José']) assert.equal(greet(name), `Hello, ${name}!`); });
test('invalid inputs', () => { for (const value of ['', null, undefined, 42, {}, [], true]) assert.throws(() => greet(value)); });

