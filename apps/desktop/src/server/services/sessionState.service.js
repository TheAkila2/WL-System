import { getDb } from '../db/connection.js';
import * as sessionsRepo from '../db/sessions.js';
import * as sessionProgressionLocksRepo from '../db/sessionProgressionLocks.js';
import * as sessionStateHistoryRepo from '../db/sessionStateHistory.js';
import * as liftingOrderService from './liftingOrder.service.js';
import { emitToSession } from '../socket/index.js';

// Website sync hook - wired up for real in Phase 6 behind a settings toggle
// that defaults to OFF. Kept as a safe no-op until then so state transitions
// work fully offline in the meantime.
async function triggerWebsiteLiveSync(_sessionId, _newState) {
  // TODO(Phase 6): call liftingSocialSync.service.js here, gated by
  // getConfig().websiteSyncEnabled, wrapped in try/catch so a sync failure
  // never blocks a state transition (matches the original's behavior).
}

export class SessionStateMachine {
  static STATE_CONFIG = {
    scheduled: {
      canTransitionTo: ['weighing', 'postponed'],
      buttons: { weigh_in: true, start_competition: false, start_snatch: false, start_clean_jerk: false },
      description: 'Not started yet',
      lockedPhase: null,
    },
    postponed: {
      canTransitionTo: ['scheduled'],
      buttons: { weigh_in: true, start_competition: false, start_snatch: false, start_clean_jerk: false },
      description: 'Session postponed',
      lockedPhase: null,
    },
    weighing: {
      canTransitionTo: ['ready_to_start', 'scheduled'],
      buttons: { weigh_in: false, start_competition: false, start_snatch: false, start_clean_jerk: false },
      description: 'Weigh-in in progress',
      lockedPhase: null,
    },
    ready_to_start: {
      canTransitionTo: ['active', 'weighing'],
      buttons: { weigh_in: false, start_competition: true, start_snatch: false, start_clean_jerk: false },
      description: 'Ready to start competition',
      lockedPhase: null,
    },
    active: {
      canTransitionTo: ['snatch_active'],
      buttons: { weigh_in: false, start_competition: false, start_snatch: true, start_clean_jerk: false },
      description: 'Deciding which phase to start',
      lockedPhase: 'clean_jerk',
    },
    snatch_active: {
      canTransitionTo: ['snatch_complete'],
      buttons: { weigh_in: false, start_competition: false, start_snatch: false, start_clean_jerk: false },
      description: 'Snatch phase active',
      lockedPhase: 'clean_jerk',
    },
    snatch_complete: {
      canTransitionTo: ['clean_jerk_active'],
      buttons: { weigh_in: false, start_competition: false, start_snatch: false, start_clean_jerk: true },
      description: 'Snatch complete, ready for C&J',
      lockedPhase: 'snatch',
    },
    clean_jerk_active: {
      canTransitionTo: ['complete'],
      buttons: { weigh_in: false, start_competition: false, start_snatch: false, start_clean_jerk: false },
      description: 'Clean & Jerk phase active',
      lockedPhase: 'snatch',
    },
    complete: {
      canTransitionTo: [],
      buttons: { weigh_in: false, start_competition: false, start_snatch: false, start_clean_jerk: false },
      description: 'Competition finished',
      lockedPhase: null,
    },
  };

  static isValidTransition(fromState, toState) {
    const config = this.STATE_CONFIG[fromState];
    if (!config) return false;
    return config.canTransitionTo.includes(toState);
  }

  static getButtonConfig(state) {
    return this.STATE_CONFIG[state]?.buttons || {};
  }

  // Replaces the update_session_state RPC: validates the transition, writes
  // the conditional phase timestamps/locked_phase/current_phase exactly as
  // the Postgres function did, logs history, and refreshes progression
  // locks - all in one transaction.
  static async transitionSession(sessionId, newState, userId = null, reason = null) {
    try {
      const db = getDb();
      const session = sessionsRepo.getRaw(sessionId);
      if (!session) throw new Error(`Session not found: ${sessionId}`);

      const currentState = session.state;
      if (!this.isValidTransition(currentState, newState)) {
        throw new Error(`Invalid state transition: ${currentState} -> ${newState}`);
      }

      const now = new Date().toISOString();
      const updates = { state: newState };

      if (newState === 'ready_to_start') updates.weigh_in_completed_at = now;
      if (newState === 'snatch_active') updates.snatch_started_at = now;
      if (newState === 'snatch_complete') updates.snatch_completed_at = now;
      if (newState === 'clean_jerk_active') updates.clean_jerk_started_at = now;
      if (newState === 'complete') updates.clean_jerk_completed_at = now;

      if (newState === 'snatch_active') updates.locked_phase = 'clean_jerk';
      else if (newState === 'snatch_complete') updates.locked_phase = 'snatch';
      else if (newState === 'clean_jerk_active') updates.locked_phase = 'snatch';
      else updates.locked_phase = null;

      if (newState === 'snatch_active') updates.current_phase = 'snatch';
      else if (newState === 'clean_jerk_active') updates.current_phase = 'clean_jerk';

      const tx = db.transaction(() => {
        sessionsRepo.update(sessionId, updates);
        sessionStateHistoryRepo.record(sessionId, currentState, newState, userId, reason);
        sessionProgressionLocksRepo.upsertForState(sessionId, newState);
      });
      tx();

      emitToSession(sessionId, 'session:updated', sessionsRepo.getById(sessionId));

      await triggerWebsiteLiveSync(sessionId, newState);

      return { success: true, data: { success: true, session_id: sessionId, previous_state: currentState, new_state: newState, timestamp: now } };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  static async startWeighIn(sessionId, userId = null) {
    try {
      const session = sessionsRepo.getRaw(sessionId);
      if (!session) throw new Error('Session not found');
      if (!this.isValidTransition(session.state, 'weighing')) {
        throw new Error(`Cannot start weigh-in from state: ${session.state}`);
      }
      return await this.transitionSession(sessionId, 'weighing', userId, 'Admin started weigh-in');
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  static async completeWeighIn(sessionId, userId = null) {
    try {
      const db = getDb();
      const athletes = db.prepare('SELECT id, weighed_in FROM athletes WHERE session_id = ?').all(sessionId);
      if (athletes.length === 0) throw new Error('No athletes in session');

      const weighedIn = athletes.filter((a) => a.weighed_in).length;
      if (weighedIn < athletes.length) {
        throw new Error(`Not all athletes weighed in: ${weighedIn}/${athletes.length}`);
      }

      return await this.transitionSession(sessionId, 'ready_to_start', userId, `All ${athletes.length} athletes weighed in`);
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  static async startCompetition(sessionId, userId = null) {
    try {
      const session = sessionsRepo.getRaw(sessionId);
      if (!session) throw new Error('Session not found');
      if (session.state !== 'ready_to_start') {
        throw new Error(`Cannot start competition from state: ${session.state}`);
      }
      return await this.transitionSession(sessionId, 'active', userId, 'Admin started competition');
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  static async startSnatchPhase(sessionId, userId = null) {
    try {
      const session = sessionsRepo.getRaw(sessionId);
      if (!session) throw new Error('Session not found');
      if (!['active', 'snatch_complete'].includes(session.state)) {
        throw new Error(`Cannot start snatch from state: ${session.state}`);
      }
      return await this.transitionSession(sessionId, 'snatch_active', userId, 'Admin started snatch phase');
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Guard matches the original exactly: a non-DQ'd athlete needs just ONE
  // non-pending attempt to count as "complete," not all 3 - ported as-is,
  // not tightened, per the plan's explicit instruction.
  static async completeSnatchPhase(sessionId, userId = null) {
    try {
      const db = getDb();
      const athletes = db.prepare('SELECT id FROM athletes WHERE session_id = ? AND is_dq = 0').all(sessionId);
      if (athletes.length === 0) throw new Error('No active lifters in session');

      const athleteIds = athletes.map((a) => a.id);
      const placeholders = athleteIds.map(() => '?').join(', ');
      const attempts = db
        .prepare(`SELECT athlete_id, result FROM attempts WHERE lift_type = 'snatch' AND athlete_id IN (${placeholders})`)
        .all(...athleteIds);

      const completed = new Set(
        athleteIds.filter((id) => attempts.some((a) => a.athlete_id === id && a.result !== 'pending'))
      );

      if (completed.size < athleteIds.length) {
        throw new Error(`Not all lifters completed snatch: ${completed.size}/${athleteIds.length}`);
      }

      return await this.transitionSession(sessionId, 'snatch_complete', userId, 'All athletes completed snatch phase');
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  static async startCleanJerkPhase(sessionId, userId = null) {
    try {
      const session = sessionsRepo.getRaw(sessionId);
      if (!session) throw new Error('Session not found');
      if (session.state !== 'snatch_complete') {
        throw new Error(`Cannot start C&J from state: ${session.state}. Must complete snatch first.`);
      }
      return await this.transitionSession(sessionId, 'clean_jerk_active', userId, 'Admin started clean & jerk phase');
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  static async completeCleanJerkPhase(sessionId, userId = null) {
    try {
      const db = getDb();
      const athletes = db.prepare('SELECT id FROM athletes WHERE session_id = ? AND is_dq = 0').all(sessionId);
      if (athletes.length === 0) throw new Error('No active lifters in session');

      const athleteIds = athletes.map((a) => a.id);
      const placeholders = athleteIds.map(() => '?').join(', ');
      const attempts = db
        .prepare(`SELECT athlete_id, result FROM attempts WHERE lift_type = 'clean_and_jerk' AND athlete_id IN (${placeholders})`)
        .all(...athleteIds);

      const completed = new Set(
        athleteIds.filter((id) => attempts.some((a) => a.athlete_id === id && a.result !== 'pending'))
      );

      if (completed.size < athleteIds.length) {
        throw new Error(`Not all lifters completed C&J: ${completed.size}/${athleteIds.length}`);
      }

      return await this.transitionSession(sessionId, 'complete', userId, 'All athletes completed competition');
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  static async getWeighInSummary(sessionId) {
    try {
      const db = getDb();
      const row = db
        .prepare(
          `SELECT COUNT(*) AS total_athletes, SUM(weighed_in) AS weighed_in
           FROM athletes WHERE session_id = ?`
        )
        .get(sessionId);
      const total = row.total_athletes || 0;
      const weighedIn = row.weighed_in || 0;
      return {
        success: true,
        data: {
          total_athletes: total,
          weighed_in: weighedIn,
          pending: total - weighedIn,
          completion_percentage: total === 0 ? 0 : Math.round((weighedIn / total) * 10000) / 100,
        },
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Replaces mark_athlete_weighed_in - sets weigh-in fields and refreshes
  // progression locks (auto-enabling start_competition once everyone's
  // weighed in) in one transaction.
  static async markAthleteWeighedIn(athleteId, bodyWeightKg, startWeightKg = null) {
    try {
      const db = getDb();
      const athlete = db.prepare('SELECT session_id FROM athletes WHERE id = ?').get(athleteId);
      if (!athlete || !athlete.session_id) {
        throw new Error(`Athlete not found or not assigned to session: ${athleteId}`);
      }

      const now = new Date().toISOString();
      const resolvedStartWeight = startWeightKg != null ? startWeightKg : bodyWeightKg + 5;

      const tx = db.transaction(() => {
        db.prepare(
          `UPDATE athletes SET weighed_in = 1, body_weight_kg = ?, start_weight_kg = ?, weigh_in_date = ?,
           weigh_in_completed_at = COALESCE(weigh_in_completed_at, ?), updated_at = ? WHERE id = ?`
        ).run(bodyWeightKg, resolvedStartWeight, now, now, now, athleteId);
        sessionProgressionLocksRepo.refreshAfterWeighIn(athlete.session_id);
      });
      tx();

      const counts = db
        .prepare(`SELECT COUNT(*) AS total, SUM(weighed_in) AS weighed FROM athletes WHERE session_id = ?`)
        .get(athlete.session_id);

      return {
        success: true,
        data: {
          success: true,
          athlete_id: athleteId,
          body_weight_kg: bodyWeightKg,
          start_weight_kg: resolvedStartWeight,
          session_id: athlete.session_id,
          weighed_in_count: counts.weighed || 0,
          total_athletes: counts.total || 0,
          timestamp: now,
        },
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // The original get_next_lifter() SQL function references
  // athletes.lifting_order_snatch/lifting_order_clean_jerk columns that no
  // migration ever actually creates - it would error in production if
  // called. Using the real lifting-order algorithm (liftingOrder.service.js)
  // instead, which is what's actually exercised elsewhere in the app.
  static async getNextLifter(sessionId, phase) {
    try {
      if (!['snatch', 'clean_jerk'].includes(phase)) {
        throw new Error('Invalid phase. Must be snatch or clean_jerk');
      }
      const liftType = phase === 'snatch' ? 'snatch' : 'clean_and_jerk';
      const current = liftingOrderService.getCurrentLiftingPositions(sessionId, liftType).current;

      if (!current) return { success: true, data: null, message: 'No more lifters' };

      return {
        success: true,
        data: {
          athlete_id: current.athlete_id,
          athlete_name: current.name,
          team_name: current.team_name || current.country,
          current_attempt: current.attempt_number,
          target_weight: current.requested_weight,
        },
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  static async getSessionStateConfig(sessionId) {
    try {
      const session = sessionsRepo.getRaw(sessionId);
      if (!session) throw new Error('Session not found');

      const buttonConfig = this.getButtonConfig(session.state);
      return {
        success: true,
        data: {
          id: session.id,
          state: session.state,
          current_phase: session.current_phase,
          locked_phase: session.locked_phase,
          weigh_in_completed_at: session.weigh_in_completed_at,
          snatch_started_at: session.snatch_started_at,
          snatch_completed_at: session.snatch_completed_at,
          clean_jerk_started_at: session.clean_jerk_started_at,
          clean_jerk_completed_at: session.clean_jerk_completed_at,
          buttons: buttonConfig,
          stateDescription: this.STATE_CONFIG[session.state].description,
        },
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  static async getSessionStateHistory(sessionId, limit = 50) {
    try {
      const history = sessionStateHistoryRepo.getBySession(sessionId).slice(0, limit);
      return { success: true, data: history };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
}

export default SessionStateMachine;
