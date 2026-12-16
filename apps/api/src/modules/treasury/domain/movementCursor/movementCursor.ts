import { ValidationError } from "../../../../core/errors";

export interface MovementCursor {
  /** `YYYY-MM-DD` of the last entry seen. */
  operationDate: string;
  id: string;
}

const SEPARATOR = "|";
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The list is ordered by date, so the cursor carries the date and the id of the last entry. */
export function encodeMovementCursor(cursor: MovementCursor): string {
  return Buffer.from(
    `${cursor.operationDate}${SEPARATOR}${cursor.id}`,
  ).toString("base64url");
}

export function decodeMovementCursor(raw: string): MovementCursor {
  const [operationDate, id, ...rest] = Buffer.from(raw, "base64url")
    .toString("utf8")
    .split(SEPARATOR);
  if (
    rest.length > 0 ||
    !operationDate ||
    !id ||
    !DATE_PATTERN.test(operationDate) ||
    !UUID_PATTERN.test(id)
  ) {
    throw new ValidationError("Invalid pagination parameters", [
      { path: "cursor", message: "Not a valid cursor" },
    ]);
  }
  return { operationDate, id };
}
