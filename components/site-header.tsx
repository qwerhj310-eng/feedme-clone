import Link from "next/link";

import { LogoutButton } from "@/components/logout-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

export async function SiteHeader() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);

  return (
    <header className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 pt-6 sm:px-6 sm:pt-10">
      <Link href="/" className="flex items-baseline gap-2 text-lg font-semibold tracking-tight">
        FeedMe
        <span className="text-sm font-normal text-muted-foreground">URL → Markdown → LLM</span>
      </Link>
      <nav className="flex items-center gap-1">
        {signedIn ? (
          <>
            <Button variant="ghost" nativeButton={false} render={<Link href="/articles" />}>
              내 글 목록
            </Button>
            <Button variant="ghost" nativeButton={false} render={<Link href="/settings" />}>
              설정
            </Button>
            <LogoutButton />
          </>
        ) : (
          <Button variant="ghost" nativeButton={false} render={<Link href="/auth/login" />}>
            로그인
          </Button>
        )}
        <ThemeToggle />
      </nav>
    </header>
  );
}
