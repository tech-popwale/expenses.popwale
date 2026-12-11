import { Text } from "@/lib/language";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useFullscreenLoader } from "@/components/app/FullscreenLoader";
import { ProjectForm } from "@/components/app/ProjectForm";

export const Route = createFileRoute("/_authenticated/_approved/projects/new")({
  head: () => ({ meta: [ { title: "Create Project · Popwale" }, { name: "description", content: "Create a new project and record its expenses." }, { property: "og:title", content: "Create Project · Popwale" }, { property: "og:description", content: "Create a new project and record its expenses." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" } ] }),
  component: NewProject,
});

function NewProject() {
  const { triggerForRoute } = useFullscreenLoader();
  return (
    <div className="space-y-6">
      <Link to="/dashboard" onClick={() => triggerForRoute("/dashboard")} className="inline-flex items-center gap-1 text-sm font-light text-muted-foreground"><ArrowLeft className="size-4" /> <Text>Dashboard</Text></Link>
      <h1 className="text-2xl sm:text-3xl"><Text>Create Project</Text></h1>
      <ProjectForm />
    </div>
  );
}
