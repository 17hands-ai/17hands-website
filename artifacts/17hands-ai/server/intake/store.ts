/** Everything the intake API needs from a database and a file store. Supabase in production, memory in tests and keyless local runs. */

export interface SubmissionRow {
  id: string;
  full_name: string;
  business_name: string;
  about: string;
  email: string;
  phone: string;
  inquiry_email: string;
  brand_colors: string | null;
  brand_fonts: string | null;
  links: { label: string; url: string }[];
  booking_url: string | null;
  domain_choice: "own" | "buy" | "subdomain";
  own_domain: string | null;
  social_handles: string | null;
  headshot_path: string;
  logo_path: string | null;
  consent_privacy_at: string;
  consent_founding_at: string;
  consent_assets_at: string;
  privacy_policy_version: string;
  /** Date (YYYY-MM-DD) after which the uploaded files are deleted by the daily purge. */
  delete_files_after: string;
}

/** A row as the database returns it: what the form stored, plus the columns the database fills in. */
export interface StoredSubmission extends SubmissionRow {
  created_at: string;
  status: string;
  notified_at: string | null;
  files_deleted_at: string | null;
}

export type SubmissionSummary = Pick<StoredSubmission, "id" | "created_at" | "status" | "full_name" | "business_name">;

export interface IntakeStore {
  /** Count this request against `key` in the current window and return the new count. */
  hitRateLimit(key: string, windowSeconds: number): Promise<number>;
  /** A one-time URL the browser can PUT one file to, at exactly this path. */
  createUploadUrl(path: string): Promise<string>;
  /** The stored bytes, or null when nothing was uploaded at this path. */
  download(path: string): Promise<Uint8Array | null>;
  move(from: string, to: string): Promise<void>;
  remove(paths: string[]): Promise<void>;
  insertSubmission(row: SubmissionRow): Promise<void>;
  markNotified(id: string, at: string): Promise<void>;
  /** Submissions whose files are still stored and whose `delete_files_after` is before `today` (YYYY-MM-DD). */
  listFilesDue(today: string): Promise<{ id: string; paths: string[] }[]>;
  markFilesDeleted(id: string, at: string): Promise<void>;
  /** Every upload still under pending/, i.e. started and not yet submitted. */
  listPending(): Promise<{ path: string; createdAt: string }[]>;
  /** Newest first, for the owner's private view. */
  listSubmissions(limit: number): Promise<SubmissionSummary[]>;
  getSubmission(id: string): Promise<StoredSubmission | null>;
  /** A link to one stored file that stops working after `seconds`. With `downloadName` the browser saves it under that name. */
  createDownloadUrl(path: string, seconds: number, downloadName?: string): Promise<string>;
}
