import { guardedAdmin, handleAdminSubmissions } from "../../../server/intake/admin.js";
import { adminDeps } from "../../../server/intake/config.js";

/** GET /api/bio-intake/admin/submissions. See server/intake/admin.ts. */
export const GET = guardedAdmin(handleAdminSubmissions, () => adminDeps());
