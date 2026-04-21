'use server';
/**
 * @fileOverview This file defines a Genkit flow for validating specific steps of the
 * CloudNest form to ensure technical relevance before the user proceeds.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const ValidateStepInputSchema = z.object({
  step_type: z.enum(['description', 'tech_stack']),
  data: z.any(),
});

const ValidateStepOutputSchema = z.object({
  is_valid: z.boolean().describe("True if the input is technically relevant and professional."),
  rejection_reason: z.string().nullable().describe("A polite explanation of why the input is considered irrelevant or nonsensical."),
});

export type ValidateStepInput = z.infer<typeof ValidateStepInputSchema>;
export type ValidateStepOutput = z.infer<typeof ValidateStepOutputSchema>;

const validateStepPrompt = ai.definePrompt(
  {
    name: "validateStepPrompt",
    input: { schema: ValidateStepInputSchema },
    output: {
      format: "json",
      schema: ValidateStepOutputSchema,
    },
    config: {
      temperature: 0.1,
    },
  },
  `You are a technical validator for CloudNest AI. 
  Your job is to ensure the user's input is professional and relevant to software engineering and cloud infrastructure.

  Step Type: {{{step_type}}}
  Input Data: {{{json data}}}

  CRITICAL RULES:
  1. If step_type is 'description', check if the project description makes sense as a software project. 
  2. If step_type is 'tech_stack', check if the frontend, backend, and database values are actual technologies (e.g., 'React' is good, 'cat' or 'pizza' is irrelevant).
  3. Be professional but strict. 

  Return a JSON object with is_valid and rejection_reason.`
);

function isRateLimitError(error: unknown) {
  if (!error) return false;
  const message = String((error as any)?.message ?? error).toLowerCase();
  return (
    message.includes('resource_exhausted') ||
    message.includes('too many requests') ||
    message.includes('quota exceeded') ||
    message.includes('rate-limit') ||
    message.includes('rate limit') ||
    message.includes('429')
  );
}

export async function validateStepTechnicality(input: ValidateStepInput): Promise<ValidateStepOutput> {
  try {
    const { output } = await validateStepPrompt(input);

    if (!output) {
      return { is_valid: true, rejection_reason: null };
    }

    return output;
  } catch (error) {
    // Do not block user progress on temporary provider quota/rate-limit issues.
    if (isRateLimitError(error)) {
      return { is_valid: true, rejection_reason: null };
    }

    // Keep validation non-blocking even for unexpected transient errors.
    return { is_valid: true, rejection_reason: null };
  }
}
