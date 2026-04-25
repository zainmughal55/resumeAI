import { Router } from 'express';
import multer from 'multer';
import { protect } from '../middleware/authMiddleware';
import { apiLimiter } from '../middleware/rateLimiter';
import {
  uploadResume,
  analyzeResumeHandler,
  getResume,
  listResumes,
  deleteResume,
} from '../controllers/resumeController';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => {
    const allowed = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword',
    ];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF and DOCX files are allowed.'));
    }
  },
});

const router = Router();

router.use(protect);

router.get('/', listResumes);
router.post('/upload', apiLimiter, upload.single('resume'), uploadResume);
router.get('/:id', getResume);
router.post('/:id/analyze', apiLimiter, analyzeResumeHandler);
router.delete('/:id', deleteResume);

export default router;
