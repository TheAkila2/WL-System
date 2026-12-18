import * as teamsRepo from '../db/teams.js';
import { getDb } from '../db/connection.js';
import { AppError } from '../middleware/errorHandler.js';

export const getTeams = async (req, res, next) => {
  try {
    const { country } = req.query;
    let teams = teamsRepo.getAll();
    if (country) teams = teams.filter((t) => t.country === country);

    const counts = getDb().prepare('SELECT team_id, COUNT(*) AS n FROM athletes GROUP BY team_id').all();
    const countByTeamId = Object.fromEntries(counts.map((c) => [c.team_id, c.n]));
    teams = teams.map((t) => ({ ...t, athlete_count: countByTeamId[t.id] || 0 }));

    res.status(200).json({ success: true, count: teams.length, data: teams });
  } catch (error) {
    next(error);
  }
};

export const getTeam = async (req, res, next) => {
  try {
    const team = teamsRepo.getById(req.params.id);
    if (!team) throw new AppError('Team not found', 404);
    const athleteCount = getDb().prepare('SELECT COUNT(*) AS n FROM athletes WHERE team_id = ?').get(team.id).n;
    res.status(200).json({ success: true, data: { ...team, athlete_count: athleteCount } });
  } catch (error) {
    next(error);
  }
};

export const createTeam = async (req, res, next) => {
  try {
    const { name, country, manager_name, manager_phone, age_category } = req.body;
    if (!name || !country) throw new AppError('Name and country are required', 400);

    let team;
    try {
      team = teamsRepo.create({
        name,
        country,
        manager_name: manager_name || null,
        manager_phone: manager_phone || null,
        age_category: age_category || null,
      });
    } catch (err) {
      if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        throw new AppError('Team with this name already exists in this country', 400);
      }
      throw err;
    }

    res.status(201).json({ success: true, data: team });
  } catch (error) {
    next(error);
  }
};

export const updateTeam = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, country, manager_name, manager_phone, age_category, logo_url } = req.body;

    const updates = {};
    if (name) updates.name = name;
    if (country) updates.country = country;
    if (manager_name !== undefined) updates.manager_name = manager_name || null;
    if (manager_phone !== undefined) updates.manager_phone = manager_phone || null;
    if (age_category !== undefined) updates.age_category = age_category || null;
    if (logo_url !== undefined) updates.logo_url = logo_url;

    if (!teamsRepo.getById(id)) throw new AppError('Team not found', 404);
    const team = teamsRepo.update(id, updates);
    res.status(200).json({ success: true, data: team });
  } catch (error) {
    next(error);
  }
};

export const deleteTeam = async (req, res, next) => {
  try {
    teamsRepo.remove(req.params.id);
    res.status(200).json({ success: true, message: 'Team deleted successfully' });
  } catch (error) {
    next(error);
  }
};

export const getTeamStandings = async (req, res, next) => {
  try {
    const { competitionId } = req.params;
    const standings = teamsRepo.getStandings(competitionId);
    res.status(200).json({ success: true, data: standings });
  } catch (error) {
    next(error);
  }
};
