import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { ProjectForm } from "@/components/app/ProjectForm";

export const Route = createFileRoute("/_authenticated/projects/new")({
  head: () => ({ meta: [ { title: "Create Project — Project Ledger" }, { name: "description", content: "Create a new project and record its expenses." }, { property: "og:title", content: "Create Project — Project Ledger" }, { property: "og:description", content: "Create a new project and record its expenses." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" } ] }),
  component: () => (
    <div className="space-y-6">
      <Link to="/dashboard" className="inline-flex items-center gap-1 text-sm font-light text-muted-foreground"><ArrowLeft className="size-4" /> Dashboard</Link>
      <h1 className="text-2xl tracking-tight sm:text-3xl">Create Project</h1>
      <ProjectForm />
    </div>
  ),
});
