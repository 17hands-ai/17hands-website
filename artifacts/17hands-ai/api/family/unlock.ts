import { familyDeps } from "../../server/family/config.js";
import { guarded, handleUnlock } from "../../server/family/handlers.js";

/** POST /api/family/unlock. See server/family/handlers.ts. */
export const POST = guarded(handleUnlock, () => familyDeps());
