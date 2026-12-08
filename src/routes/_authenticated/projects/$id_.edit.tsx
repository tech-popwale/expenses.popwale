import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { ProjectForm } from "@/components/app/ProjectForm";
import { projectQuery } from "@/lib/projects";

export const Route = createFileRoute("/_authenticated/projects/$id_/edit")({
  head: () => ({ meta: [ { title: "Edit Project — Project Ledger" }, { name: "description", content: "Edit project details and expenses." }, { property: "og:title", content: "Edit Project — Project Ledger" }, { property: "og:description", content: "Edit project details and expenses." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" } ] }),
  loader: async ({ context, params }) => {
    const p = await context.queryClient.ensureQueryData(projectQuery(params.id));
    if (!p) throw notFound();
  },
  notFoundComponent: () => <p className="py-10 text-center font-light">Project not found. <Link to="/dashboard" className="text-primary">Back to dashboard</Link></p>,
  errorComponent: () => <p className="py-10 text-center font-light">Could not load this project. <Link to="/dashboard" className="text-primary">Back to dashboard</Link></p>,
  component: Edit,
});

function Edit() {
  const { id } = Route.useParams();
  const { data } = useSuspenseQuery(projectQuery(id));
  if (!data) return null;
  return (
    <div className="space-y-6">
      <Link to="/projects/$id" params={{ id }} className="inline-flex items-center gap-1 text-sm font-light text-muted-foreground"><ArrowLeft className="size-4" /> Back to project</Link>
      <h1 className="text-2xl tracking-tight sm:text-3xl">Edit Project</h1>
      <ProjectForm key={id} project={data} />
    </div>
  );
}
