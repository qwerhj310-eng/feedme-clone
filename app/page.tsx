import { ThemeToggle } from "@/components/theme-toggle";
import { Converter } from "@/features/page-to-markdown/converter";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-6 sm:px-6 sm:py-10">
      <header className="flex items-center justify-between gap-3">
        <p className="flex items-baseline gap-2 text-lg font-semibold tracking-tight">
          FeedMe
          <span className="text-sm font-normal text-muted-foreground">URL → Markdown → LLM</span>
        </p>
        <ThemeToggle />
      </header>
      <Converter />
    </main>
  );
}
