import TypingTest from "@/components/typing-test";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 sm:p-8 bg-background text-foreground selection:bg-primary selection:text-primary-foreground">
      <div className="w-full max-w-3xl space-y-6 sm:space-y-8">
        <header className="text-center">
          <h1 className="text-5xl sm:text-6xl font-bold font-headline text-primary drop-shadow-sm">
            TypeDash
          </h1>
          <p className="mt-2 text-lg text-muted-foreground">
            Sharpen Your Keystrokes, Master Your Speed.
          </p>
        </header>
        <TypingTest />
      </div>
    </main>
  );
}
