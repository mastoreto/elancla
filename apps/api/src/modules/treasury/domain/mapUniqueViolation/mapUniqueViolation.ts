import { Prisma } from "@ancla/db";

/**
 * A unique index raced a pre-check: the transaction is already rolled back, so the caller gets the
 * domain error instead of a 500. Any other failure passes through untouched.
 */
export async function mapUniqueViolation<Result>(
  work: Promise<Result>,
  toError: () => Error,
): Promise<Result> {
  try {
    return await work;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw toError();
    }
    throw error;
  }
}
