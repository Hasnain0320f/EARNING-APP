import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getTotalProbabilityPct,
  isValidRewardTable,
  LUCKY_BOX_REWARDS,
  pickLuckyBoxRewardEntry,
} from './luckyBoxLogic.ts';

test('Lucky Box default reward table probabilities sum strictly to 100%', () => {
  assert.equal(getTotalProbabilityPct(LUCKY_BOX_REWARDS), 100);
  assert.equal(isValidRewardTable(LUCKY_BOX_REWARDS), true);
});

test('Lucky Box reward selector matches cumulative displayed odds accurately', () => {
  assert.equal(pickLuckyBoxRewardEntry(0.0).id, 'common-coins');
  assert.equal(pickLuckyBoxRewardEntry(0.449).id, 'common-coins');
  assert.equal(pickLuckyBoxRewardEntry(0.45).id, 'bonus-points');
  assert.equal(pickLuckyBoxRewardEntry(0.749).id, 'bonus-points');
  assert.equal(pickLuckyBoxRewardEntry(0.75).id, 'rare-treasure');
  assert.equal(pickLuckyBoxRewardEntry(0.909).id, 'rare-treasure');
  assert.equal(pickLuckyBoxRewardEntry(0.91).id, 'epic-gems');
  assert.equal(pickLuckyBoxRewardEntry(0.979).id, 'epic-gems');
  assert.equal(pickLuckyBoxRewardEntry(0.98).id, 'special-jackpot');
  assert.equal(pickLuckyBoxRewardEntry(0.9999).id, 'special-jackpot');
});

test('Lucky Box validation rejects broken probability tables', () => {
  assert.equal(
    isValidRewardTable([{ ...LUCKY_BOX_REWARDS[0], probabilityPct: 50 }]),
    false
  );
  assert.equal(
    isValidRewardTable([{ ...LUCKY_BOX_REWARDS[0], probabilityPct: 0 }]),
    false
  );
});
