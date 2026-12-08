import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Projects & Expenses" },
      { name: "description", content: "Track projects, expenses and profit in one place." },
      { property: "og:title", content: "Projects & Expenses" },
      { property: "og:description", content: "Track projects, expenses and profit in one place." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  beforeLoad: () => {
    throw redirect({ to: "/dashboard" });
  },
});
