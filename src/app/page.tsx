import { FdCalculatorWrapper } from '@/components/fd-calculator-wrapper';
import { Icons } from '@/components/icons';

export default function Home() {
  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <header className="sticky top-0 z-40 flex h-16 items-center gap-4 border-b bg-background px-4 md:px-6">
        <div className="flex items-center gap-2">
          <Icons.logo className="h-7 w-7 text-primary" />
          <h1 className="font-headline text-xl font-bold text-foreground">
            YieldWise
          </h1>
        </div>
      </header>
      <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8">
        <FdCalculatorWrapper />
      </main>
    </div>
  );
}
