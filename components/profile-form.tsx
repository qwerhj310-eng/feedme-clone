"use client";

import { useActionState } from "react";

import { updateDisplayName } from "@/app/settings/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ProfileForm({ email, displayName }: { email: string; displayName: string }) {
  const [state, action, pending] = useActionState(updateDisplayName, null);

  return (
    <form action={action} className="flex max-w-sm flex-col gap-5">
      <div className="grid gap-2">
        <Label htmlFor="email">이메일</Label>
        <Input id="email" value={email} readOnly disabled />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="display_name">표시 이름</Label>
        <Input id="display_name" name="display_name" defaultValue={displayName} maxLength={50} />
      </div>
      {state && (
        <p role="status" className={state.ok ? "text-sm" : "text-sm text-destructive"}>{state.message}</p>
      )}
      <Button type="submit" disabled={pending}>{pending ? "저장 중..." : "저장"}</Button>
    </form>
  );
}
