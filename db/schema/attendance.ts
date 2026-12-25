import {
  pgTable,
  serial,
  integer,
  varchar,
  text,
  boolean,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { users, rankEnum } from './users';
import { facilities } from './facilities';

// --- Table 1: Facility-Specific Predefined Posts ---
export const posts = pgTable(
  'posts',
  {
    id: serial('id').primaryKey(),
    name: varchar('name', { length: 255 }).notNull(), // e.g., 'Main Gate', 'Watchtower A', 'Reception'
    description: text('description'),
    isActive: boolean('is_active').default(true).notNull(),

    // Each facility has its own predefined posts
    facilityId: integer('facility_id')
      .notNull()
      .references(() => facilities.id, { onDelete: 'cascade' }),

    createdBy: integer('created_by').references(() => users.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [
    // Prevents duplicate post names within the same facility, while allowing different facilities to share post names
    uniqueIndex('facility_post_name_idx').on(t.facilityId, t.name),
  ]
);

// --- Table 2: Post Login Book ---
export const postLoginBooks = pgTable('post_login_books', {
  id: serial('id').primaryKey(),

  // Ties the login book entry to a specific post and facility
  postId: integer('post_id')
    .notNull()
    .references(() => posts.id, { onDelete: 'cascade' }),
  facilityId: integer('facility_id')
    .notNull()
    .references(() => facilities.id, { onDelete: 'restrict' }),

  // Officer logging in/out or making an entry at the post
  officerId: integer('officer_id')
    .notNull()
    .references(() => users.id, { onDelete: 'restrict' }),

  timeIn: timestamp('time_in').defaultNow().notNull(),
  timeOut: timestamp('time_out'),
  shift: varchar('shift', { length: 50 }), // e.g., 'Day', 'Night'
  remarks: text('remarks'), // Handover notes, equipment check, or occurrence log

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// --- Table 3: Attendance (Linked to Predefined Post) ---
export const attendance = pgTable('attendance', {
  id: serial('id').primaryKey(),

  servicenumber: integer('servicenumber').notNull(),
  rank: rankEnum('rank'),
  firstname: varchar('firstname', { length: 255 }).notNull(),
  surname: varchar('surname', { length: 255 }).notNull(),

  // References the facility's predefined post
  postId: integer('post_id')
    .notNull()
    .references(() => posts.id, { onDelete: 'restrict' }),

  createdBy: integer('created_by')
    .notNull()
    .references(() => users.id, { onDelete: 'restrict' }),
  updatedBy: integer('updated_by').references(() => users.id, {
    onDelete: 'set null',
  }),
  facility: integer('facility')
    .notNull()
    .references(() => facilities.id, { onDelete: 'restrict' }),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// --- Relations ---
export const postsRelations = relations(posts, ({ one, many }) => ({
  facility: one(facilities, {
    fields: [posts.facilityId],
    references: [facilities.id],
  }),
  creator: one(users, {
    fields: [posts.createdBy],
    references: [users.id],
  }),
  loginBookEntries: many(postLoginBooks),
  attendanceRecords: many(attendance),
}));

export const postLoginBooksRelations = relations(postLoginBooks, ({ one }) => ({
  post: one(posts, {
    fields: [postLoginBooks.postId],
    references: [posts.id],
  }),
  facility: one(facilities, {
    fields: [postLoginBooks.facilityId],
    references: [facilities.id],
  }),
  officer: one(users, {
    fields: [postLoginBooks.officerId],
    references: [users.id],
  }),
}));

export const attendanceRelations = relations(attendance, ({ one }) => ({
  post: one(posts, {
    fields: [attendance.postId],
    references: [posts.id],
  }),
  creator: one(users, {
    fields: [attendance.createdBy],
    references: [users.id],
    relationName: 'attendanceCreatedBy',
  }),
  updater: one(users, {
    fields: [attendance.updatedBy],
    references: [users.id],
    relationName: 'attendanceUpdatedBy',
  }),
  facilityDetails: one(facilities, {
    fields: [attendance.facility],
    references: [facilities.id],
  }),
}));
