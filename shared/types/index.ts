export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: Array<{ field?: string; message: string }>;
}

export interface UserDTO {
  _id: string;
  name: string;
  email: string;
  plan: 'free' | 'basic' | 'pro';
  usageThisMonth: number;
  isEmailVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ResumeSections {
  summary?: string;
  experience?: string;
  education?: string;
  skills?: string;
  certifications?: string;
  projects?: string;
}

export interface ResumeAnalysis {
  detectedSkills: string[];
  missingSkills: string[];
  atScore: number;
  suggestions: string[];
}

export type ResumeStatus = 'uploaded' | 'parsing' | 'analyzing' | 'generating' | 'done' | 'failed';

export interface ResumeDTO {
  _id: string;
  userId: string;
  originalFile: {
    cloudinaryUrl: string;
    filename: string;
    mimeType: string;
    size: number;
  };
  parsedContent?: {
    sections: ResumeSections;
  };
  analysis?: ResumeAnalysis;
  generatedResumes?: {
    polished?: { cloudinaryUrl: string; generatedAt: string };
    ats?: { cloudinaryUrl: string; generatedAt: string };
  };
  status: ResumeStatus;
  jobTarget?: string;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PricingPlan {
  id: string;
  name: string;
  price: number;
  currency: string;
  interval: string | null;
  features: string[];
}

export interface SubscriptionDTO {
  _id: string;
  userId: string;
  plan: 'basic' | 'pro';
  status: 'active' | 'canceled' | 'past_due' | 'incomplete';
  currentPeriodEnd?: string;
  createdAt: string;
}
