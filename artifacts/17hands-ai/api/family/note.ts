import { familyDeps } from "../../server/family/config.js";
import { guarded, handleNote } from "../../server/family/handlers.js";

/** POST /api/family/note. See server/family/handlers.ts. */
export const POST = guarded(handleNote, () => familyDeps());
