import {
  pgTable,
  pgEnum,
  serial,
  integer,
  text,
  date,
  timestamp,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { inmates } from './inmates';
import { facilities } from './facilities';
import { users } from './users';

export const transferStatusEnum = pgEnum('transfer_status', [
  'pending',
  'in_transit',
  'completed',
  'cancelled',
]);

// --- Table 1: Inmate Transfers (Your Exact Schema) ---
export const inmateTransfers = pgTable('inmate_transfers', {
  id: serial('id').primaryKey(),

  inmateId: integer('inmate_id')
    .notNull()
    .references(() => inmates.id, { onDelete: 'cascade' }),

  from: integer('from')
    .notNull()
    .references(() => users.id, { onDelete: 'restrict' }),
  to: integer('to')
    .notNull()
    .references(() => users.id, { onDelete: 'restrict' }),

  fromFacilityId: integer('from_facility_id')
    .notNull()
    .references(() => facilities.id, { onDelete: 'restrict' }),
  toFacilityId: integer('to_facility_id')
    .notNull()
    .references(() => facilities.id, { onDelete: 'restrict' }),

  reason: text('reason').notNull(),
  status: transferStatusEnum('status').default('pending').notNull(),
  transferDate: timestamp('transfer_date').defaultNow().notNull(),
  completedDate: timestamp('completed_date'),
  notes: text('notes'),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// --- Table 2: Officer Transfers ---
export const officerTransfers = pgTable('officer_transfers', {
  id: serial('id').primaryKey(),
  officerId: integer('officer_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),

  fromFacilityId: integer('from_facility_id').references(() => facilities.id, {
    onDelete: 'set null',
  }),
  toFacilityId: integer('to_facility_id')
    .notNull()
    .references(() => facilities.id, { onDelete: 'restrict' }),

  reason: text('reason').notNull(),
  orderReference: text('order_reference'),
  status: transferStatusEnum('status').default('pending').notNull(),

  requestedById: integer('requested_by_id')
    .notNull()
    .references(() => users.id, { onDelete: 'restrict' }),
  approvedById: integer('approved_by_id').references(() => users.id, {
    onDelete: 'set null',
  }),

  effectiveDate: date('effective_date').notNull(),
  completedAt: timestamp('completed_at'),
  remarks: text('remarks'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// --- Relations ---
export const inmateTransfersRelations = relations(inmateTransfers, ({ one }) => ({
  inmate: one(inmates, {
    fields: [inmateTransfers.inmateId],
    references: [inmates.id],
  }),
  fromUser: one(users, {
    fields: [inmateTransfers.from],
    references: [users.id],
    relationName: 'transfersFromUser',
  }),
  toUser: one(users, {
    fields: [inmateTransfers.to],
    references: [users.id],
    relationName: 'transfersToUser',
  }),
  fromFacility: one(facilities, {
    fields: [inmateTransfers.fromFacilityId],
    references: [facilities.id],
    relationName: 'transfersFromFacility',
  }),
  toFacility: one(facilities, {
    fields: [inmateTransfers.toFacilityId],
    references: [facilities.id],
    relationName: 'transfersToFacility',
  }),
}));

export const officerTransfersRelations = relations(
  officerTransfers,
  ({ one }) => ({
    officer: one(users, {
      fields: [officerTransfers.officerId],
      references: [users.id],
      relationName: 'officerTransferred',
    }),
    fromFacility: one(facilities, {
      fields: [officerTransfers.fromFacilityId],
      references: [facilities.id],
      relationName: 'officerTransferFromFacility',
    }),
    toFacility: one(facilities, {
      fields: [officerTransfers.toFacilityId],
      references: [facilities.id],
      relationName: 'officerTransferToFacility',
    }),
    requestedBy: one(users, {
      fields: [officerTransfers.requestedById],
      references: [users.id],
      relationName: 'officerTransferRequestedBy',
    }),
    approvedBy: one(users, {
      fields: [officerTransfers.approvedById],
      references: [users.id],
      relationName: 'officerTransferApprovedBy',
    }),
  })
);
