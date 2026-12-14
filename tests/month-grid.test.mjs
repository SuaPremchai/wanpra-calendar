import test from 'node:test';
import assert from 'node:assert/strict';
import {monthCells} from '../src/core/month-grid.js';
test('month cells align to Sunday and honor a leap February',()=>{
 const dates=monthCells('2028-02',{from:'2028-01-01',to:'2028-12-31'});
 assert.deepEqual(dates.slice(0,3),[null,null,'2028-02-01']);
 assert.equal(dates.at(-1),'2028-02-29');
});
test('dates outside the supported source are not selectable',()=>{
 const dates=monthCells('2027-01',{from:'2027-01-03',to:'2027-01-29'});
 assert.equal(dates.find(Boolean),'2027-01-03');
 assert.equal(dates.filter(Boolean).at(-1),'2027-01-29');
 assert.equal(dates.filter(Boolean).length,27);
});
