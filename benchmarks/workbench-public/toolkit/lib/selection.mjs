// SPDX-License-Identifier: Apache-2.0
// Two prognostic strata under a sharp null with equal within-stratum risks.
import assert from 'node:assert/strict'
export function selection(x){
 const {measure,days,low,high,treated,external,target}=x
 assert.equal(measure,'risk ratio','Requires risks over one common horizon')
 assert.ok(Number.isSafeInteger(days)&&days>0,'Specify a common horizon in days')
 for(const value of [low,high,treated,...(Array.isArray(external)?external:[NaN])]){
   assert.ok(Number.isFinite(value)&&value>=0&&value<=1,'Probability out of range')
 }
 assert.ok(low>0&&high>low&&external.length===2&&external[1]>=external[0],'Require ordered risk strata and external fractions')
 assert.ok(Number.isFinite(target)&&target>0,'Positive finite hypothetical ratio required')
 const risk=p=>low+(high-low)*p
 const exposed=risk(treated)
 const required=(exposed/target-low)/(high-low)
 const ratio=p=>exposed/risk(p)
 const range=[ratio(external[1]),ratio(external[0])]
 assert.ok([required,...range].every(Number.isFinite),'Choose values away from numeric overflow')
 const epsilon=16*Number.EPSILON*Math.max(1,Math.abs(required))
 const possible=([l,h])=>required>=l-epsilon&&required<=h+epsilon
 return {days,treatedRisk:exposed,externalRisk:external.map(risk),
   nullRiskRatio:range,requiredExternalHighRiskFraction:required,
   feasibleAnywhere:possible([0,1]),feasibleInRange:possible(external),
   assumption:'The same event definition, time zero, follow-up and risks within strata apply to both groups. Only stratum proportions differ. The target is hypothetical. Do not substitute a hazard ratio.'}
}
