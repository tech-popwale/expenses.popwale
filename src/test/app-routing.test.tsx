import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
  it("puts dashboard and all project pages behind approval", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    for (const path of ["/dashboard", "/projects/new", "/projects/example", "/projects/example/edit", "/users"]) {
      expect(router.matchRoutes(path).map((match) => match.routeId)).toContain("/_authenticated/_approved");
    }
  });
  it("lets pending signed-in users reach verification without the approval gate", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const ids = router.matchRoutes("/pending-verification").map((match) => match.routeId);
    expect(ids).toContain("/_authenticated");
    expect(ids).not.toContain("/_authenticated/_approved");
  });
});
