import {
  pgTable,
  pgEnum,
  serial,
  varchar,
  text,
  integer,
  real,
  numeric,
  date,
  timestamp,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { facilities } from './facilities';
import { gangs } from './gangs';
import { users, maritalStatusEnum, genderEnum } from './users';
import { inmateTransfers } from './transfers';
import { cells } from './cells';
// --- Enums ---
export const inmateStatusEnum = pgEnum('inmate_status', [
  'active',
  'released',
  'transferred',
]);

export const categoryEnum = pgEnum('categories', [
  'remand',
  'h_e_p',
  'convict',
  'juvenile',
  'juvenile_remand',
  'life',
  'condemned',
]);

export const epdAdjustmentReasonEnum = pgEnum('epd_adjustment_reason', [
  'initial_admission',
  'forfeited_remission',
  'remand_deduction',
  'subsequent_sentence',
  'remission_restored',
  'manual_correction',
]);

export const employmentStatusEnum = pgEnum('employment_status', [
  'employed',
  'self_employed',
  'unemployed',
]);

export const propertyCategoryEnum = pgEnum('property_category', [
  'cash',
  'electronics',
  'clothing',
  'documents',
  'jewelry',
  'other',
]);

export const propertyStatusEnum = pgEnum('property_status', [
  'stored',
  'transferred',
  'returned',
  'disposed',
  'confiscated',
]);

export const sentenceTypeEnum = pgEnum('sentence_type', [
  'substantive',
  'subsequent',
]);

export const sentenceExecutionEnum = pgEnum('sentence_execution', [
  'concurrent',
  'consecutive',
]);

export const escapeStatusEnum = pgEnum('escape_status', [
  'at_large',
  'recaptured',
  'deceased',
]);

// --- Table 1: Inmates ---
export const inmates = pgTable('inmates', {
  id: serial('id').primaryKey(),
  inmateNumber: varchar('inmate_number', { length: 100 }).notNull().unique(),
  serial: varchar('serial', { length: 100 }),

  
  // Personal & Demographic Details
  firstName: varchar('first_name', { length: 255 }).notNull(),
  lastName: varchar('last_name', { length: 255 }).notNull(),
  otherName: varchar('other_name', { length: 255 }),
  dateOfBirth: date('date_of_birth'),
  age: integer('age'),
  gender: genderEnum('gender').notNull(),
  maritalStatus: maritalStatusEnum('marital_status').default('single').notNull(),
  religion: text('religion').notNull(),
  children: integer('children').default(0),
  height: real('height'),
  placeOfBirth: varchar('place_of_birth', { length: 255 }),
  education: varchar('education', { length: 255 }),
  imageUrl: text('image_url'),

  // Employment
  occupation: varchar('occupation', { length: 255 }),
  employmentStatus: employmentStatusEnum('employment_status'),

  // Origin & Background
  village: varchar('village', { length: 255 }),
  district: varchar('district', { length: 255 }),
  province: varchar('province', { length: 255 }),
  country: varchar('country', { length: 255 }).default('Zambia'),
  tribe: varchar('tribe', { length: 100 }),
  chief: varchar('chief', { length: 255 }),

  // Physical Description
  colorOfHair: varchar('color_of_hair', { length: 100 }),
  complexion: varchar('complexion', { length: 100 }),
  bodyMark: text('body_mark'),

  // Family & Next of Kin
  nextOfKinRelationship: varchar('next_of_kin_relationship', { length: 100 }),
  nextOfKinFirstName: varchar('next_of_kin_first_name', { length: 255 }),
  nextOfKinLastName: varchar('next_of_kin_last_name', { length: 255 }),
  nextOfKinContact: varchar('next_of_kin_contact', { length: 50 }),
  fatherFirstName: varchar('father_first_name', { length: 255 }),
  fatherLastName: varchar('father_last_name', { length: 255 }),

  // Case, Legal & Sentence Details
  cellId: integer('cell_id').references(() => cells.id, {
  onDelete: 'set null',
}),
  status: inmateStatusEnum('status').default('active').notNull(),
  category: categoryEnum('category').default('remand').notNull(),
  crime: text('crime').notNull(),
  courtOfTrial: varchar('court_of_trial', { length: 255 }),
  policeStation: varchar('police_station', { length: 255 }),
  admissionDate: timestamp('admission_date').defaultNow().notNull(),
  convictionDate: date('conviction_date'),
  epd: date('epd'),
  expiryDate: date('expiry_date'),
  releaseDate: date('release_date'),

  // Flattened Aggregate Sentence
  sentenceDays: integer('sentence_days').default(0),
  sentenceMonths: integer('sentence_months').default(0),
  sentenceYears: integer('sentence_years').default(0),

  // Foreign Keys
  facilityId: integer('facility_id')
    .notNull()
    .references(() => facilities.id, { onDelete: 'restrict' }),
  gangId: integer('gang_id').references(() => gangs.id, {
    onDelete: 'set null',
  }),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});





// --- Table 2: Inmate Properties ---
export const inmateProperties = pgTable('inmate_properties', {
  id: serial('id').primaryKey(),
  inmateId: integer('inmate_id')
    .notNull()
    .references(() => inmates.id, { onDelete: 'cascade' }),
  itemName: varchar('item_name', { length: 255 }).notNull(),
  category: propertyCategoryEnum('category').default('other').notNull(),
  quantity: integer('quantity').default(1).notNull(),
  description: text('description'),
  serialNumber: varchar('serial_number', { length: 100 }),
  cashAmount: numeric('cash_amount', { precision: 10, scale: 2 }),
  imageUrl: text('image_url'),
  status: propertyStatusEnum('status').default('stored').notNull(),
  storageLocation: varchar('storage_location', { length: 255 }),
  facilityId: integer('facility_id')
    .notNull()
    .references(() => facilities.id, { onDelete: 'restrict' }),
  receivedById: integer('received_by_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  returnedById: integer('returned_by_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  returnedDate: timestamp('returned_date'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// --- Table 3: Inmate Sentences (Substantive / Subsequent & Concurrent / Consecutive) ---
export const inmateSentences = pgTable('inmate_sentences', {
  id: serial('id').primaryKey(),
  inmateId: integer('inmate_id')
    .notNull()
    .references(() => inmates.id, { onDelete: 'cascade' }),

  countNumber: integer('count_number').default(1).notNull(),
  sentenceType: sentenceTypeEnum('sentence_type')
    .default('substantive')
    .notNull(),
  execution: sentenceExecutionEnum('execution')
    .default('concurrent')
    .notNull(),

  offence: text('offence').notNull(),
  courtOfTrial: varchar('court_of_trial', { length: 255 }),
  caseNumber: varchar('case_number', { length: 100 }),
  convictionDate: date('conviction_date'),

  years: integer('years').default(0).notNull(),
  months: integer('months').default(0).notNull(),
  days: integer('days').default(0).notNull(),

  epd: date('epd'),
  expiryDate: date('expiry_date'),
  remarks: text('remarks'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});


// --- Table 4 : Inmate 
export const inmateEpdHistory = pgTable('inmate_epd_history', {
  id: serial('id').primaryKey(),
  inmateId: integer('inmate_id')
    .notNull()
    .references(() => inmates.id, { onDelete: 'cascade' }),

  previousEpd: date('previous_epd'),
  newEpd: date('new_epd').notNull(),
  previousExpiryDate: date('previous_expiry_date'),
  newExpiryDate: date('new_expiry_date'),

  reason: epdAdjustmentReasonEnum('reason').notNull(),
  daysAdjusted: integer('days_adjusted').default(0).notNull(), // + for forfeited days, - for remand deduction
  remarks: text('remarks').notNull(),

  recordedById: integer('recorded_by_id')
    .notNull()
    .references(() => users.id, { onDelete: 'restrict' }),

  createdAt: timestamp('created_at').defaultNow().notNull(),
});


//excape table 

export const inmateEscapes = pgTable('inmate_escapes', {
  id: serial('id').primaryKey(),
  inmateId: integer('inmate_id')
    .notNull()
    .references(() => inmates.id, { onDelete: 'cascade' }),
  facilityId: integer('facility_id')
    .notNull()
    .references(() => facilities.id, { onDelete: 'restrict' }),

  escapeDate: date('escape_date').notNull(),
  escapeLocation: varchar('escape_location', { length: 255 }), // e.g. Farm Work Party, Hospital Ward, Perimeter Fence
  circumstances: text('circumstances').notNull(),
  escortOfficers: text('escort_officers'),

  status: escapeStatusEnum('status').default('at_large').notNull(),
  recaptureDate: date('recapture_date'),
  recaptureLocation: varchar('recapture_location', { length: 255 }),
  recaptureRemarks: text('recapture_remarks'),

  reportedById: integer('reported_by_id')
    .notNull()
    .references(() => users.id, { onDelete: 'restrict' }),
  updatedById: integer('updated_by_id').references(() => users.id, {
    onDelete: 'set null',
  }),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});


// --- Relations ---
export const inmatesRelations = relations(inmates, ({ one, many }) => ({
  facility: one(facilities, {
    fields: [inmates.facilityId],
    references: [facilities.id],
  }),
  gang: one(gangs, {
    fields: [inmates.gangId],
    references: [gangs.id],
  }),
  cell: one(cells, {
  fields: [inmates.cellId],
  references: [cells.id],
}),
  transfers: many(inmateTransfers),
  properties: many(inmateProperties),
  sentences: many(inmateSentences),
}));

export const inmatePropertiesRelations = relations(
  inmateProperties,
  ({ one }) => ({
    inmate: one(inmates, {
      fields: [inmateProperties.inmateId],
      references: [inmates.id],
    }),
    facility: one(facilities, {
      fields: [inmateProperties.facilityId],
      references: [facilities.id],
    }),
    receivedBy: one(users, {
      fields: [inmateProperties.receivedById],
      references: [users.id],
      relationName: 'propertiesReceivedBy',
    }),
    returnedBy: one(users, {
      fields: [inmateProperties.returnedById],
      references: [users.id],
      relationName: 'propertiesReturnedBy',
    }),
  })
);

export const inmateEscapesRelations = relations(inmateEscapes, ({ one }) => ({
  inmate: one(inmates, {
    fields: [inmateEscapes.inmateId],
    references: [inmates.id],
  }),
  facility: one(facilities, {
    fields: [inmateEscapes.facilityId],
    references: [facilities.id],
  }),
  reportedBy: one(users, {
    fields: [inmateEscapes.reportedById],
    references: [users.id],
  }),
}));

export const inmateEpdHistoryRelations = relations(
  inmateEpdHistory,
  ({ one }) => ({
    inmate: one(inmates, {
      fields: [inmateEpdHistory.inmateId],
      references: [inmates.id],
    }),
    recordedBy: one(users, {
      fields: [inmateEpdHistory.recordedById],
      references: [users.id],
    }),
  })
);

export const inmateSentencesRelations = relations(
  inmateSentences,
  ({ one }) => ({
    inmate: one(inmates, {
      fields: [inmateSentences.inmateId],
      references: [inmates.id],
    }),
  })
);
