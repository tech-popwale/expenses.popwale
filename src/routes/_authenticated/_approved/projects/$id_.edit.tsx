import { useLanguage, Text } from "@/lib/language";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { useFullscreenLoader } from "@/components/app/FullscreenLoader";
import { ProjectForm } from "@/components/app/ProjectForm";
import { projectQuery } from "@/lib/projects";

export const Route = createFileRoute("/_authenticated/_approved/projects/$id_/edit")({
  head: () => ({ meta: [ { title: "Edit Project · Popwale" }, { name: "description", content: "Edit project details and expenses." }, { property: "og:title", content: "Edit Project · Popwale" }, { property: "og:description", content: "Edit project details and expenses." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" } ] }),
  loader: async ({ context, params }) => {
    const p = await context.queryClient.ensureQueryData(projectQuery(params.id));
    if (!p) throw notFound();
  },
  notFoundComponent: () => <p className="py-10 text-center font-light"><Text>Project not found.</Text> <Link to="/dashboard" className="text-primary"><Text>Back to dashboard</Text></Link></p>,
  errorComponent: () => <p className="py-10 text-center font-light"><Text>Could not load this project.</Text> <Link to="/dashboard" className="text-primary"><Text>Back to dashboard</Text></Link></p>,
  component: Edit,
});

function Edit() {
  const { t } = useLanguage();
  const { triggerForRoute } = useFullscreenLoader();
  const { id } = Route.useParams();
  const { data } = useSuspenseQuery(projectQuery(id));
  if (!data) return null;
  return (
    <div className="space-y-6">
      <Link to="/dashboard" onClick={() => triggerForRoute("/dashboard")} className="inline-flex items-center gap-1 text-sm font-light text-muted-foreground"><ArrowLeft className="size-4" /> {t("Back to dashboard")}</Link>
      <h1 className="text-2xl sm:text-3xl">{t("Edit Project")}</h1>
      <ProjectForm key={id} project={data} />
    </div>
  );
}
