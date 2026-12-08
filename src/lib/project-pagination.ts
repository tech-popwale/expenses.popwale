export const PROJECTS_PER_PAGE = 5;

export function paginateProjects<T>(projects: readonly T[], requestedPage = 1) {
  const pageCount = Math.max(1, Math.ceil(projects.length / PROJECTS_PER_PAGE));
  const page = Math.min(pageCount, Math.max(1, Number.isSafeInteger(requestedPage) ? requestedPage : 1));
  const offset = (page - 1) * PROJECTS_PER_PAGE;
  return {
    page,
    pageCount,
    items: projects.slice(offset, offset + PROJECTS_PER_PAGE),
    start: projects.length ? offset + 1 : 0,
    end: Math.min(offset + PROJECTS_PER_PAGE, projects.length),
  };
}