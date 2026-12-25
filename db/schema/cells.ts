import {
  pgTable,
  pgEnum,
  serial,
  varchar,
  integer,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { facilities } from './facilities';
import { inmates } from './inmates';

export const cellCategoryEnum = pgEnum('cell_category', [
  'general',
  'remand',
  'convict',
  'juvenile',
  'female',
  'maximum_security',
  'isolation',
  'medical_bay',
  'penal_block'
]);

export const cellStatusEnum = pgEnum('cell_status', [
  'active',
  'maintenance',
  'quarantine',
  'closed',
]);

export const cells = pgTable('cells', {
  id: serial('id').primaryKey(),
  cellNumber: varchar('cell_number', { length: 100 }).notNull(),
  blockName: varchar('block_name', { length: 150 }).notNull(), // e.g. Block A, Remand Wing, Female Section
  category: cellCategoryEnum('category').default('general').notNull(),
  capacity: integer('capacity').default(10).notNull(),
  status: cellStatusEnum('status').default('active').notNull(),
  notes: text('notes'),

  facilityId: integer('facility_id')
    .notNull()
    .references(() => facilities.id, { onDelete: 'cascade' }),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const cellsRelations = relations(cells, ({ one, many }) => ({
  facility: one(facilities, {
    fields: [cells.facilityId],
    references: [facilities.id],
  }),
  inmates: many(inmates),
}));
