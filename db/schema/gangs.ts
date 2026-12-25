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
import { inmates } from './inmates';

export const gangs = pgTable('gangs', {
  id: serial('id').primaryKey(),
  gangName: varchar('gang_name', { length: 255 }).notNull(),
  serviceNumber: integer('service_number'),

  // Officer/User assigned to or managing the gang
  userId: integer('user_id').references(() => users.id, {
    onDelete: 'set null',
  }),

  // Gang counts
  numberIn: integer('number_in').default(0),
  numberOut: integer('number_out').default(0),

  // Audit & facility references
  approvedById: integer('approved_by_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  updatedById: integer('updated_by_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  facilityId: integer('facility_id').references(() => facilities.id, {
    onDelete: 'set null',
  }),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const gangsRelations = relations(gangs, ({ one, many }) => ({
  user: one(users, {
    fields: [gangs.userId],
    references: [users.id],
    relationName: 'gangUser',
  }),
  approvedBy: one(users, {
    fields: [gangs.approvedById],
    references: [users.id],
    relationName: 'gangApprovedBy',
  }),
  updatedBy: one(users, {
    fields: [gangs.updatedById],
    references: [users.id],
    relationName: 'gangUpdatedBy',
  }),
  facility: one(facilities, {
    fields: [gangs.facilityId],
    references: [facilities.id],
  }),
  // Connects to inmates.gangId so a gang can have many different inmates
  members: many(inmates),
}));


