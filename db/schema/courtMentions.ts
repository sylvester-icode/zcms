import {
  pgTable,
  pgEnum,
  serial,
  integer,
  varchar,
  text,
  date,
  timestamp,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { inmates } from './inmates';
import { facilities } from './facilities';
import { users } from './users';

export const courtAppearancePurposeEnum = pgEnum('court_appearance_purpose', [
  'mention',
  'plea',
  'trial_continuation',
  'bail_hearing',
  'ruling_judgment',
  'sentencing',
  'committal',
]);

export const courtAppearanceStatusEnum = pgEnum('court_appearance_status', [
  'scheduled',
  'produced_adjourned',
  'convicted_sentenced',
  'acquitted_discharged',
  'released_on_bail',
  'not_produced',
]);

export const courtMentions = pgTable('court_mentions', {
  id: serial('id').primaryKey(),
  inmateId: integer('inmate_id')
    .notNull()
    .references(() => inmates.id, { onDelete: 'cascade' }),
  facilityId: integer('facility_id')
    .notNull()
    .references(() => facilities.id, { onDelete: 'restrict' }),

  courtName: varchar('court_name', { length: 255 }).notNull(), // e.g. Lusaka Subordinate Court I, Kabwe High Court
  causeNumber: varchar('cause_number', { length: 120 }),
  mentionDate: date('mention_date').notNull(),
  purpose: courtAppearancePurposeEnum('purpose').default('mention').notNull(),
  status: courtAppearanceStatusEnum('status').default('scheduled').notNull(),

  escortOfficers: text('escort_officers'),
  outcomeRemarks: text('outcome_remarks'),
  nextMentionDate: date('next_mention_date'),

  recordedById: integer('recorded_by_id')
    .notNull()
    .references(() => users.id, { onDelete: 'restrict' }),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const courtMentionsRelations = relations(courtMentions, ({ one }) => ({
  inmate: one(inmates, {
    fields: [courtMentions.inmateId],
    references: [inmates.id],
  }),
  facility: one(facilities, {
    fields: [courtMentions.facilityId],
    references: [facilities.id],
  }),
  recordedBy: one(users, {
    fields: [courtMentions.recordedById],
    references: [users.id],
  }),
}));
