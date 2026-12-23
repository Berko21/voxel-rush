// Adapt only the D1 calls used by the existing scores and room routes.
import { DatabaseSync } from 'node:sqlite'
import scores from '../../drizzle/0000_special_franklin_richards.sql'
import rooms from '../../drizzle/0001_nice_living_lightning.sql'

const db = new DatabaseSync(':memory:')
db.exec(scores)
db.exec(rooms)
const statements = new Map()
export const env = {
  DB: {
    prepare(sql) {
      if (!statements.has(sql)) statements.set(sql, db.prepare(sql))
      const statement = statements.get(sql)
      return {
        bind(...values) {
          return {
            run: () => statement.run(...values),
            first: () => statement.get(...values),
            all: () => ({ results: statement.all(...values) }),
          }
        },
      }
    },
    batch(queries) {
      db.exec('BEGIN')
      try {
        const rows = queries.map(q => q.run())
        db.exec('COMMIT')
        return rows
      } catch (err) {
        db.exec('ROLLBACK')
        throw err
      }
    },
  },
}
