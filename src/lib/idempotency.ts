import { Prisma } from "@prisma/client"
import { prisma } from "@/lib/prisma"

class IdempotentReplayError extends Error {
  constructor() {
    super("Idempotent replay")
    this.name = "IdempotentReplayError"
  }
}

function isUniqueConstraintError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: string }).code === "P2002"
  )
}

/**
 * Executes `fn` inside a Prisma transaction guarded by `IdempotencyKey`.
 *
 * - If `key` has already been committed, returns `{ deduplicated: true }`
 *   without re-executing `fn`.
 * - If `fn` throws, the transaction rolls back (including the key), so the
 *   operation can be retried after fixing the error.
 * - If `key` is omitted/empty, `fn` still runs atomically inside `$transaction`.
 */
export async function runIdempotent<T>(
  opts: {
    key?: string | null
    action: string
    userId: string
  },
  fn: (tx: Prisma.TransactionClient) => Promise<T>
): Promise<{ deduplicated: boolean; result?: T }> {
  const normalizedKey = opts.key?.trim() || null

  try {
    const result = await prisma.$transaction(async (tx) => {
      if (normalizedKey) {
        try {
          await tx.idempotencyKey.create({
            data: {
              key: normalizedKey,
              action: opts.action,
              userId: opts.userId,
            },
          })
        } catch (err) {
          if (isUniqueConstraintError(err)) {
            throw new IdempotentReplayError()
          }
          throw err
        }
      }

      return fn(tx)
    })

    return { deduplicated: false, result }
  } catch (err) {
    if (err instanceof IdempotentReplayError) {
      return { deduplicated: true }
    }
    throw err
  }
}
