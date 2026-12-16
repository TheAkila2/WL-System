// Phase 4 "done" check: a second client joined to the same session room
// receives every live event as actions happen on the first client.
import { io as ioClient } from 'socket.io-client';

const BASE = 'http://localhost:47293/api';
const SOCKET_URL = 'http://localhost:47293';

async function req(method, path, body, token) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return res.json();
}

function assert(cond, msg) {
  if (!cond) throw new Error(`FAIL: ${msg}`);
  console.log(`  ok: ${msg}`);
}

function waitForEvent(socket, event, timeoutMs = 3000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timed out waiting for "${event}"`)), timeoutMs);
    socket.once(event, (data) => {
      clearTimeout(timer);
      resolve(data);
    });
  });
}

async function main() {
  const boot = await req('POST', '/auth/bootstrap', { email: 'admin@test.com', password: 'TestPass123', name: 'Admin' });
  const token = boot.data.token;

  await req('POST', '/competitions/initialize', { name: 'Phase 4 Open', date: '2027-05-01', location: 'Colombo' }, token);
  const team = await req('POST', '/teams', { name: 'Socket Test Team', country: 'LKA' }, token);
  const session = await req('POST', '/sessions', { name: 'Session A', gender: 'male', weight_category: '73' }, token);
  const sessionId = session.data.id;
  const athlete = await req('POST', '/athletes', { name: 'Socket Athlete', gender: 'male', weight_category: '73', session_id: sessionId, team_id: team.data.id }, token);
  const athleteId = athlete.data.id;

  // Second client - the "observer" that should see everything the first
  // client's actions produce, exactly like a VenueDisplay window would.
  const observer = ioClient(SOCKET_URL, { transports: ['websocket'] });
  await new Promise((resolve) => observer.on('connect', resolve));
  observer.emit('join:session', sessionId);
  await new Promise((resolve) => setTimeout(resolve, 200)); // let the join land

  // session:updated via state transition
  const sessionUpdatedPromise = waitForEvent(observer, 'session:updated');
  await req('POST', `/sessions/${sessionId}/transitions/weigh-in`, {});
  const sessionUpdated = await sessionUpdatedPromise;
  assert(sessionUpdated.state === 'weighing', 'observer received session:updated on state transition');

  await req('POST', `/sessions/${sessionId}/weigh-in-athlete`, { athleteId, bodyWeightKg: 72 });
  await req('POST', `/sessions/${sessionId}/transitions/complete-weigh-in`, {});
  await req('POST', `/sessions/${sessionId}/transitions/start-competition`, {});
  await req('POST', `/sessions/${sessionId}/transitions/start-snatch`, {});

  // attempt:created
  const attemptCreatedPromise = waitForEvent(observer, 'attempt:created');
  const attempt = await req('POST', '/attempts', { athlete_id: athleteId, session_id: sessionId, lift_type: 'snatch', attempt_number: 1, weight: 100 }, token);
  const createdEvent = await attemptCreatedPromise;
  assert(createdEvent.id === attempt.data.id, 'observer received attempt:created');

  // attempt:updated + attempt:validated + leaderboard:updated + liftingOrder:updated (fired together on the 3rd/decisive referee call)
  const updatedPromise = waitForEvent(observer, 'attempt:updated');
  await req('PUT', `/attempts/${attempt.data.id}/validate?referee=left`, { result: 'good' }, token);
  await updatedPromise;
  console.log('  ok: observer received attempt:updated on referee decision');

  await req('PUT', `/attempts/${attempt.data.id}/validate?referee=center`, { result: 'good' }, token);

  // Result stays 'pending' until all 3 referees have submitted - matches the
  // original validate_attempt_result() exactly. The 3rd decision is what
  // actually triggers the validated/leaderboard/liftingOrder events.
  const validatedPromise = waitForEvent(observer, 'attempt:validated');
  const leaderboardPromise = waitForEvent(observer, 'leaderboard:updated');
  const liftingOrderPromise = waitForEvent(observer, 'liftingOrder:updated');
  await req('PUT', `/attempts/${attempt.data.id}/validate?referee=right`, { result: 'good' }, token);
  const validated = await validatedPromise;
  assert(validated.result === 'good', 'observer received attempt:validated with computed result');
  const leaderboard = await leaderboardPromise;
  assert(Array.isArray(leaderboard), 'observer received leaderboard:updated');
  const liftingOrder = await liftingOrderPromise;
  assert(liftingOrder.liftType === 'snatch' || liftingOrder.liftType === 'clean_jerk', 'observer received liftingOrder:updated');

  // weightChange:created
  const weightChangePromise = waitForEvent(observer, 'weightChange:created');
  await req('POST', '/weight-changes', { athleteId, sessionId, liftType: 'snatch', attemptNumber: 2, oldWeight: 100, newWeight: 102 }, token);
  const weightChange = await weightChangePromise;
  assert(weightChange.new_weight === 102, 'observer received weightChange:created');

  observer.disconnect();
  console.log('\nPhase 4 checks passed.');
  process.exit(0);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
