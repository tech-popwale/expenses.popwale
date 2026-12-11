import { useRouter } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export function AccessError() {
  const router = useRouter();
  return <div role="alert" className="mx-auto max-w-sm space-y-4 py-10 text-center">
    <h1 className="text-xl">Unable to check access</h1>
    <p className="text-sm font-light text-muted-foreground">Your connection may be unavailable. Please try again.</p>
    <Button onClick={() => void router.invalidate()}>Try again</Button>
  </div>;
}