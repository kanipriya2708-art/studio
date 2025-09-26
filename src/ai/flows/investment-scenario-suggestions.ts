'use server';

/**
 * @fileOverview A flow to provide investment term scenarios with various FD amounts.
 *
 * - suggestInvestmentScenarios - A function that suggests investment scenarios.
 * - InvestmentScenarioSuggestionsInput - The input type for the suggestInvestmentScenarios function.
 * - InvestmentScenarioSuggestionsOutput - The return type for the suggestInvestmentScenarios function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const InvestmentScenarioSuggestionsInputSchema = z.object({
  fdAmount: z.number().describe('The fixed deposit amount.'),
  period: z.number().describe('The investment period in years.'),
  interestRate: z.number().describe('The annual interest rate.'),
  compoundingFrequency: z.enum(['monthly', 'quarterly', 'annually']).describe('The compounding frequency.'),
});
export type InvestmentScenarioSuggestionsInput = z.infer<typeof InvestmentScenarioSuggestionsInputSchema>;

const InvestmentScenarioSuggestionsOutputSchema = z.object({
  scenarios: z.array(
    z.object({
      fdAmount: z.number().describe('The fixed deposit amount for this scenario.'),
      period: z.number().describe('The investment period in years for this scenario.'),
      maturityAmount: z.number().describe('The calculated maturity amount for this scenario.'),
      totalInterest: z.number().describe('The total interest earned for this scenario.'),
    })
  ).describe('An array of investment scenarios with varying FD amounts and calculated returns.'),
});
export type InvestmentScenarioSuggestionsOutput = z.infer<typeof InvestmentScenarioSuggestionsOutputSchema>;

export async function suggestInvestmentScenarios(input: InvestmentScenarioSuggestionsInput): Promise<InvestmentScenarioSuggestionsOutput> {
  return investmentScenarioSuggestionsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'investmentScenarioSuggestionsPrompt',
  input: {schema: InvestmentScenarioSuggestionsInputSchema},
  output: {schema: InvestmentScenarioSuggestionsOutputSchema},
  prompt: `You are an expert financial advisor specializing in fixed deposit investments.

  Based on the user's input for FD amount ({{{fdAmount}}}), period ({{{period}}}), interest rate ({{{interestRate}}}), and compounding frequency ({{{compoundingFrequency}}}), suggest three different investment scenarios.

  Each scenario should have a different FD amount, varying by +10% and -10% of the original FD amount.

  Calculate the maturity amount and total interest earned for each scenario, considering the compounding frequency.

  Return the scenarios in a JSON format.
  `,
});

const investmentScenarioSuggestionsFlow = ai.defineFlow(
  {
    name: 'investmentScenarioSuggestionsFlow',
    inputSchema: InvestmentScenarioSuggestionsInputSchema,
    outputSchema: InvestmentScenarioSuggestionsOutputSchema,
  },
  async input => {
    // Calculate scenarios here before calling the prompt
    const scenarios = [];
    const fdAmountVariations = [input.fdAmount * 0.9, input.fdAmount, input.fdAmount * 1.1];

    for (const amount of fdAmountVariations) {
      let maturityAmount = 0;
      let totalInterest = 0;

      // Calculate maturity amount and total interest based on compounding frequency
      if (input.compoundingFrequency === 'annually') {
        maturityAmount = amount * (1 + input.interestRate / 100) ** input.period;
        totalInterest = maturityAmount - amount;
      } else if (input.compoundingFrequency === 'monthly') {
        maturityAmount = amount * (1 + input.interestRate / 100 / 12) ** (input.period * 12);
        totalInterest = maturityAmount - amount;
      } else {
        maturityAmount = amount * (1 + input.interestRate / 100 / 4) ** (input.period * 4);
        totalInterest = maturityAmount - amount;
      }

      scenarios.push({
        fdAmount: amount,
        period: input.period,
        maturityAmount: maturityAmount,
        totalInterest: totalInterest,
      });
    }

    const {output} = await prompt({...input, scenarios});
    return {
      scenarios: scenarios.map(scenario => ({
        fdAmount: scenario.fdAmount,
        period: scenario.period,
        maturityAmount: scenario.maturityAmount,
        totalInterest: scenario.totalInterest
      }))
    };
  }
);
