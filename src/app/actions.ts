
'use server';
import {
  suggestInvestmentScenarios,
  InvestmentScenarioSuggestionsInput,
  InvestmentScenarioSuggestionsOutput,
} from '@/ai/flows/investment-scenario-suggestions';
import {
  suggestPlansWithHighestReturns,
  SuggestPlansInput,
  SuggestPlansOutput,
} from '@/ai/flows/suggest-plans-with-highest-returns';

type ActionResult<T> = { success: true; data: T } | { success: false; error: string };

export async function getInvestmentScenarios(
  input: InvestmentScenarioSuggestionsInput
): Promise<ActionResult<InvestmentScenarioSuggestionsOutput>> {
  try {
    const result = await suggestInvestmentScenarios(input);
    if (!result || !result.scenarios) {
      return { success: false, error: 'Received an invalid response from the AI.' };
    }
    return { success: true, data: result };
  } catch (error) {
    console.error(error);
    return { success: false, error: 'Failed to generate investment scenarios. Please try again later.' };
  }
}

export async function getPlanSuggestions(
  input: SuggestPlansInput
): Promise<ActionResult<SuggestPlansOutput>> {
  try {
    const result = await suggestPlansWithHighestReturns(input);
    if (!result || !result.suggestedPlans) {
      return { success: false, error: 'Received an invalid response from the AI.' };
    }
    return { success: true, data: result };
  } catch (error) {
    console.error(error);
    return { success: false, error: 'Failed to suggest investment plans. Please try again later.' };
  }
}
