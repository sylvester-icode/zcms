import {
  pgTable,
  serial,
  varchar,
  text,
  boolean,
  integer,
  jsonb,
  timestamp,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { users } from './users';
import { facilities } from './facilities';
import { inmates } from './inmates';

// Typed structure for items brought by a visitor
export type VisitorBroughtItem = {
  item1?: string;
  item2?: string;
  item3?: string;
};

// --- Table 1: Discharges ---
export const discharges = pgTable('discharges', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  status: varchar('status', { length: 100 }),
  approved: boolean('approved').default(false).notNull(),

  inmateId: integer('inmate_id').references(() => inmates.id, {
    onDelete: 'set null',
  }),
  preparedBy: integer('prepared_by')
    .notNull()
    .references(() => users.id, { onDelete: 'restrict' }),
  facility: integer('facility')
    .notNull()
    .references(() => facilities.id, { onDelete: 'restrict' }),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// --- Table 2: Other Persons (Contractors, Officials, Guests) ---
export const otherPersons = pgTable('other_persons', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  description2: text('description2'),
  timeIn: timestamp('time_in').defaultNow().notNull(),
  timeOut: timestamp('time_out'),

  facility: integer('facility')
    .notNull()
    .references(() => facilities.id, { onDelete: 'restrict' }),
  updatedBy: integer('updated_by').references(() => users.id, {
    onDelete: 'set null',
  }),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// --- Table 3: Inmate Visitors ---
export const visitors = pgTable('visitors', {
  id: serial('id').primaryKey(),

  // Visitor personal details
  nrc: varchar('nrc', { length: 20 }).notNull(),
  firstname: varchar('firstname', { length: 255 }).notNull(),
  lastname: varchar('lastname', { length: 255 }).notNull(),
  relationship: varchar('relationship', { length: 100 }).notNull(),
  address: text('address').notNull(),
  contact: varchar('contact', { length: 50 }).notNull(),

  // Visit & approval status
  approved: boolean('approved').default(false).notNull(),
  itemsBrought: jsonb('items_brought')
    .$type<VisitorBroughtItem[]>()
    .default([])
    .notNull(),

  // Foreign keys
  facility: integer('facility')
    .notNull()
    .references(() => facilities.id, { onDelete: 'restrict' }),
  inmate: integer('inmate')
    .notNull()
    .references(() => inmates.id, { onDelete: 'cascade' }),
  preparedBy: integer('prepared_by')
    .notNull()
    .references(() => users.id, { onDelete: 'restrict' }),
  receivedBy: integer('received_by').references(() => users.id, {
    onDelete: 'set null',
  }),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// --- Relations ---
export const dischargesRelations = relations(discharges, ({ one }) => ({
  inmate: one(inmates, {
    fields: [discharges.inmateId],
    references: [inmates.id],
  }),
  preparer: one(users, {
    fields: [discharges.preparedBy],
    references: [users.id],
  }),
  facilityDetails: one(facilities, {
    fields: [discharges.facility],
    references: [facilities.id],
  }),
}));

export const otherPersonsRelations = relations(otherPersons, ({ one }) => ({
  facilityDetails: one(facilities, {
    fields: [otherPersons.facility],
    references: [facilities.id],
  }),
  updater: one(users, {
    fields: [otherPersons.updatedBy],
    references: [users.id],
  }),
}));

export const visitorsRelations = relations(visitors, ({ one }) => ({
  facilityDetails: one(facilities, {
    fields: [visitors.facility],
    references: [facilities.id],
  }),
  inmateDetails: one(inmates, {
    fields: [visitors.inmate],
    references: [inmates.id],
  }),
  preparer: one(users, {
    fields: [visitors.preparedBy],
    references: [users.id],
    relationName: 'visitorsPreparedBy',
  }),
  receiver: one(users, {
    fields: [visitors.receivedBy],
    references: [users.id],
    relationName: 'visitorsReceivedBy',
  }),
}));
