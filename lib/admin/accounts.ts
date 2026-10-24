/**
 * Validation for admin-created student accounts (pure, unit-tested). The server re-runs it
 * inside the create transaction; the form shows the same per-row errors.
 */

export const ACCOUNT_RULES = {
  username: /^[a-z0-9._-]{3,40}$/,
  minPassword: 6,
  maxPassword: 200,
  maxDisplayName: 80,
  maxRows: 100,
} as const;

export type AccountRow = { username: string; password: string; displayName?: string };

export type RowError =
  | "usernameMissing"
  | "usernameInvalid"
  | "passwordMissing"
  | "passwordShort"
  | "passwordLong"
  | "displayNameLong"
  | "duplicateInBatch"
  | "exists";

export type ValidAccount = { row: number; username: string; password: string; displayName: string };

export type BulkValidation = {
  accounts: ValidAccount[];
  /** 0-based row index → error code (only rows that are not completely empty). */
  errors: Record<number, RowError>;
  tooMany: boolean;
};

export const normaliseUsername = (u: string) => u.trim().toLowerCase();

export function passwordError(password: string): RowError | null {
  if (!password) return "passwordMissing";
  if (password.length < ACCOUNT_RULES.minPassword) return "passwordShort";
  if (password.length > ACCOUNT_RULES.maxPassword) return "passwordLong";
  return null;
}

/**
 * Completely empty rows are ignored. Every other row must have a valid username and password.
 * Duplicate usernames inside the batch are flagged on every row after the first.
 */
export function validateBulkRows(rows: readonly AccountRow[]): BulkValidation {
  const errors: Record<number, RowError> = {};
  const accounts: ValidAccount[] = [];
  const seen = new Map<string, number>();
  let filled = 0;
  rows.forEach((raw, row) => {
    const username = normaliseUsername(String(raw?.username ?? ""));
    const password = String(raw?.password ?? "");
    const displayName = String(raw?.displayName ?? "").trim();
    if (!username && !password && !displayName) return;
    filled++;
    let error: RowError | null = null;
    if (!username) error = "usernameMissing";
    else if (!ACCOUNT_RULES.username.test(username)) error = "usernameInvalid";
    else if (seen.has(username)) error = "duplicateInBatch";
    if (!error) error = passwordError(password);
    if (!error && displayName.length > ACCOUNT_RULES.maxDisplayName) error = "displayNameLong";
    if (username && ACCOUNT_RULES.username.test(username) && !seen.has(username)) seen.set(username, row);
    if (error) errors[row] = error;
    else accounts.push({ row, username, password, displayName: displayName || username });
  });
  return { accounts, errors, tooMany: filled > ACCOUNT_RULES.maxRows };
}
