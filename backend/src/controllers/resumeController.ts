import { Response } from 'express';
import nodeFetch from 'node-fetch';
import { AuthRequest } from '../middleware/authMiddleware';
import { Resume } from '../models/Resume';
import { User } from '../models/User';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import { logger } from '../utils/logger';
import { uploadBuffer, deleteFile } from '../services/cloudinaryService';
import { parseResume } from '../services/resumeParser';
import { analyzeResume, rewriteForPolished, rewriteForATS } from '../services/aiService';
import { generatePolishedPDF, generateATSPDF } from '../services/pdfGenerator';

const PLAN_LIMITS: Record<string, number> = {
  free: 1,
  basic: 10,
  pro: Infinity,
};

export const uploadResume = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = req.user!;
  const file = req.file;

  if (!file) throw new ApiError(400, 'No file uploaded. Please attach a PDF or DOCX file.');

  const limit = PLAN_LIMITS[user.plan] ?? 1;
  if (user.usageThisMonth >= limit) {
    throw new ApiError(
      403,
      `You have reached your ${user.plan} plan limit of ${limit} optimization(s) per month. Please upgrade to continue.`
    );
  }

  const uploadResult = await uploadBuffer(
    file.buffer,
    'resumes/originals',
    'raw',
    `${user._id.toString()}_${Date.now()}_${file.originalname}`
  );

  const resume = await Resume.create({
    userId: user._id,
    originalFile: {
      cloudinaryUrl: uploadResult.secure_url,
      cloudinaryPublicId: uploadResult.public_id,
      filename: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
    },
    status: 'uploaded',
    jobTarget: req.body.jobTarget || undefined,
  });

  res.status(201).json({ success: true, data: { resume } });
});

export const analyzeResumeHandler = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = req.user!;
  const resume = await Resume.findOne({ _id: req.params.id, userId: user._id });

  if (!resume) throw new ApiError(404, 'Resume not found.');
  if (resume.status === 'parsing' || resume.status === 'analyzing' || resume.status === 'generating') {
    throw new ApiError(409, 'This resume is already being processed. Please wait.');
  }

  const limit = PLAN_LIMITS[user.plan] ?? 1;
  if (user.usageThisMonth >= limit) {
    throw new ApiError(403, `Monthly limit of ${limit} reached. Please upgrade your plan.`);
  }

  await User.findByIdAndUpdate(user._id, { $inc: { usageThisMonth: 1 } });

  resume.status = 'parsing';
  resume.errorMessage = undefined;
  await resume.save();

  // Fire-and-forget pipeline
  runPipeline(resume._id.toString(), user.name, user.email).catch(async (err) => {
    logger.error(`Pipeline failed for resume ${resume._id}:`, err);
    await Resume.findByIdAndUpdate(resume._id, {
      status: 'failed',
      errorMessage: err instanceof Error ? err.message : 'Unknown error',
    });
    await User.findByIdAndUpdate(user._id, { $inc: { usageThisMonth: -1 } });
  });

  res.json({ success: true, message: 'Analysis started.', data: { resumeId: resume._id } });
});

async function runPipeline(resumeId: string, userName: string, userEmail: string): Promise<void> {
  const resume = await Resume.findById(resumeId);
  if (!resume) throw new Error(`Resume ${resumeId} not found for pipeline.`);

  // Fetch original file buffer from Cloudinary
  const fileRes = await nodeFetch(resume.originalFile.cloudinaryUrl);
  if (!fileRes.ok) throw new Error('Failed to download original resume file.');
  const buffer = Buffer.from(await fileRes.arrayBuffer());

  // Step 1: Parse
  const { rawText, sections } = await parseResume(buffer, resume.originalFile.mimeType);
  resume.parsedContent = { rawText, sections };
  resume.status = 'analyzing';
  await resume.save();

  // Step 2: AI Analysis
  const analysis = await analyzeResume(rawText, sections, resume.jobTarget);
  resume.analysis = analysis;
  resume.status = 'generating';
  await resume.save();

  // Step 3: Rewrite for both styles (parallel)
  const [polishedSections, atsSections] = await Promise.all([
    rewriteForPolished(sections, analysis),
    rewriteForATS(sections, analysis, resume.jobTarget),
  ]);

  // Step 4: Generate PDFs (parallel)
  const [polishedBuffer, atsBuffer] = await Promise.all([
    generatePolishedPDF(userName, userEmail, polishedSections),
    generateATSPDF(userName, userEmail, atsSections),
  ]);

  // Step 5: Upload both PDFs (parallel)
  const [polishedUpload, atsUpload] = await Promise.all([
    uploadBuffer(polishedBuffer, 'resumes/generated', 'raw', `polished_${resumeId}`),
    uploadBuffer(atsBuffer, 'resumes/generated', 'raw', `ats_${resumeId}`),
  ]);

  resume.generatedResumes = {
    polished: {
      cloudinaryUrl: polishedUpload.secure_url,
      cloudinaryPublicId: polishedUpload.public_id,
      generatedAt: new Date(),
    },
    ats: {
      cloudinaryUrl: atsUpload.secure_url,
      cloudinaryPublicId: atsUpload.public_id,
      generatedAt: new Date(),
    },
  };
  resume.status = 'done';
  await resume.save();
}

export const getResume = asyncHandler(async (req: AuthRequest, res: Response) => {
  const resume = await Resume.findOne({ _id: req.params.id, userId: req.user!._id });
  if (!resume) throw new ApiError(404, 'Resume not found.');
  res.json({ success: true, data: { resume } });
});

export const listResumes = asyncHandler(async (req: AuthRequest, res: Response) => {
  const resumes = await Resume.find({ userId: req.user!._id })
    .select('-parsedContent.rawText -analysis.rawAnalysis')
    .sort({ createdAt: -1 })
    .limit(20);
  res.json({ success: true, data: { resumes } });
});

export const deleteResume = asyncHandler(async (req: AuthRequest, res: Response) => {
  const resume = await Resume.findOne({ _id: req.params.id, userId: req.user!._id });
  if (!resume) throw new ApiError(404, 'Resume not found.');

  await Promise.allSettled([
    deleteFile(resume.originalFile.cloudinaryPublicId),
    resume.generatedResumes?.polished &&
      deleteFile(resume.generatedResumes.polished.cloudinaryPublicId),
    resume.generatedResumes?.ats &&
      deleteFile(resume.generatedResumes.ats.cloudinaryPublicId),
  ]);

  await resume.deleteOne();
  res.json({ success: true, message: 'Resume deleted successfully.' });
});
