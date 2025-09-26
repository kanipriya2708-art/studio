'use server';
/**
 * @fileOverview This file defines a Genkit flow for suggesting FD plans with the highest returns.
 *
 * - suggestPlansWithHighestReturns - A function that suggests FD plans with the highest returns based on user preferences.
 * - SuggestPlansInput - The input type for the suggestPlansWithHighestReturns function.
 * - SuggestPlansOutput - The return type for the suggestPlansWithHighestReturns function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestPlansInputSchema = z.object({
  fdAmount: z
    .number()
    .describe('The preferred fixed deposit amount.'),
  investmentPeriod: z
    .number()
    .describe('The preferred investment period in months.'),
});
export type SuggestPlansInput = z.infer<typeof SuggestPlansInputSchema>;

const SuggestPlansOutputSchema = z.object({
  suggestedPlans: z.array(
    z.object({
      bankName: z.string().describe('The name of the bank.'),
      interestRate: z.number().describe('The interest rate for the FD plan.'),
      maturityAmount: z.number().describe('The calculated maturity amount.'),
      totalInterest: z.number().describe('The total interest earned.'),
      planDetails: z.string().describe('Details of FD plans'),
    })
  ).describe('An array of suggested FD plans with the highest returns.'),
});
export type SuggestPlansOutput = z.infer<typeof SuggestPlansOutputSchema>;

export async function suggestPlansWithHighestReturns(input: SuggestPlansInput): Promise<SuggestPlansOutput> {
  return suggestPlansWithHighestReturnsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestPlansPrompt',
  input: {schema: SuggestPlansInputSchema},
  output: {schema: SuggestPlansOutputSchema},
  prompt: `You are an expert financial advisor specializing in fixed deposit (FD) investments.

  Based on the user's preferred FD amount and investment period, suggest three FD plans with the highest returns.
  Provide the bank name, interest rate, maturity amount, total interest earned, and plan details for each plan.
  Explain why the suggested plans are beneficial for the user.

  Preferred FD Amount: {{{fdAmount}}}
  Investment Period (months): {{{investmentPeriod}}}

  Format the output as a JSON array of FD plans with the following keys:
  - bankName (string): The name of the bank offering the FD plan.
  - interestRate (number): The interest rate for the FD plan.
  - maturityAmount (number): The calculated maturity amount.
  - totalInterest (number): The total interest earned.
  - planDetails (string): Essential plan details to help the user make an informed decision.
  `,
});

const suggestPlansWithHighestReturnsFlow = ai.defineFlow(
  {
    name: 'suggestPlansWithHighestReturnsFlow',
    inputSchema: SuggestPlansInputSchema,
    outputSchema: SuggestPlansOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
