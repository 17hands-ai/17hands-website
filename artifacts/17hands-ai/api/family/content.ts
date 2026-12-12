import { familyDeps } from "../../server/family/config.js";
import { guarded, handleContent } from "../../server/family/handlers.js";

/** GET /api/family/content. See server/family/handlers.ts. */
export const GET = guarded(handleContent, () => familyDeps());
