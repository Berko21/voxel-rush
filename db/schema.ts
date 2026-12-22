import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core'
export const records = sqliteTable('records',{
 key:text('key').primaryKey(), name:text('name').notNull(), score:integer('score').notNull(), time:integer('time').notNull()
}, t=>[index('best').on(t.score,t.time)])
export const games = sqliteTable('games',{
 id:text('id').primaryKey(),name:text('name').notNull(),born:integer('born').notNull()
}, t=>[index('expires').on(t.born)])

// Two authenticated mailboxes. Only the last frame for each side is retained.
export const rooms = sqliteTable('rooms',{
 code:text('code').primaryKey(),host:text('host').notNull(),guest:text('guest'),
 state:text('state').notNull(),input:text('input'),updated:integer('updated').notNull(),
 joined:integer('joined')
}, t=>[index('room_expiry').on(t.updated)])
