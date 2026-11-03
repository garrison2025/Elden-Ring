/** Search publication policy: keep developer-only tools accessible without indexing. */
export const NONINDEX_RESEARCH_ROUTES=Object.freeze([
  "game-evidence-queue",
  "weapon-ar-lab",
  "weapon-ar-validation",
  "weapon-data-workbench",
  "weapon-source-review"
]);
export const isWithheldResearchRoute=slug=>NONINDEX_RESEARCH_ROUTES.includes(slug);
