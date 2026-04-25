import { create } from 'zustand';
import type { ResumeDTO } from '../../shared/types';
import api from '../lib/api';

interface ResumeState {
  resumes: ResumeDTO[];
  activeResume: ResumeDTO | null;
  isUploading: boolean;
  isFetching: boolean;
  fetchResumes: () => Promise<void>;
  fetchResume: (id: string) => Promise<void>;
  uploadAndAnalyze: (file: File, jobTarget?: string) => Promise<ResumeDTO>;
  deleteResume: (id: string) => Promise<void>;
  updateResumeInList: (resume: ResumeDTO) => void;
}

export const useResumeStore = create<ResumeState>((set, get) => ({
  resumes: [],
  activeResume: null,
  isUploading: false,
  isFetching: false,

  fetchResumes: async () => {
    set({ isFetching: true });
    try {
      const res = await api.get<{ data: { resumes: ResumeDTO[] } }>('/resume');
      set({ resumes: res.data.data.resumes });
    } finally {
      set({ isFetching: false });
    }
  },

  fetchResume: async (id: string) => {
    const res = await api.get<{ data: { resume: ResumeDTO } }>(`/resume/${id}`);
    set({ activeResume: res.data.data.resume });
    get().updateResumeInList(res.data.data.resume);
  },

  uploadAndAnalyze: async (file: File, jobTarget?: string) => {
    set({ isUploading: true });
    try {
      const formData = new FormData();
      formData.append('resume', file);
      if (jobTarget) formData.append('jobTarget', jobTarget);

      const uploadRes = await api.post<{ data: { resume: ResumeDTO } }>('/resume/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const resume = uploadRes.data.data.resume;

      // Trigger analysis
      await api.post(`/resume/${resume._id}/analyze`);

      set((state) => ({ resumes: [{ ...resume, status: 'parsing' }, ...state.resumes] }));
      return resume;
    } finally {
      set({ isUploading: false });
    }
  },

  deleteResume: async (id: string) => {
    await api.delete(`/resume/${id}`);
    set((state) => ({
      resumes: state.resumes.filter((r) => r._id !== id),
      activeResume: state.activeResume?._id === id ? null : state.activeResume,
    }));
  },

  updateResumeInList: (resume: ResumeDTO) => {
    set((state) => ({
      resumes: state.resumes.map((r) => (r._id === resume._id ? resume : r)),
      activeResume: state.activeResume?._id === resume._id ? resume : state.activeResume,
    }));
  },
}));
