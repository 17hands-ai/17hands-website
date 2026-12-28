import { guardedAdmin, handleAdminSession } from "../../../server/intake/admin.js";
import { adminDeps } from "../../../server/intake/config.js";

/** POST /api/bio-intake/admin/session. See server/intake/admin.ts. */
export const POST = guardedAdmin(handleAdminSession, () => adminDeps());
