// Vercel's primary deployment slot can belong to an isolated development project.
export function portalEnabled() {
  if (process.env.NOMADA_PORTAL_ENABLED !== "true") return false;
  if (process.env.VERCEL_ENV !== "production") return true;
  return process.env.NOMADA_APP_ENV === "development"
    && process.env.VERCEL_PROJECT_ID === "prj_wHEWhcewrEBSpozgN1Y9PJheEe91";
}
