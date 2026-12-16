// Phase 3 "done" check: full weigh-in -> snatch -> C&J -> complete flow
// against seeded data produces correct totals/ranks/medals and correct
// state transitions, including the completion guards.
const BASE = 'http://localhost:47293/api';

async function req(method, path, body, token) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  if (!res.ok && json.success !== false) {
    throw new Error(`${method} ${path} -> HTTP ${res.status}: ${JSON.stringify(json)}`);
  }
  return json;
}

function assert(cond, msg) {
  if (!cond) throw new Error(`FAIL: ${msg}`);
  console.log(`  ok: ${msg}`);
}

async function recordGoodAttempt(token, athleteId, sessionId, liftType, attemptNumber, weight) {
  const created = await req('POST', '/attempts', { athlete_id: athleteId, session_id: sessionId, lift_type: liftType, attempt_number: attemptNumber, weight }, token);
  const id = created.data.id;
  await req('PUT', `/attempts/${id}/validate?referee=left`, { result: 'good' }, token);
  await req('PUT', `/attempts/${id}/validate?referee=center`, { result: 'good' }, token);
  const final = await req('PUT', `/attempts/${id}/validate?referee=right`, { result: 'good' }, token);
  return final.data;
}

async function main() {
  const boot = await req('POST', '/auth/bootstrap', { email: 'admin@test.com', password: 'TestPass123', name: 'Admin' });
  const token = boot.data.token;
  assert(token, 'bootstrap produced a token');

  const comp = await req('POST', '/competitions/initialize', { name: 'Phase 3 Open', date: '2027-04-01', location: 'Colombo' }, token);
  const team = await req('POST', '/teams', { name: 'Test Barbell Club', country: 'LKA' }, token);
  const session = await req('POST', '/sessions', { name: 'Session A', gender: 'male', weight_category: '73' }, token);
  const sessionId = session.data.id;

  const athleteNames = ['Athlete One', 'Athlete Two', 'Athlete Three'];
  const athletes = [];
  for (const name of athleteNames) {
    const a = await req('POST', '/athletes', { name, gender: 'male', weight_category: '73', session_id: sessionId, team_id: team.data.id }, token);
    athletes.push(a.data);
  }
  assert(athletes.length === 3, 'created 3 athletes');

  // --- weigh-in ---
  let stateConfig = await req('GET', `/sessions/${sessionId}/state-config`);
  assert(stateConfig.data.state === 'scheduled', 'session starts in scheduled state');

  await req('POST', `/sessions/${sessionId}/transitions/weigh-in`, {});
  stateConfig = await req('GET', `/sessions/${sessionId}/state-config`);
  assert(stateConfig.data.state === 'weighing', 'transitioned to weighing');

  const failedEarly = await req('POST', `/sessions/${sessionId}/transitions/complete-weigh-in`, {});
  assert(failedEarly.success === false, 'cannot complete weigh-in before everyone is weighed in');

  for (const athlete of athletes) {
    await req('POST', `/sessions/${sessionId}/weigh-in-athlete`, { athleteId: athlete.id, bodyWeightKg: 72.5 });
  }
  const summary = await req('GET', `/sessions/${sessionId}/weigh-in-summary`);
  assert(summary.data.weighed_in === 3 && summary.data.pending === 0, 'all 3 athletes weighed in');

  await req('POST', `/sessions/${sessionId}/transitions/complete-weigh-in`, {});
  stateConfig = await req('GET', `/sessions/${sessionId}/state-config`);
  assert(stateConfig.data.state === 'ready_to_start', 'transitioned to ready_to_start once everyone weighed in');

  // --- competition / snatch ---
  await req('POST', `/sessions/${sessionId}/transitions/start-competition`, {});
  await req('POST', `/sessions/${sessionId}/transitions/start-snatch`, {});
  stateConfig = await req('GET', `/sessions/${sessionId}/state-config`);
  assert(stateConfig.data.state === 'snatch_active', 'transitioned to snatch_active');

  const failedSnatchComplete = await req('POST', `/sessions/${sessionId}/transitions/complete-snatch`, {});
  assert(failedSnatchComplete.success === false, 'cannot complete snatch before anyone lifts');

  // Athlete 1 & 2 tie on snatch (100kg), athlete 2 finishes first (recorded first).
  const snatchWeights = { [athletes[1].id]: 100, [athletes[0].id]: 100, [athletes[2].id]: 90 };
  for (const athlete of [athletes[1], athletes[0], athletes[2]]) {
    await recordGoodAttempt(token, athlete.id, sessionId, 'snatch', 1, snatchWeights[athlete.id]);
  }

  await req('POST', `/sessions/${sessionId}/transitions/complete-snatch`, {});
  stateConfig = await req('GET', `/sessions/${sessionId}/state-config`);
  assert(stateConfig.data.state === 'snatch_complete', 'transitioned to snatch_complete once everyone lifted');

  // --- clean & jerk ---
  await req('POST', `/sessions/${sessionId}/transitions/start-clean-jerk`, {});
  stateConfig = await req('GET', `/sessions/${sessionId}/state-config`);
  assert(stateConfig.data.state === 'clean_jerk_active', 'transitioned to clean_jerk_active');

  // Athlete 2 (already ahead on timing) also ties athlete 1 on C&J -> same
  // total (220), athlete 2 should rank 1st since they completed first.
  const cjWeights = { [athletes[1].id]: 120, [athletes[0].id]: 120, [athletes[2].id]: 110 };
  for (const athlete of [athletes[1], athletes[0], athletes[2]]) {
    await recordGoodAttempt(token, athlete.id, sessionId, 'clean_and_jerk', 1, cjWeights[athlete.id]);
  }

  await req('POST', `/sessions/${sessionId}/transitions/complete-clean-jerk`, {});
  stateConfig = await req('GET', `/sessions/${sessionId}/state-config`);
  assert(stateConfig.data.state === 'complete', 'transitioned to complete once everyone finished C&J');

  // --- scoring verification ---
  const finalAthletes = await req('GET', `/sessions/${sessionId}/athletes`);
  const byId = Object.fromEntries(finalAthletes.athletes.map((a) => [a.id, a]));

  assert(byId[athletes[1].id].total === 220, 'athlete 2 total = 100 + 120 = 220');
  assert(byId[athletes[0].id].total === 220, 'athlete 1 total = 100 + 120 = 220 (tied)');
  assert(byId[athletes[2].id].total === 200, 'athlete 3 total = 90 + 110 = 200');

  assert(byId[athletes[1].id].rank === 1, 'athlete 2 wins the tie (completed first) -> rank 1');
  assert(byId[athletes[0].id].rank === 2, 'athlete 1 loses the tie -> rank 2');
  assert(byId[athletes[2].id].rank === 3, 'athlete 3 -> rank 3');

  assert(byId[athletes[1].id].medal === 'gold', 'athlete 2 gets gold');
  assert(byId[athletes[0].id].medal === 'silver', 'athlete 1 gets silver');
  assert(byId[athletes[2].id].medal === 'bronze', 'athlete 3 gets bronze');

  console.log('\nPhase 3 checks passed.');
}

main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
