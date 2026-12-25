import {
  pgTable,
  serial,
  text,
  varchar,
  integer,
  date,
  timestamp,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { facilities } from './facilities';
import { genderEnum, maritalStatusEnum } from './users';

export const employees = pgTable('employees', {
  id: serial('id').primaryKey(),
  firstname: text('firstname').notNull(),
  surname: text('surname').notNull(),
  name: text('name').notNull(),
  employeenumber: integer('employee_number').notNull().unique(),
  nrc: varchar('nrc', { length: 11 }).notNull().unique(),
  gender: genderEnum('gender').notNull(),
  maritalStatus: maritalStatusEnum('marital_status').default('single').notNull(),
  religion: text('religion').notNull(),
  dateOfBirth: date('date_of_birth').notNull(),
  dateOfEmployment: date('date_of_employment').notNull(),
  phone: varchar('phone', { length: 15 }).notNull().unique(),
  position: varchar('position', { length: 255 }).notNull(), // e.g., Nurse, Clerk, Driver, Teacher
  department: varchar('department', { length: 255 }),

  bankName: text('bank_name').notNull(),
  bankAccountNumber: varchar('bank_account_number', { length: 30 }).notNull(),

  // Foreign key pointing to facilities.id
  facility: integer('facility').references(() => facilities.id, {
    onDelete: 'set null',
  }),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const employeesRelations = relations(employees, ({ one }) => ({
  facilityDetails: one(facilities, {
    fields: [employees.facility],
    references: [facilities.id],
  }),
}));
