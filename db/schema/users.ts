import { relations } from 'drizzle-orm';
import {
  pgTable,
  serial,
  text,
  date,
  varchar,
  integer,
  pgEnum,
  uniqueIndex,
  timestamp,
  boolean
} from 'drizzle-orm/pg-core';



import { facilities } from './facilities';

// --- Enums ---
export const genderEnum = pgEnum('gender', ['male', 'female']);

export const fingerEnum = pgEnum('finger_type', [
  'right_thumb',
  'right_index',
  'right_middle',
  'right_ring',
  'right_little',
  'left_thumb',
  'left_index',
  'left_middle',
  'left_ring',
  'left_little',
]);


export const qualificationEnum = pgEnum('qualification_level', [
  'grade_9',
  'grade_12',
  'gce',
  'certificate',
  'diploma',
  'bachelors',
  'masters',
  'phd',
  'other',
]);

export const roleEnum = pgEnum('role', [
  'gate_keeper',
  'reception',
  'do',
  'hr',
  'admin',
]);

export const rankEnum = pgEnum('rank', [
  'trainee',
  'warder',
  'wardress',
  'Sergeant',
  'sub_inpector',
  'inspector',
  'chief_inspector',
  'assintant_superintendant',
  'superintendant',
  'senior_superintendant',
  'assitant_commissioner',
  'senior_assitant_commissioner',
  'deputy_commissioner',
  'commissioner',
  'deputy_commissioner_general',
  'commissioner_general',
]);

export const maritalStatusEnum = pgEnum('marital_status', [
  'single',
  'married',
  'divorced',
  'widowed',
]);

// --- Tables ---
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  username: text('username').notNull().unique(),
  maritalStatus: maritalStatusEnum('marital_status').notNull(),
  firstname: text('firstname').notNull(),
  surname: text('surname').notNull(),
  servicenumber: integer('servicenumber').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull().default(''),
  token: text('token'),
  nrc: varchar('nrc', { length: 11 }).notNull().unique(),
  religion: text('religion').notNull(),
  gender: genderEnum('gender').notNull(),
  rank: rankEnum('rank'),
  role: roleEnum('role').default('gate_keeper').notNull(),
  dateOfBirth: date('dateofbirth').notNull(),
  dateOfEmployment: date('date_of_employment').notNull(),
  phone: varchar('phone', { length: 15 }).notNull().unique(),
  employeenumber: integer('employee_number').notNull().unique(),

  bankName: text('bank_name').notNull(),
  bankAccountNumber: varchar('bank_account_number', { length: 30 }).notNull(),
  imageUrl: text('image_url'),
  // Foreign key pointing to facilities.id
  facility: integer('facility').references(() => facilities.id, {
    onDelete: 'set null',
  }),
});

export const fingerprints = pgTable(
  'fingerprints',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),

    finger: fingerEnum('finger').notNull(),

    // Base64 or Hex biometric template extracted by your scanner SDK (ISO 19794-2 / ANSI 378 / FMD)
    templateData: text('template_data').notNull(),
    templateFormat: varchar('template_format', { length: 50 })
      .default('ISO_19794_2')
      .notNull(),

    // Optional NFIQ / scanner quality score (0-100) to reject poor scans
    qualityScore: integer('quality_score'),
    isActive: boolean('is_active').default(true).notNull(),

    enrolledBy: integer('enrolled_by').references(() => users.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [
    // Ensures each officer has at most one active template per specific finger
    uniqueIndex('user_finger_idx').on(t.userId, t.finger),
  ]
);

export const educationBackgrounds = pgTable('education_backgrounds', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  institution: text('institution').notNull(),
  qualification: qualificationEnum('qualification').notNull(),
  fieldOfStudy: text('field_of_study'),
  startYear: integer('start_year').notNull(),
  endYear: integer('end_year'),
  gradeOrResult: text('grade_or_result'),
});

export const nextOfKin = pgTable('next_of_kin', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  fullName: text('full_name').notNull(),
  relationship: text('relationship').notNull(),
  phone: varchar('phone', { length: 15 }).notNull(),
  nrc: varchar('nrc', { length: 11 }),
  address: text('address'),
});

export const promotions = pgTable('promotions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  rankName: rankEnum('rank').notNull(),
  dateOfPromotion: date('date_of_promotion').notNull(),
  remarks: text('remarks'),
});

export const children = pgTable('children', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  fullName: text('full_name').notNull(),
  gender: genderEnum('gender').notNull(),
  dateOfBirth: date('date_of_birth').notNull(),
});

// --- Relationships ---
export const usersRelations = relations(users, ({ one, many }) => ({
  facilityDetails: one(facilities, {
    fields: [users.facility],
    references: [facilities.id],
  }),

  // Officer profile sub-tables defined in this file
  education: many(educationBackgrounds),
  nextOfKin: many(nextOfKin),
  children: many(children),
  promotions: many(promotions),
  fingerprints: many(fingerprints),
}));

export const fingerprintsRelations = relations(fingerprints, ({ one }) => ({
  user: one(users, {
    fields: [fingerprints.userId],
    references: [users.id],
  }),
  enrolledByUser: one(users, {
    fields: [fingerprints.enrolledBy],
    references: [users.id],
  }),
}));

export const educationBackgroundsRelations = relations(educationBackgrounds, ({ one }) => ({
  user: one(users, {
    fields: [educationBackgrounds.userId],
    references: [users.id],
  }),
}));

export const nextOfKinRelations = relations(nextOfKin, ({ one }) => ({
  user: one(users, {
    fields: [nextOfKin.userId],
    references: [users.id],
  }),
}));

export const promotionsRelations = relations(promotions, ({ one }) => ({
  user: one(users, {
    fields: [promotions.userId],
    references: [users.id],
  }),
}));

export const childrenRelations = relations(children, ({ one }) => ({
  user: one(users, {
    fields: [children.userId],
    references: [users.id],
  }),
}));
