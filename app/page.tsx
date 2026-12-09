import { Converter } from "@/features/page-to-markdown/converter";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-6 sm:px-6 sm:py-10">
      <Converter />
    </main>
  );
}
