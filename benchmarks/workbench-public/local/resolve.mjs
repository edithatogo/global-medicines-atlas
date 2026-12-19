// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict'
import {contrast} from '../resolution/periods.mjs'

// The prior comparison was against the short EMA news release. Keep the
// full report separate and never assign a post-pause event to a registry arm.
export function phases(packet, registry, report) {
  const {blinded,open,regulator} = contrast(registry,packet)
  const {active,placebo,continued,delayed,postPauseDays,total,windowDays} = report
  for (const x of [active,placebo,continued,delayed,...postPauseDays,total,windowDays])
    assert.ok(Number.isSafeInteger(x) && x >= 0)
  assert.equal(report.study,registry.registry)
  assert.equal(windowDays,28)
  assert.equal(report.registryWindowHash,registry.timeFrameHash)
  assert.equal(active,blinded.active.x)
  assert.equal(placebo,blinded.control.x)
  const followUp = continued + delayed
  assert.equal(followUp,regulator.x)
  assert.equal(active + placebo + followUp + postPauseDays.length,total)
  const registryTotal = blinded.active.x + blinded.control.x + open.x
  return {blinded,open,registryTotal,emaTotal:total,emaOpenFollowUp:followUp,
    postPauseDays,daysBeyondNominalWindow:postPauseDays.filter(x => x > windowDays),
    aggregateAgreement:registryTotal === total, eventLinkage:'unverified',
    postPauseArmAllocation:null, controlledExtension:false, causalEstimate:null}
}
