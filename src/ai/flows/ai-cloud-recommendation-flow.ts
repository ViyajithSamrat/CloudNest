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
// 1. SCHEMAS (Internal - NOT exported to satisfy 'use server' constraints)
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
  monthly_budget: z.enum(["free_tier", "less_than_20", "20_100", "100_plus"]),
  needs_devops: z.boolean(),
});

const CloudNestOutputSchema = z.object({
  project_name: z.string(),
  summary: z.string().describe("2–3 sentence project summary"),
  recommendation: z.object({
    cloud_provider: z.enum(["AWS", "GCP", "Azure"]),
    provider_reason: z.string(),
    primary_service: z.string().describe("e.g., Cloud Run, AWS Lambda, Azure App Service"),
    service_reason: z.string(),
    architecture_pattern: z.string().describe("e.g., Serverless, Microservices, Monolith on PaaS"),
    resource_type: z.string().describe("e.g., Serverless Function, Container, VM, PaaS"),
    database: z.string().describe("Recommended managed database service"),
    storage: z.string().nullable(),
    cdn: z.string().nullable(),
    ci_cd: z.string().nullable(),
  }),
  cost_estimate: z.object({
    monthly_traffic: z.string().describe("e.g., ~10K MAU, ~50GB transfer"),
    estimated_monthly_cost: z.string().describe("e.g., $0–$5 on free tier / ~$18/month"),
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
  decision_rationale: z.string().describe("3–5 sentence technical justification referencing user inputs"),
  next_steps: z.array(z.string()).max(4).describe("Actionable deployment or setup steps"),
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
      temperature: 0.1, // Low temperature for consistent JSON structure
    },
  },
  `You are CloudNest AI, a senior cloud infrastructure strategist. 
  Analyze the following project requirements and provide a highly technical, cost-efficient infrastructure strategy.

  CRITICAL INSTRUCTION: You MUST fill out every single property in the JSON schema. 
  Do not leave any required fields empty or null unless explicitly allowed (like cdn or storage).
  Ensure "recommendation" and "cost_estimate" blocks are detailed and complete.

  Project Details:
  - Name: {{{project_name}}}
  - Description: {{{project_description}}}
  - Stage: {{{project_stage}}} (Targeting {{{user_base}}})
  - Stack: Frontend: {{{tech_stack.frontend}}}, Backend: {{{tech_stack.backend}}}, DB: {{{tech_stack.database}}}
  - Scale: {{{monthly_active_users}}} MAU, Traffic Pattern: {{{traffic_pattern}}}
  - Technical Features: Real-time: {{real_time_features}}, File Storage: {{file_storage_needed}}, CI/CD/DevOps: {{needs_devops}}
  - Budgetary Constraints: {{{monthly_budget}}}

  Provide a complete, valid JSON object following the schema precisely.`
);

// ─────────────────────────────────────────────
// 4. CALLABLE FUNCTION (Only async functions can be exported here)
// ─────────────────────────────────────────────
/**
 * generateCloudRecommendation
 * @param {CloudNestInput} projectData - Data from the multi-step form.
 * @returns {Promise<CloudNestOutput>} - Structured recommendation.
 */
export async function generateCloudRecommendation(projectData: CloudNestInput): Promise<CloudNestOutput> {
  const { output } = await cloudNestAdvisorPrompt(projectData);

  if (!output) {
    throw new Error("CloudNest AI failed to generate a recommendation. Please ensure project details are filled and try again.");
  }
  
  return output;
}
