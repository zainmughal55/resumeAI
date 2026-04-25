import mongoose, { Document, Schema } from 'mongoose';

export interface IResumeParsedSection {
  summary?: string;
  experience?: string;
  education?: string;
  skills?: string;
  certifications?: string;
  projects?: string;
}

export interface IResumeAnalysis {
  detectedSkills: string[];
  missingSkills: string[];
  atScore: number;
  suggestions: string[];
  rawAnalysis?: string;
}

export interface IResume extends Document {
  userId: mongoose.Types.ObjectId;
  originalFile: {
    cloudinaryUrl: string;
    cloudinaryPublicId: string;
    filename: string;
    mimeType: string;
    size: number;
  };
  parsedContent: {
    rawText: string;
    sections: IResumeParsedSection;
  };
  analysis: IResumeAnalysis;
  generatedResumes: {
    polished?: { cloudinaryUrl: string; cloudinaryPublicId: string; generatedAt: Date };
    ats?: { cloudinaryUrl: string; cloudinaryPublicId: string; generatedAt: Date };
  };
  status: 'uploaded' | 'parsing' | 'analyzing' | 'generating' | 'done' | 'failed';
  errorMessage?: string;
  jobTarget?: string;
}

const resumeSchema = new Schema<IResume>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    originalFile: {
      cloudinaryUrl: { type: String, required: true },
      cloudinaryPublicId: { type: String, required: true },
      filename: { type: String, required: true },
      mimeType: { type: String, required: true },
      size: { type: Number, required: true },
    },
    parsedContent: {
      rawText: { type: String, default: '' },
      sections: {
        summary: String,
        experience: String,
        education: String,
        skills: String,
        certifications: String,
        projects: String,
      },
    },
    analysis: {
      detectedSkills: { type: [String], default: [] },
      missingSkills: { type: [String], default: [] },
      atScore: { type: Number, default: 0, min: 0, max: 100 },
      suggestions: { type: [String], default: [] },
      rawAnalysis: String,
    },
    generatedResumes: {
      polished: {
        cloudinaryUrl: String,
        cloudinaryPublicId: String,
        generatedAt: Date,
      },
      ats: {
        cloudinaryUrl: String,
        cloudinaryPublicId: String,
        generatedAt: Date,
      },
    },
    status: {
      type: String,
      enum: ['uploaded', 'parsing', 'analyzing', 'generating', 'done', 'failed'],
      default: 'uploaded',
    },
    errorMessage: String,
    jobTarget: { type: String, maxlength: 200 },
  },
  { timestamps: true }
);

export const Resume = mongoose.model<IResume>('Resume', resumeSchema);
