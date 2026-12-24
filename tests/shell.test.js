import {test} from 'node:test';import assert from 'node:assert/strict';
import {createTabs,icon} from '../dist/shell.js';
const make=()=>createTabs(['home','notes','production','projects']);
test('opening each module preserves other tabs; reopening selects existing tab',()=>{let t=make();t.open('home');t.open('notes');t.open('production');t.open('notes');assert.deepEqual(t.tabs,['home','notes','production']);assert.equal(t.active,'notes')});
test('closing a background tab leaves the foreground tab alone',()=>{let t=make();t.open('home');t.open('notes');t.open('production');assert.equal(t.close('notes'),'production');assert.deepEqual(t.tabs,['home','production'])});
test('closing active tab selects a neighbor, closing last returns to dashboard',()=>{let t=make();t.open('notes');t.open('production');t.open('projects');t.open('production');assert.equal(t.close('production'),'projects');assert.equal(t.close('projects'),'notes');assert.equal(t.close('notes'),'home');assert.deepEqual(t.tabs,['home'])});
test('invalid hash resolves safely; session reset clears all opened pages',()=>{let t=make();t.open('unknown');assert.equal(t.active,'home');t.open('notes');t.reset();assert.deepEqual(t.tabs,[]);assert.equal(t.active,null)});
test('account and tab icons are decorative SVGs',()=>{for(const key of ['settings','logout','backup','password','plus','close'])assert.match(icon(key),/aria-hidden="true"/)});
