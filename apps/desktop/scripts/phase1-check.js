// Phase 1 "done" check: migrations run cleanly, and the bootstrap -> login
// flow produces a working admin account, with no Express/Electron involved.
import bcrypt from 'bcryptjs';
import { getDb, closeDb } from '../src/server/db/connection.js';
import * as usersRepo from '../src/server/db/users.js';
import * as competitionsRepo from '../src/server/db/competitions.js';
import * as teamsRepo from '../src/server/db/teams.js';
import * as sessionsRepo from '../src/server/db/sessions.js';
import * as athletesRepo from '../src/server/db/athletes.js';

function assert(cond, msg) {
  if (!cond) throw new Error(`FAIL: ${msg}`);
  console.log(`  ok: ${msg}`);
}

async function main() {
  getDb(); // runs migrations
  assert(true, 'migrations ran without error');

  assert(usersRepo.count() === 0, 'no users exist before bootstrap');

  const passwordHash = await bcrypt.hash('TestPassword123', 10);
  const admin = usersRepo.create({
    email: 'admin@example.com',
    passwordHash,
    name: 'Test Admin',
    role: 'admin',
  });
  assert(admin.id && admin.role === 'admin', 'bootstrap created an admin user');

  const fetched = usersRepo.getByEmail('admin@example.com');
  const validPassword = await bcrypt.compare('TestPassword123', fetched.password);
  assert(validPassword, 'login password check succeeds for the bootstrapped admin');

  const wrongPassword = await bcrypt.compare('WrongPassword', fetched.password);
  assert(!wrongPassword, 'login password check fails for a wrong password');

  // Smoke-test the rest of the repo layer while we're here.
  const competition = competitionsRepo.create({ name: 'Test Open 2027', slug: 'test-open-2027', status: 'upcoming' });
  assert(competition.slug === 'test-open-2027', 'competition created');

  competitionsRepo.setActive(competition.id);
  assert(competitionsRepo.getById(competition.id).status === 'active', 'setActive works');

  const team = teamsRepo.create({ name: 'Test Team', country: 'LKA' });
  assert(team.id, 'team created');

  const session = sessionsRepo.create({ competition_id: competition.id, name: 'Session A', gender: 'male' });
  assert(session.id, 'session created');

  const athlete = athletesRepo.create({
    name: 'Test Athlete', gender: 'male', team_id: team.id, session_id: session.id, start_number: 1,
  });
  assert(athlete.id && athlete.team.id === team.id, 'athlete created with embedded team relation');

  console.log('\nPhase 1 checks passed.');
}

main()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => closeDb());
