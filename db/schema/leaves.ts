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
import { users } from './users';
import { facilities } from './facilities';

export const leaveTypeEnum = pgEnum('leave_type', [
  'study_leave',
  'vacation',
  'occasional_leave',
  'sick_in_quarters',
  'local_leave',
  'permission',
  'on_duty',
  'off_duty',
  'maternity',
  'paternity',
  'compassionate_leave',
  'on_suspension',
  'deserter',
]);

export const leaveStatusEnum = pgEnum('leave_status', [
  'pending',
  'approved',
  'rejected',
  'completed',
]);

export const officerLeaves = pgTable('officer_leaves', {
  id: serial('id').primaryKey(),
  officerId: integer('officer_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  facilityId: integer('facility_id')
    .notNull()
    .references(() => facilities.id, { onDelete: 'restrict' }),

  leaveType: leaveTypeEnum('leave_type').default('vacation').notNull(),
  startDate: date('start_date').notNull(),
  endDate: date('end_date').notNull(),
  daysCount: integer('days_count').notNull(),
  reason: text('reason').notNull(),

  status: leaveStatusEnum('status').default('pending').notNull(),
  decisionRemarks: text('decision_remarks'),

  requestedById: integer('requested_by_id')
    .notNull()
    .references(() => users.id, { onDelete: 'restrict' }),
  approvedById: integer('approved_by_id').references(() => users.id, {
    onDelete: 'set null',
  }),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const officerLeavesRelations = relations(officerLeaves, ({ one }) => ({
  officer: one(users, {
    fields: [officerLeaves.officerId],
    references: [users.id],
    relationName: 'leaveOfficer',
  }),
  facility: one(facilities, {
    fields: [officerLeaves.facilityId],
    references: [facilities.id],
  }),
  requestedBy: one(users, {
    fields: [officerLeaves.requestedById],
    references: [users.id],
    relationName: 'leaveRequester',
  }),
  approvedBy: one(users, {
    fields: [officerLeaves.approvedById],
    references: [users.id],
    relationName: 'leaveApprover',
  }),
}));

