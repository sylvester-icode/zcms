import {
  pgTable,
  serial,
  varchar,
  integer,
  timestamp,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { users } from './users';
import { facilities } from './facilities';

export const admissions = pgTable('admissions', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }),
  status: varchar('status', { length: 100 }),

  // Foreign keys
  preparedById: integer('prepared_by_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  facilityId: integer('facility_id').references(() => facilities.id, {
    onDelete: 'set null',
  }),

  // Maps Mongoose { timestamps: true }
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const admissionsRelations = relations(admissions, ({ one }) => ({
  preparedBy: one(users, {
    fields: [admissions.preparedById],
    references: [users.id],
  }),
  facility: one(facilities, {
    fields: [admissions.facilityId],
    references: [facilities.id],
  }),
}));
