
"use client";

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { CloudNestInput, CloudNestOutput } from '@/ai/flows/ai-cloud-recommendation-flow';

interface CloudNestState {
  isLoading: boolean;
  currentStep: number;
  formData: Partial<CloudNestInput>;
  recommendation: CloudNestOutput | null;
  error: string | null;
  view: 'form' | 'dashboard' | 'history';
  
  setLoading: (loading: boolean) => void;
  setFormData: (data: Partial<CloudNestInput>) => void;
  setRecommendation: (rec: CloudNestOutput | null) => void;
  setStep: (step: number) => void;
  setError: (error: string | null) => void;
  setView: (view: 'form' | 'dashboard' | 'history') => void;
  reset: () => void;
}

const initialFormData: Partial<CloudNestInput> = {
  project_name: '',
  project_description: '',
  user_base: 'personal',
  project_stage: 'idea',
  tech_stack: {
    frontend: '',
    backend: '',
    database: '',
  },
  real_time_features: false,
  file_storage_needed: false,
  monthly_active_users: '<1K',
  monthly_data_transfer: '<10GB',
  traffic_pattern: 'predictable',
  preferred_provider: 'no_preference',
  monthly_budget: 'free_tier',
  needs_devops: false,
};

export const useCloudNestStore = create<CloudNestState>()(
  persist(
    (set) => ({
      isLoading: false,
      currentStep: 1,
      formData: initialFormData,
      recommendation: null,
      error: null,
      view: 'form',

      setLoading: (isLoading) => set({ isLoading }),
      setFormData: (data) => set((state) => ({ 
        formData: { ...state.formData, ...data } 
      })),
      setRecommendation: (recommendation) => set({ recommendation }),
      setStep: (currentStep) => set({ currentStep }),
      setError: (error) => set({ error }),
      setView: (view) => set({ view }),
      reset: () => set({ 
        currentStep: 1, 
        formData: initialFormData, 
        recommendation: null, 
        error: null,
        view: 'form' 
      }),
    }),
    {
      name: 'cloudnest-form-draft',
      partialize: (state) => ({
        formData: state.formData,
        currentStep: state.currentStep,
      }),
    }
  )
);
