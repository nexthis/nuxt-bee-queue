import { pgTable, text, serial, timestamp } from 'drizzle-orm/pg-core'

export const users = pgTable('users', {
  id: serial().primaryKey(),
  firstName: text().notNull(), // Maps to first_name in the database
  lastName: text().notNull(), // Maps to last_name in the database
  createdAt: timestamp().notNull().defaultNow(), // Maps to created_at
})
