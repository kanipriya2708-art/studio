"use client";

import { useState, useEffect, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { Loader2, Landmark, TrendingUp, Percent, Calendar, Scale } from "lucide-react";

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  RadioGroup,
  RadioGroupItem,
} from "@/components/ui/radio-group";
import { Slider } from "@/components/ui/slider";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChartConfig, ChartContainer, ChartTooltipContent } from "@/components/ui/chart";
import { useToast } from "@/hooks/use-toast";
import { getInvestmentScenarios, getPlanSuggestions } from "@/app/actions";
import type { InvestmentScenarioSuggestionsOutput } from "@/ai/flows/investment-scenario-suggestions";
import type { SuggestPlansOutput } from "@/ai/flows/suggest-plans-with-highest-returns";

const formSchema = z.object({
  fdAmount: z.coerce.number().min(1000, "Minimum amount is ₹1,000.").max(10000000, "Maximum amount is ₹1,00,00,000."),
  period: z.coerce.number().min(1, "Minimum period is 1 year.").max(30, "Maximum period is 30 years."),
  interestRate: z.coerce.number().min(0.1, "Interest rate must be positive.").max(20, "Rate cannot exceed 20%."),
  compoundingFrequency: z.enum(['monthly', 'quarterly', 'annually'], {
    required_error: "You need to select a compounding frequency.",
  }),
});

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function FdCalculatorWrapper() {
  const [isScenariosPending, startScenariosTransition] = useTransition();
  const [isPlansPending, startPlansTransition] = useTransition();

  const [maturityAmount, setMaturityAmount] = useState(0);
  const [totalInterest, setTotalInterest] = useState(0);
  
  const [scenarios, setScenarios] = useState<InvestmentScenarioSuggestionsOutput['scenarios'] | null>(null);
  const [plans, setPlans] = useState<SuggestPlansOutput['suggestedPlans'] | null>(null);

  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      fdAmount: 500000,
      period: 5,
      interestRate: 7.5,
      compoundingFrequency: "annually",
    },
  });

  const { fdAmount, period, interestRate, compoundingFrequency } = form.watch();

  useEffect(() => {
    const P = fdAmount;
    const r = interestRate / 100;
    const t = period;
    const n = { annually: 1, quarterly: 4, monthly: 12 }[compoundingFrequency];
    
    if (P > 0 && r > 0 && t > 0 && n) {
      const amount = P * Math.pow(1 + r / n, n * t);
      setMaturityAmount(amount);
      setTotalInterest(amount - P);
    } else {
      setMaturityAmount(0);
      setTotalInterest(0);
    }
  }, [fdAmount, period, interestRate, compoundingFrequency]);
  
  const chartData = [
    { type: "Principal", value: fdAmount, fill: "var(--color-principal)" },
    { type: "Interest", value: totalInterest, fill: "var(--color-interest)" },
  ];

  const chartConfig = {
    value: { label: "Amount" },
    principal: { label: "Principal", color: "hsl(var(--secondary))" },
    interest: { label: "Interest", color: "hsl(var(--primary))" },
  } satisfies ChartConfig;

  const handleGenerateScenarios = async () => {
    const isValid = await form.trigger();
    if (!isValid) {
      toast({ variant: "destructive", title: "Invalid Input", description: "Please correct the errors in the form." });
      return;
    }
    startScenariosTransition(async () => {
      const result = await getInvestmentScenarios(form.getValues());
      if (result.success) {
        setScenarios(result.data.scenarios);
      } else {
        toast({ variant: "destructive", title: "Error", description: result.error });
      }
    });
  };

  const handleSuggestPlans = async () => {
    const isValid = await form.trigger(['fdAmount', 'period']);
     if (!isValid) {
      toast({ variant: "destructive", title: "Invalid Input", description: "Please provide a valid FD amount and period." });
      return;
    }
    startPlansTransition(async () => {
      const { fdAmount, period } = form.getValues();
      const result = await getPlanSuggestions({ fdAmount, investmentPeriod: period * 12 });
      if (result.success) {
        setPlans(result.data.suggestedPlans);
      } else {
        toast({ variant: "destructive", title: "Error", description: result.error });
      }
    });
  };

  return (
    <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
      <Card className="md:col-span-1">
        <CardHeader>
          <CardTitle className="font-headline flex items-center gap-2">
            <Scale className="h-5 w-5"/>
            FD Calculator
          </CardTitle>
          <CardDescription>
            Estimate your Fixed Deposit returns.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form className="space-y-8">
              <FormField
                control={form.control}
                name="fdAmount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Investment Amount (₹)</FormLabel>
                    <FormControl>
                      <Input type="number" {...field} onChange={e => field.onChange(e.target.valueAsNumber)} />
                    </FormControl>
                    <Slider
                      value={[field.value]}
                      onValueChange={(value) => field.onChange(value[0])}
                      min={1000}
                      max={10000000}
                      step={1000}
                    />
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="period"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Investment Period (Years)</FormLabel>
                    <FormControl>
                      <Input type="number" {...field} onChange={e => field.onChange(e.target.valueAsNumber)} />
                    </FormControl>
                     <Slider
                      value={[field.value]}
                      onValueChange={(value) => field.onChange(value[0])}
                      min={1}
                      max={30}
                      step={1}
                    />
                    <FormMessage />
                  </FormItem>
                )}
              />
               <FormField
                control={form.control}
                name="interestRate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Interest Rate (%)</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.1" {...field} onChange={e => field.onChange(e.target.valueAsNumber)} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="compoundingFrequency"
                render={({ field }) => (
                  <FormItem className="space-y-3">
                    <FormLabel>Compounding Frequency</FormLabel>
                    <FormControl>
                      <RadioGroup
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        className="flex flex-col space-y-1"
                      >
                        <FormItem className="flex items-center space-x-3 space-y-0">
                          <FormControl>
                            <RadioGroupItem value="annually" />
                          </FormControl>
                          <FormLabel className="font-normal">Annually</FormLabel>
                        </FormItem>
                        <FormItem className="flex items-center space-x-3 space-y-0">
                          <FormControl>
                            <RadioGroupItem value="quarterly" />
                          </FormControl>
                          <FormLabel className="font-normal">Quarterly</FormLabel>
                        </FormItem>
                        <FormItem className="flex items-center space-x-3 space-y-0">
                          <FormControl>
                            <RadioGroupItem value="monthly" />
                          </FormControl>
                          <FormLabel className="font-normal">Monthly</FormLabel>
                        </FormItem>
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </form>
          </Form>
        </CardContent>
      </Card>

      <div className="space-y-8 md:col-span-2">
        <Card>
          <CardHeader>
             <CardTitle className="font-headline">Projected Returns</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-lg border bg-card p-4">
                  <p className="text-sm text-muted-foreground">Investment Amount</p>
                  <p className="text-2xl font-bold">{currencyFormatter.format(fdAmount)}</p>
                </div>
                <div className="rounded-lg border bg-card p-4">
                  <p className="text-sm text-muted-foreground">Total Interest</p>
                  <p className="text-2xl font-bold">{currencyFormatter.format(totalInterest)}</p>
                </div>
                <div className="rounded-lg border bg-primary p-4 text-primary-foreground">
                  <p className="text-sm">Maturity Value</p>
                  <p className="text-2xl font-bold">{currencyFormatter.format(maturityAmount)}</p>
                </div>
            </div>
             <Card>
              <CardHeader>
                <CardTitle>Investment Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                <ChartContainer config={chartConfig} className="h-[200px] w-full">
                  <BarChart accessibilityLayer data={chartData} layout="vertical" margin={{ left: 10 }}>
                    <XAxis type="number" hide />
                    <YAxis dataKey="type" type="category" tickLine={false} axisLine={false} hide/>
                    <Tooltip cursor={{fill: 'hsl(var(--accent))'}} content={<ChartTooltipContent hideLabel />} />
                    <Bar dataKey="value" layout="vertical" radius={5} />
                  </BarChart>
                </ChartContainer>
              </CardContent>
            </Card>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-headline">AI-Powered Insights</CardTitle>
            <CardDescription>Explore investment scenarios and discover top-performing plans with our AI assistant.</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="scenarios">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="scenarios">Scenario Analyzer</TabsTrigger>
                <TabsTrigger value="plans">Plan Suggester</TabsTrigger>
              </TabsList>
              <TabsContent value="scenarios" className="mt-4">
                <div className="flex flex-col items-start gap-4">
                  <p className="text-sm text-muted-foreground">Analyze returns with different investment amounts based on your current inputs.</p>
                  <Button onClick={handleGenerateScenarios} disabled={isScenariosPending}>
                    {isScenariosPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Generate Scenarios
                  </Button>
                  {isScenariosPending && <p className="text-sm text-muted-foreground">AI is analyzing scenarios...</p>}
                  {scenarios && (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>FD Amount</TableHead>
                          <TableHead>Period</TableHead>
                          <TableHead>Total Interest</TableHead>
                          <TableHead>Maturity Amount</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {scenarios.map((s, i) => (
                          <TableRow key={i}>
                            <TableCell>{currencyFormatter.format(s.fdAmount)}</TableCell>
                            <TableCell>{s.period} years</TableCell>
                            <TableCell>{currencyFormatter.format(s.totalInterest)}</TableCell>
                            <TableCell className="font-semibold">{currencyFormatter.format(s.maturityAmount)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </div>
              </TabsContent>
              <TabsContent value="plans" className="mt-4">
                 <div className="flex flex-col items-start gap-4">
                  <p className="text-sm text-muted-foreground">Get AI-driven suggestions for the best FD plans currently available.</p>
                  <Button onClick={handleSuggestPlans} disabled={isPlansPending}>
                    {isPlansPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Suggest Best Plans
                  </Button>
                   {isPlansPending && <p className="text-sm text-muted-foreground">AI is finding the best plans for you...</p>}
                  {plans && (
                    <div className="w-full space-y-4">
                      {plans.map((p, i) => (
                        <Card key={i} className="w-full">
                          <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-lg"><Landmark className="h-5 w-5"/>{p.bankName}</CardTitle>
                          </CardHeader>
                          <CardContent className="space-y-4">
                            <div className="grid grid-cols-2 gap-4 text-sm">
                              <div className="flex items-center gap-2"><Percent className="h-4 w-4 text-primary"/>Interest Rate: <span className="font-semibold">{p.interestRate}%</span></div>
                              <div className="flex items-center gap-2"><Calendar className="h-4 w-4 text-primary"/>Period: <span className="font-semibold">{period} Years</span></div>
                              <div className="flex items-center gap-2"><TrendingUp className="h-4 w-4 text-primary"/>Total Interest: <span className="font-semibold">{currencyFormatter.format(p.totalInterest)}</span></div>
                              <div className="flex items-center gap-2"><TrendingUp className="h-4 w-4 text-primary"/>Maturity Amount: <span className="font-semibold">{currencyFormatter.format(p.maturityAmount)}</span></div>
                            </div>
                            <p className="text-sm text-muted-foreground">{p.planDetails}</p>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
