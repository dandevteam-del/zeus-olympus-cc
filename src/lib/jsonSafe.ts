// Converts Prisma (and other) objects into JSON-serializable structures.
// Key fix: BigInt is not JSON.stringify-able.
export function jsonSafe<T>(value: T): any {
  if (value === null || value === undefined) return value

  const t = typeof value
  if (t === 'bigint') return (value as any).toString()
  if (t === 'string' || t === 'number' || t === 'boolean') return value

  if (value instanceof Date) return value.toISOString()

  if (Array.isArray(value)) return value.map(v => jsonSafe(v))

  if (t === 'object') {
    const out: any = {}
    for (const [k, v] of Object.entries(value as any)) {
      out[k] = jsonSafe(v as any)
    }
    return out
  }

  // functions/symbols etc.
  return undefined
}
