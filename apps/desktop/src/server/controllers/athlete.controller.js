import * as athletesRepo from '../db/athletes.js';
import * as teamsRepo from '../db/teams.js';
import { AppError } from '../middleware/errorHandler.js';

// IWF Weight Categories (2024 Rules)
const WEIGHT_CATEGORIES = {
  male: [
    { category: '60', min: 0, max: 60 },
    { category: '65', min: 60.01, max: 65 },
    { category: '71', min: 65.01, max: 71 },
    { category: '79', min: 71.01, max: 79 },
    { category: '88', min: 79.01, max: 88 },
    { category: '94', min: 88.01, max: 94 },
    { category: '110', min: 94.01, max: 110 },
    { category: '+110', min: 110.01, max: Infinity },
  ],
  female: [
    { category: '48', min: 0, max: 48 },
    { category: '53', min: 48.01, max: 53 },
    { category: '58', min: 53.01, max: 58 },
    { category: '63', min: 58.01, max: 63 },
    { category: '69', min: 63.01, max: 69 },
    { category: '77', min: 69.01, max: 77 },
    { category: '86', min: 77.01, max: 86 },
    { category: '+86', min: 86.01, max: Infinity },
  ],
};

// Validate bodyweight against weight category (IWF Rule 6.3.1)
const validateWeightCategory = (bodyWeight, weightCategory, gender) => {
  const categories = WEIGHT_CATEGORIES[gender] || WEIGHT_CATEGORIES.female;
  const category = categories.find((c) => c.category === weightCategory);

  if (!category) {
    return { valid: false, message: 'Invalid weight category' };
  }
  if (bodyWeight > category.max) {
    return {
      valid: false,
      message: `Bodyweight ${bodyWeight}kg exceeds ${category.category}kg category limit (max ${category.max}kg)`,
      overweight: true,
      excess: (bodyWeight - category.max).toFixed(2),
    };
  }
  if (bodyWeight < category.min) {
    return {
      valid: false,
      message: `Bodyweight ${bodyWeight}kg is below ${category.category}kg category minimum (min ${category.min}kg)`,
      underweight: true,
    };
  }
  return { valid: true, message: 'Weight within category limits' };
};

export const getAthletes = async (req, res, next) => {
  try {
    const { sessionId, gender, weightCategory, limit = 100, offset = 0 } = req.query;
    const sessionIdFromParam = req.params.sessionId;
    const finalSessionId = sessionIdFromParam || sessionId;

    let athletes = athletesRepo.getAll(finalSessionId || null);
    if (gender) athletes = athletes.filter((a) => a.gender === gender);
    if (weightCategory) athletes = athletes.filter((a) => a.weight_category === weightCategory);

    const limitNum = parseInt(limit, 10);
    const offsetNum = parseInt(offset, 10);
    const total = athletes.length;
    const page = athletes.slice(offsetNum, offsetNum + limitNum);

    res.status(200).json({
      success: true,
      count: total,
      data: page,
      pagination: { limit: limitNum, offset: offsetNum, hasMore: offsetNum + limitNum < total },
    });
  } catch (error) {
    next(error);
  }
};

export const getAthlete = async (req, res, next) => {
  try {
    const athlete = athletesRepo.getById(req.params.id);
    if (!athlete) throw new AppError('Athlete not found', 404);
    res.status(200).json({ success: true, data: athlete });
  } catch (error) {
    next(error);
  }
};

export const createAthlete = async (req, res, next) => {
  try {
    const { name, gender, weight_category, session_id, team_id, coach_name, birth_date } = req.body;

    if (!name || !name.trim()) throw new AppError('Athlete name is required', 400);
    if (!gender) throw new AppError('Gender is required', 400);
    if (!weight_category) throw new AppError('Weight category is required', 400);
    if (!session_id) throw new AppError('Session is required', 400);

    let country = 'UNK';
    if (team_id) {
      const team = teamsRepo.getById(team_id);
      if (team?.country) country = team.country;
    }

    const athlete = athletesRepo.create({
      name: name.trim(),
      gender,
      weight_category,
      session_id,
      country,
      birth_date: birth_date || null,
      team_id: team_id || null,
      coach_name: coach_name || null,
    });

    res.status(201).json({ success: true, data: athlete });
  } catch (error) {
    next(error);
  }
};

export const updateAthlete = async (req, res, next) => {
  try {
    const existing = athletesRepo.getRaw(req.params.id);
    if (!existing) throw new AppError('Athlete not found', 404);

    // Officials can override an out-of-range weight, so this only attaches a
    // warning to the response - it must not block the save below.
    let weightValidation = null;
    if (req.body.body_weight) {
      const gender = req.body.gender || existing.gender;
      const weightCategory = req.body.weight_category || existing.weight_category;
      const validation = validateWeightCategory(parseFloat(req.body.body_weight), weightCategory, gender);

      if (!validation.valid) {
        weightValidation = {
          valid: false,
          overweight: validation.overweight || false,
          underweight: validation.underweight || false,
          excess: validation.excess || null,
          message: validation.message,
          requiresReweigh: validation.overweight,
        };
      }
    }

    const athlete = athletesRepo.update(req.params.id, req.body);

    res.status(200).json({
      success: true,
      data: athlete,
      ...(weightValidation && { warning: weightValidation.message, weightValidation }),
    });
  } catch (error) {
    next(error);
  }
};

export const deleteAthlete = async (req, res, next) => {
  try {
    athletesRepo.remove(req.params.id);
    res.status(200).json({ success: true, data: {} });
  } catch (error) {
    next(error);
  }
};
