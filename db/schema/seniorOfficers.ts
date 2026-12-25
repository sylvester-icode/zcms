import {
  pgTable,
  serial,
  varchar,
  text,
  integer,
  timestamp,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { users, rankEnum } from './users';
import { facilities } from './facilities';

export const seniorOfficers = pgTable('senior_officers', {
  id: serial('id').primaryKey(),
  description: text('description'),
  description2: text('description2'),
  serviceNumber: integer('service_number'),

  // Flattened 'officer' object (uses rankEnum from users.ts; swap to varchar('officer_rank', { length: 100 }) if needed)
  officerRank: rankEnum('officer_rank'),
  officerFirstName: varchar('officer_first_name', { length: 255 }),
  officerSurname: varchar('officer_surname', { length: 255 }),

  // Optional: link directly to users.id if the senior officer also has a user account
  userId: integer('user_id').references(() => users.id, {
    onDelete: 'set null',
  }),

  // Audit & facility references
  updatedById: integer('updated_by_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  facilityId: integer('facility_id').references(() => facilities.id, {
    onDelete: 'set null',
  }),

  // Maps Mongoose { timestamps: true }
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const seniorOfficersRelations = relations(seniorOfficers, ({ one }) => ({
  officerAccount: one(users, {
    fields: [seniorOfficers.userId],
    references: [users.id],
    relationName: 'seniorOfficerUser',
  }),
  updatedBy: one(users, {
    fields: [seniorOfficers.updatedById],
    references: [users.id],
    relationName: 'seniorOfficerUpdatedBy',
  }),
  facility: one(facilities, {
    fields: [seniorOfficers.facilityId],
    references: [facilities.id],
  }),
}));
