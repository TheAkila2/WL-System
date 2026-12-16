import * as athletesRepo from '../db/athletes.js';
import * as competitionsRepo from '../db/competitions.js';
import * as teamsRepo from '../db/teams.js';
import { AppError } from '../middleware/errorHandler.js';
import { uploadFile, deleteFile, generateUniqueFileName, validateImageFile } from '../services/storageService.js';

export const uploadAthletePhoto = async (req, res, next) => {
  try {
    const { athleteId } = req.params;
    const file = req.file;
    if (!file) throw new AppError('No file uploaded', 400);
    validateImageFile(file);

    const athlete = athletesRepo.getRaw(athleteId);
    if (!athlete) throw new AppError('Athlete not found', 404);

    if (athlete.photo_url) {
      try {
        const oldPath = athlete.photo_url.split('/').slice(-1)[0];
        await deleteFile('athletes', `photos/${oldPath}`);
      } catch {
        // old file may not exist - fine to ignore
      }
    }

    const fileName = generateUniqueFileName(file.originalname);
    const filePath = `photos/${fileName}`;
    const uploadResult = await uploadFile('athletes', filePath, file.buffer);

    athletesRepo.update(athleteId, { photo_url: uploadResult.publicUrl });

    res.status(200).json({ success: true, message: 'Photo uploaded successfully', data: { photoUrl: uploadResult.publicUrl } });
  } catch (error) {
    next(error);
  }
};

export const uploadCompetitionLogo = async (req, res, next) => {
  try {
    const { competitionId } = req.params;
    const file = req.file;
    if (!file) throw new AppError('No file uploaded', 400);
    validateImageFile(file);

    const competition = competitionsRepo.getById(competitionId);
    if (!competition) throw new AppError('Competition not found', 404);

    if (competition.logo_url) {
      try {
        const oldPath = competition.logo_url.split('/').slice(-1)[0];
        await deleteFile('competitions', `logos/${oldPath}`);
      } catch {
        // ignore
      }
    }

    const fileName = generateUniqueFileName(file.originalname);
    const filePath = `logos/${fileName}`;
    const uploadResult = await uploadFile('competitions', filePath, file.buffer);

    competitionsRepo.update(competitionId, { logo_url: uploadResult.publicUrl });

    res.status(200).json({ success: true, message: 'Logo uploaded successfully', data: { logoUrl: uploadResult.publicUrl } });
  } catch (error) {
    next(error);
  }
};

export const uploadTeamLogo = async (req, res, next) => {
  try {
    const { teamId } = req.params;
    const file = req.file;
    if (!file) throw new AppError('No file uploaded', 400);
    validateImageFile(file);

    const team = teamsRepo.getById(teamId);
    if (!team) throw new AppError('Team not found', 404);

    if (team.logo_url) {
      try {
        const oldPath = team.logo_url.split('/').slice(-1)[0];
        await deleteFile('teams', `logos/${oldPath}`);
      } catch {
        // ignore
      }
    }

    const fileName = generateUniqueFileName(file.originalname);
    const filePath = `logos/${fileName}`;
    const uploadResult = await uploadFile('teams', filePath, file.buffer);

    teamsRepo.update(teamId, { logo_url: uploadResult.publicUrl });

    res.status(200).json({ success: true, message: 'Logo uploaded successfully', data: { logoUrl: uploadResult.publicUrl } });
  } catch (error) {
    next(error);
  }
};

export const deleteAthletePhoto = async (req, res, next) => {
  try {
    const { athleteId } = req.params;
    const athlete = athletesRepo.getRaw(athleteId);
    if (!athlete) throw new AppError('Athlete not found', 404);
    if (!athlete.photo_url) throw new AppError('No photo to delete', 400);

    const oldPath = athlete.photo_url.split('/').slice(-1)[0];
    await deleteFile('athletes', `photos/${oldPath}`);
    athletesRepo.update(athleteId, { photo_url: null });

    res.status(200).json({ success: true, message: 'Photo deleted successfully' });
  } catch (error) {
    next(error);
  }
};

export const uploadGenericFile = async (req, res, next) => {
  try {
    const file = req.file;
    const { type } = req.body;
    if (!file) throw new AppError('No file uploaded', 400);
    if (!type) throw new AppError('File type must be specified', 400);
    validateImageFile(file);

    const fileName = generateUniqueFileName(file.originalname);
    const filePath = `${type}/${fileName}`;
    const bucketName = `${type}s`;
    const uploadResult = await uploadFile(bucketName, filePath, file.buffer);

    res.status(200).json({ success: true, message: 'File uploaded successfully', data: { url: uploadResult.publicUrl, path: uploadResult.path, type } });
  } catch (error) {
    next(error);
  }
};

export const uploadCompetitionImage = async (req, res, next) => {
  try {
    const file = req.file;
    if (!file) throw new AppError('No file uploaded', 400);
    validateImageFile(file);

    const fileName = generateUniqueFileName(file.originalname);
    const filePath = `images/${fileName}`;
    const uploadResult = await uploadFile('competitions', filePath, file.buffer);

    res.status(200).json({ success: true, message: 'Competition image uploaded successfully', data: { url: uploadResult.publicUrl, path: uploadResult.path } });
  } catch (error) {
    next(error);
  }
};

export const deleteCompetitionImage = async (req, res, next) => {
  try {
    const { path: filePath } = req.body;
    if (!filePath) throw new AppError('Image path is required', 400);
    await deleteFile('competitions', filePath);
    res.status(200).json({ success: true, message: 'Competition image deleted successfully' });
  } catch (error) {
    next(error);
  }
};
