import { userDataDir, dbPath, uploadsDir } from '../config/paths.js';
import { getConfig, updateConfig } from '../config/index.js';

// @desc    Local storage locations for this install, shown in Settings
// @route   GET /api/system/info
// @access  Private
export const getSystemInfo = async (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      data: { userDataDir, dbPath, uploadsDir, version: '1.0.0' },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Optional website-sync settings (push live scoreboard to a
// Lifting Social event page). Off by default, fully optional.
// @route   GET /api/system/website-sync
// @access  Private
export const getWebsiteSync = async (req, res, next) => {
  try {
    const { websiteSyncEnabled, websiteSyncUrls, websiteSyncApiKey } = getConfig();
    res.status(200).json({
      success: true,
      data: { enabled: websiteSyncEnabled, url: websiteSyncUrls?.[0] || '', apiKey: websiteSyncApiKey || '' },
    });
  } catch (error) {
    next(error);
  }
};

// @route   PUT /api/system/website-sync
// @access  Private
export const updateWebsiteSync = async (req, res, next) => {
  try {
    const { enabled, url, apiKey } = req.body;
    const config = updateConfig({
      websiteSyncEnabled: !!enabled,
      websiteSyncUrls: url ? [url] : [],
      websiteSyncApiKey: apiKey || '',
    });
    res.status(200).json({
      success: true,
      data: { enabled: config.websiteSyncEnabled, url: config.websiteSyncUrls?.[0] || '', apiKey: config.websiteSyncApiKey },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Which optional fields show up on the Athlete/Team forms -
// federations vary in what they actually track.
// @route   GET /api/system/field-visibility
// @access  Private
export const getFieldVisibility = async (req, res, next) => {
  try {
    const { athleteFieldsEnabled, teamFieldsEnabled } = getConfig();
    res.status(200).json({ success: true, data: { athlete: athleteFieldsEnabled, team: teamFieldsEnabled } });
  } catch (error) {
    next(error);
  }
};

// @route   PUT /api/system/field-visibility
// @access  Private
export const updateFieldVisibility = async (req, res, next) => {
  try {
    const { athlete, team } = req.body;
    const current = getConfig();
    const config = updateConfig({
      athleteFieldsEnabled: athlete ? { ...current.athleteFieldsEnabled, ...athlete } : current.athleteFieldsEnabled,
      teamFieldsEnabled: team ? { ...current.teamFieldsEnabled, ...team } : current.teamFieldsEnabled,
    });
    res.status(200).json({ success: true, data: { athlete: config.athleteFieldsEnabled, team: config.teamFieldsEnabled } });
  } catch (error) {
    next(error);
  }
};

// @desc    Weight class categories used across Sessions/Athletes forms -
// configurable since IWF categories change between Olympic cycles and
// some federations use their own.
// @route   GET /api/system/weight-classes
// @access  Private
export const getWeightClasses = async (req, res, next) => {
  try {
    const { weightClassesMale, weightClassesFemale } = getConfig();
    res.status(200).json({ success: true, data: { male: weightClassesMale, female: weightClassesFemale } });
  } catch (error) {
    next(error);
  }
};

// @route   PUT /api/system/weight-classes
// @access  Private
export const updateWeightClasses = async (req, res, next) => {
  try {
    const { male, female } = req.body;
    const config = updateConfig({
      weightClassesMale: Array.isArray(male) ? male : getConfig().weightClassesMale,
      weightClassesFemale: Array.isArray(female) ? female : getConfig().weightClassesFemale,
    });
    res.status(200).json({ success: true, data: { male: config.weightClassesMale, female: config.weightClassesFemale } });
  } catch (error) {
    next(error);
  }
};
