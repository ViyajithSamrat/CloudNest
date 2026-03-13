'use server';
/**
 * @fileOverview A flow for generating suggestions for unhealthy containers.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const ContainerInputSchema = z.object({
  name: z.string().describe('The name of the container.'),
  image: z.string().describe('The image of the container.'),
  cpuUsage: z.number().describe('The current CPU usage percentage of the container.'),
  memoryUsage: z.number().describe('The current memory usage in MB of the container.'),
  memoryLimit: z.number().describe('The memory limit in MB for the container.'),
});

export type ContainerInput = z.infer<typeof ContainerInputSchema>;

const SuggestionOutputSchema = z.object({
  suggestion: z.string().describe('A two-line suggestion for the unhealthy container.'),
});

export type SuggestionOutput = z.infer<typeof SuggestionOutputSchema>;

export async function getContainerSuggestion(input: ContainerInput): Promise<SuggestionOutput> {
  return containerSuggestionFlow(input);
}

const prompt = ai.definePrompt({
  name: 'containerSuggestionPrompt',
  input: { schema: ContainerInputSchema },
  output: { schema: SuggestionOutputSchema },
  prompt: `You are a DevOps expert. A Docker container named "{{name}}" using image "{{image}}" is unhealthy.
It has a CPU usage of {{cpuUsage}}% and memory usage of {{memoryUsage}}MB out of a {{memoryLimit}}MB limit.
Provide a concise, two-line suggestion to investigate or fix this issue.`,
});

const containerSuggestionFlow = ai.defineFlow(
  {
    name: 'containerSuggestionFlow',
    inputSchema: ContainerInputSchema,
    outputSchema: SuggestionOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
