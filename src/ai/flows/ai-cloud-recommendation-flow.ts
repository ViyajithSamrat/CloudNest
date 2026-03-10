'use server';
/**
 * @fileOverview This file defines a Genkit flow for the CloudNest AI, which analyzes
 * project requirements and recommends an optimal, cost-efficient cloud infrastructure solution.
 *
 * - generateCloudRecommendation - The main function to call for generating a cloud recommendation.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

// ─────────────────────────────────────────────
// 1. SCHEMAS (Internal - Not exported to avoid Next.js "use server" export error)
// ─────────────────────────────────────────────
const CloudNestInputSchema = z.object({
  project_name: z.string(),
  project_description: z.string(),
  user_base: z.enum(["personal", "startup", "enterprise"]),
  project_stage: z.enum(["idea", "mvp", "production"]),
  tech_stack: z.object({
    frontend: z.string(),
    backend: z.string(),
    database: z.string(),
  }),
  real_time_features: z.boolean(),
  file_storage_needed: z.boolean(),
  monthly_active_users: z.enum(["<1K", "1K-10K", "10K-100K", "100K+"]),
  monthly_data_transfer: z.enum(["<10GB", "10-100GB", "100GB+"]),
  traffic_pattern: z.enum(["bursty", "consistent", "unknown"]),
  preferred_provider: z.enum(["AWS", "GCP", "Azure", "no_preference"]),
  monthly_budget: z.enum(["free_tier", "<$20", "$20-$100", "$100+"]),
  needs_devops: z.boolean(),
});

const CloudNestOutputSchema = z.object({
  project_name: z.string(),
  summary: z.string(),
  recommendation: z.object({
    cloud_provider: z.enum(["AWS", "GCP", "Azure"]),
    provider_reason: z.string(),
    primary_service: z.string(),
    service_reason: z.string(),
    architecture_pattern: z.string(),
    resource_type: z.string(),
    database: z.string(),
    storage: z.string().nullable(),
    cdn: z.string().nullable(),
    ci_cd: z.string().nullable(),
  }),
  cost_estimate: z.object({
    monthly_traffic: z.string(),
    estimated_monthly_cost: z.string(),
    cost_tier: z.enum(["Free", "Low", "Medium", "High"]),
    cost_saving_tips: z.array(z.string()).max(3),
  }),
  alternatives: z.array(
    z.object({
      provider: z.string(),
      service: z.string(),
      trade_off: z.string(),
    })
  ).max(2),
  decision_rationale: z.string(),
  next_steps: z.array(z.string()).max(4),
});

// ─────────────────────────────────────────────
// 2. TYPES
// ─────────────────────────────────────────────
export type CloudNestInput = z.infer<typeof CloudNestInputSchema>;
export type CloudNestOutput = z.infer<typeof CloudNestOutputSchema>;

// ─────────────────────────────────────────────
// 3. PROMPT DEFINITION
// ─────────────────────────────────────────────
const cloudNestAdvisorPrompt = ai.definePrompt(
  {
    name: "cloudNestAdvisorPrompt",
    input: { schema: CloudNestInputSchema },
    output: {
      format: "json",
      schema: CloudNestOutputSchema,
    },
    config: {
      temperature: 0.2,
    },
  },
  `You are CloudNest AI, a senior cloud infrastructure strategist. 
  Analyze the following project requirements and provide a highly technical, cost-efficient infrastructure strategy.

  CRITICAL: You MUST fill out every single property in the JSON schema. Do not leave "recommendation" or "cost_estimate" empty. 

  Project Details:
  - Name: {{{project_name}}}
  - Description: {{{project_description}}}
  - Stage: {{{project_stage}}} (Targeting {{{user_base}}})
  - Stack: {{{tech_stack.frontend}}} / {{{tech_stack.backend}}} / {{{tech_stack.database}}}
  - Traffic: {{{monthly_active_users}}} MAU, pattern is {{{traffic_pattern}}}
  - Features: Real-time: {{real_time_features}}, Storage: {{file_storage_needed}}, DevOps: {{needs_devops}}
  - Budget Goal: {{{monthly_budget}}}

  Return only the JSON object.`
);

// ─────────────────────────────────────────────
// 4. CALLABLE FUNCTION
// ─────────────────────────────────────────────
/**
 * generateCloudRecommendation
 * @param {CloudNestInput} projectData - Data from the multi-step form.
 * @returns {Promise<CloudNestOutput>} - Structured recommendation.
 */
export async function generateCloudRecommendation(projectData: CloudNestInput): Promise<CloudNestOutput> {
  const { output } = await cloudNestAdvisorPrompt(projectData);

  if (!output) {
    throw new Error("CloudNest AI failed to generate a recommendation. Please try again.");
  }
  
  return output;
}
