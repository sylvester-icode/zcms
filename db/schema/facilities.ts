import {
  pgTable,
  pgEnum,
  serial,
  text,
  integer,
} from 'drizzle-orm/pg-core';

export const facilityTypeEnum = pgEnum('facility_type', ['region', 'headquarters', 'open_air' , 'medium' , 
    'maximum' , 'reformatory' , 'college']);

export const facilities = pgTable('facilities', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  type: facilityTypeEnum('type').default('region').notNull(),
  numberofOfficers : integer('number_of_officers').notNull(),
  numberofEmployees : integer('number_of_employees').notNull(),
  capacity: integer('capacity').default(0).notNull(),
});

