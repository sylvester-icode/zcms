CREATE TYPE "public"."finger_type" AS ENUM('right_thumb', 'right_index', 'right_middle', 'right_ring', 'right_little', 'left_thumb', 'left_index', 'left_middle', 'left_ring', 'left_little');--> statement-breakpoint
CREATE TYPE "public"."gender" AS ENUM('male', 'female');--> statement-breakpoint
CREATE TYPE "public"."marital_status" AS ENUM('single', 'married', 'divorced', 'widowed');--> statement-breakpoint
CREATE TYPE "public"."qualification_level" AS ENUM('grade_9', 'grade_12', 'gce', 'certificate', 'diploma', 'bachelors', 'masters', 'phd', 'other');--> statement-breakpoint
CREATE TYPE "public"."rank" AS ENUM('trainee', 'warder', 'wardress', 'Sergeant', 'sub_inpector', 'inspector', 'chief_inspector', 'assintant_superintendant', 'superintendant', 'senior_superintendant', 'assitant_commissioner', 'senior_assitant_commissioner', 'deputy_commissioner', 'commissioner', 'deputy_commissioner_general', 'commissioner_general');--> statement-breakpoint
CREATE TYPE "public"."role" AS ENUM('gate_keeper', 'reception', 'do', 'hr', 'admin');--> statement-breakpoint
CREATE TYPE "public"."categories" AS ENUM('remand', 'h_e_p', 'convict', 'juvenile', 'juvenile_remand', 'life', 'condemned');--> statement-breakpoint
CREATE TYPE "public"."employment_status" AS ENUM('employed', 'self_employed', 'unemployed');--> statement-breakpoint
CREATE TYPE "public"."epd_adjustment_reason" AS ENUM('initial_admission', 'forfeited_remission', 'remand_deduction', 'subsequent_sentence', 'remission_restored', 'manual_correction');--> statement-breakpoint
CREATE TYPE "public"."escape_status" AS ENUM('at_large', 'recaptured', 'deceased');--> statement-breakpoint
CREATE TYPE "public"."inmate_status" AS ENUM('active', 'released', 'transferred');--> statement-breakpoint
CREATE TYPE "public"."property_category" AS ENUM('cash', 'electronics', 'clothing', 'documents', 'jewelry', 'other');--> statement-breakpoint
CREATE TYPE "public"."property_status" AS ENUM('stored', 'transferred', 'returned', 'disposed', 'confiscated');--> statement-breakpoint
CREATE TYPE "public"."sentence_execution" AS ENUM('concurrent', 'consecutive');--> statement-breakpoint
CREATE TYPE "public"."sentence_type" AS ENUM('substantive', 'subsequent');--> statement-breakpoint
CREATE TYPE "public"."transfer_status" AS ENUM('pending', 'in_transit', 'completed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."facility_type" AS ENUM('region', 'headquarters', 'open_air', 'medium', 'maximum', 'reformatory', 'college');--> statement-breakpoint
CREATE TYPE "public"."leave_status" AS ENUM('pending', 'approved', 'rejected', 'completed');--> statement-breakpoint
CREATE TYPE "public"."leave_type" AS ENUM('study_leave', 'vacation', 'occasional_leave', 'sick_in_quarters', 'local_leave', 'permission', 'on_duty', 'off_duty', 'maternity', 'paternity', 'compassionate_leave', 'on_suspension', 'deserter');--> statement-breakpoint
CREATE TYPE "public"."cell_category" AS ENUM('general', 'remand', 'convict', 'juvenile', 'female', 'maximum_security', 'isolation', 'medical_bay', 'penal_block');--> statement-breakpoint
CREATE TYPE "public"."cell_status" AS ENUM('active', 'maintenance', 'quarantine', 'closed');--> statement-breakpoint
CREATE TYPE "public"."court_appearance_purpose" AS ENUM('mention', 'plea', 'trial_continuation', 'bail_hearing', 'ruling_judgment', 'sentencing', 'committal');--> statement-breakpoint
CREATE TYPE "public"."court_appearance_status" AS ENUM('scheduled', 'produced_adjourned', 'convicted_sentenced', 'acquitted_discharged', 'released_on_bail', 'not_produced');--> statement-breakpoint
CREATE TABLE "children" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"full_name" text NOT NULL,
	"gender" "gender" NOT NULL,
	"date_of_birth" date NOT NULL
);
--> statement-breakpoint
CREATE TABLE "education_backgrounds" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"institution" text NOT NULL,
	"qualification" "qualification_level" NOT NULL,
	"field_of_study" text,
	"start_year" integer NOT NULL,
	"end_year" integer,
	"grade_or_result" text
);
--> statement-breakpoint
CREATE TABLE "fingerprints" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"finger" "finger_type" NOT NULL,
	"template_data" text NOT NULL,
	"template_format" varchar(50) DEFAULT 'ISO_19794_2' NOT NULL,
	"quality_score" integer,
	"is_active" boolean DEFAULT true NOT NULL,
	"enrolled_by" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "next_of_kin" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"full_name" text NOT NULL,
	"relationship" text NOT NULL,
	"phone" varchar(15) NOT NULL,
	"nrc" varchar(11),
	"address" text
);
--> statement-breakpoint
CREATE TABLE "promotions" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"rank" "rank" NOT NULL,
	"date_of_promotion" date NOT NULL,
	"remarks" text
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"username" text NOT NULL,
	"marital_status" "marital_status" NOT NULL,
	"firstname" text NOT NULL,
	"surname" text NOT NULL,
	"servicenumber" integer NOT NULL,
	"name" text NOT NULL,
	"password_hash" text DEFAULT '' NOT NULL,
	"token" text,
	"nrc" varchar(11) NOT NULL,
	"religion" text NOT NULL,
	"gender" "gender" NOT NULL,
	"rank" "rank",
	"role" "role" DEFAULT 'gate_keeper' NOT NULL,
	"dateofbirth" date NOT NULL,
	"date_of_employment" date NOT NULL,
	"phone" varchar(15) NOT NULL,
	"employee_number" integer NOT NULL,
	"bank_name" text NOT NULL,
	"bank_account_number" varchar(30) NOT NULL,
	"facility" integer,
	CONSTRAINT "users_username_unique" UNIQUE("username"),
	CONSTRAINT "users_servicenumber_unique" UNIQUE("servicenumber"),
	CONSTRAINT "users_nrc_unique" UNIQUE("nrc"),
	CONSTRAINT "users_phone_unique" UNIQUE("phone"),
	CONSTRAINT "users_employee_number_unique" UNIQUE("employee_number")
);
--> statement-breakpoint
CREATE TABLE "gangs" (
	"id" serial PRIMARY KEY NOT NULL,
	"gang_name" varchar(255) NOT NULL,
	"service_number" integer,
	"user_id" integer,
	"number_in" integer DEFAULT 0,
	"number_out" integer DEFAULT 0,
	"approved_by_id" integer,
	"updated_by_id" integer,
	"facility_id" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "inmate_epd_history" (
	"id" serial PRIMARY KEY NOT NULL,
	"inmate_id" integer NOT NULL,
	"previous_epd" date,
	"new_epd" date NOT NULL,
	"previous_expiry_date" date,
	"new_expiry_date" date,
	"reason" "epd_adjustment_reason" NOT NULL,
	"days_adjusted" integer DEFAULT 0 NOT NULL,
	"remarks" text NOT NULL,
	"recorded_by_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "inmate_escapes" (
	"id" serial PRIMARY KEY NOT NULL,
	"inmate_id" integer NOT NULL,
	"facility_id" integer NOT NULL,
	"escape_date" date NOT NULL,
	"escape_location" varchar(255),
	"circumstances" text NOT NULL,
	"escort_officers" text,
	"status" "escape_status" DEFAULT 'at_large' NOT NULL,
	"recapture_date" date,
	"recapture_location" varchar(255),
	"recapture_remarks" text,
	"reported_by_id" integer NOT NULL,
	"updated_by_id" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "inmate_properties" (
	"id" serial PRIMARY KEY NOT NULL,
	"inmate_id" integer NOT NULL,
	"item_name" varchar(255) NOT NULL,
	"category" "property_category" DEFAULT 'other' NOT NULL,
	"quantity" integer DEFAULT 1 NOT NULL,
	"description" text,
	"serial_number" varchar(100),
	"cash_amount" numeric(10, 2),
	"image_url" text,
	"status" "property_status" DEFAULT 'stored' NOT NULL,
	"storage_location" varchar(255),
	"facility_id" integer NOT NULL,
	"received_by_id" integer,
	"returned_by_id" integer,
	"returned_date" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "inmate_sentences" (
	"id" serial PRIMARY KEY NOT NULL,
	"inmate_id" integer NOT NULL,
	"count_number" integer DEFAULT 1 NOT NULL,
	"sentence_type" "sentence_type" DEFAULT 'substantive' NOT NULL,
	"execution" "sentence_execution" DEFAULT 'concurrent' NOT NULL,
	"offence" text NOT NULL,
	"court_of_trial" varchar(255),
	"case_number" varchar(100),
	"conviction_date" date,
	"years" integer DEFAULT 0 NOT NULL,
	"months" integer DEFAULT 0 NOT NULL,
	"days" integer DEFAULT 0 NOT NULL,
	"epd" date,
	"expiry_date" date,
	"remarks" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "inmates" (
	"id" serial PRIMARY KEY NOT NULL,
	"inmate_number" varchar(100) NOT NULL,
	"serial" varchar(100),
	"first_name" varchar(255) NOT NULL,
	"last_name" varchar(255) NOT NULL,
	"other_name" varchar(255),
	"date_of_birth" date,
	"age" integer,
	"gender" "gender" NOT NULL,
	"marital_status" "marital_status" DEFAULT 'single' NOT NULL,
	"religion" text NOT NULL,
	"children" integer DEFAULT 0,
	"height" real,
	"place_of_birth" varchar(255),
	"education" varchar(255),
	"image_url" text,
	"occupation" varchar(255),
	"employment_status" "employment_status",
	"village" varchar(255),
	"district" varchar(255),
	"province" varchar(255),
	"country" varchar(255) DEFAULT 'Zambia',
	"tribe" varchar(100),
	"chief" varchar(255),
	"color_of_hair" varchar(100),
	"complexion" varchar(100),
	"body_mark" text,
	"next_of_kin_relationship" varchar(100),
	"next_of_kin_first_name" varchar(255),
	"next_of_kin_last_name" varchar(255),
	"next_of_kin_contact" varchar(50),
	"father_first_name" varchar(255),
	"father_last_name" varchar(255),
	"cell_id" integer,
	"status" "inmate_status" DEFAULT 'active' NOT NULL,
	"category" "categories" DEFAULT 'remand' NOT NULL,
	"crime" text NOT NULL,
	"court_of_trial" varchar(255),
	"police_station" varchar(255),
	"admission_date" timestamp DEFAULT now() NOT NULL,
	"conviction_date" date,
	"epd" date,
	"expiry_date" date,
	"release_date" date,
	"sentence_days" integer DEFAULT 0,
	"sentence_months" integer DEFAULT 0,
	"sentence_years" integer DEFAULT 0,
	"facility_id" integer NOT NULL,
	"gang_id" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "inmates_inmate_number_unique" UNIQUE("inmate_number")
);
--> statement-breakpoint
CREATE TABLE "inmate_transfers" (
	"id" serial PRIMARY KEY NOT NULL,
	"inmate_id" integer NOT NULL,
	"from" integer NOT NULL,
	"to" integer NOT NULL,
	"from_facility_id" integer NOT NULL,
	"to_facility_id" integer NOT NULL,
	"reason" text NOT NULL,
	"status" "transfer_status" DEFAULT 'pending' NOT NULL,
	"transfer_date" timestamp DEFAULT now() NOT NULL,
	"completed_date" timestamp,
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "officer_transfers" (
	"id" serial PRIMARY KEY NOT NULL,
	"officer_id" integer NOT NULL,
	"from_facility_id" integer,
	"to_facility_id" integer NOT NULL,
	"reason" text NOT NULL,
	"order_reference" text,
	"status" "transfer_status" DEFAULT 'pending' NOT NULL,
	"requested_by_id" integer NOT NULL,
	"approved_by_id" integer,
	"effective_date" date NOT NULL,
	"completed_at" timestamp,
	"remarks" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "facilities" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"type" "facility_type" DEFAULT 'region' NOT NULL,
	"number_of_officers" integer NOT NULL,
	"number_of_employees" integer NOT NULL,
	"capacity" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "discharges" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"status" varchar(100),
	"approved" boolean DEFAULT false NOT NULL,
	"inmate_id" integer,
	"prepared_by" integer NOT NULL,
	"facility" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "other_persons" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"description" text,
	"description2" text,
	"time_in" timestamp DEFAULT now() NOT NULL,
	"time_out" timestamp,
	"facility" integer NOT NULL,
	"updated_by" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "visitors" (
	"id" serial PRIMARY KEY NOT NULL,
	"nrc" varchar(20) NOT NULL,
	"firstname" varchar(255) NOT NULL,
	"lastname" varchar(255) NOT NULL,
	"relationship" varchar(100) NOT NULL,
	"address" text NOT NULL,
	"contact" varchar(50) NOT NULL,
	"approved" boolean DEFAULT false NOT NULL,
	"items_brought" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"facility" integer NOT NULL,
	"inmate" integer NOT NULL,
	"prepared_by" integer NOT NULL,
	"received_by" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "attendance" (
	"id" serial PRIMARY KEY NOT NULL,
	"servicenumber" integer NOT NULL,
	"rank" "rank",
	"firstname" varchar(255) NOT NULL,
	"surname" varchar(255) NOT NULL,
	"post_id" integer NOT NULL,
	"created_by" integer NOT NULL,
	"updated_by" integer,
	"facility" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "post_login_books" (
	"id" serial PRIMARY KEY NOT NULL,
	"post_id" integer NOT NULL,
	"facility_id" integer NOT NULL,
	"officer_id" integer NOT NULL,
	"time_in" timestamp DEFAULT now() NOT NULL,
	"time_out" timestamp,
	"shift" varchar(50),
	"remarks" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "posts" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"description" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"facility_id" integer NOT NULL,
	"created_by" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "admissions" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(255),
	"status" varchar(100),
	"prepared_by_id" integer,
	"facility_id" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "employees" (
	"id" serial PRIMARY KEY NOT NULL,
	"firstname" text NOT NULL,
	"surname" text NOT NULL,
	"name" text NOT NULL,
	"employee_number" integer NOT NULL,
	"nrc" varchar(11) NOT NULL,
	"gender" "gender" NOT NULL,
	"marital_status" "marital_status" DEFAULT 'single' NOT NULL,
	"religion" text NOT NULL,
	"date_of_birth" date NOT NULL,
	"date_of_employment" date NOT NULL,
	"phone" varchar(15) NOT NULL,
	"position" varchar(255) NOT NULL,
	"department" varchar(255),
	"bank_name" text NOT NULL,
	"bank_account_number" varchar(30) NOT NULL,
	"facility" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "employees_employee_number_unique" UNIQUE("employee_number"),
	CONSTRAINT "employees_nrc_unique" UNIQUE("nrc"),
	CONSTRAINT "employees_phone_unique" UNIQUE("phone")
);
--> statement-breakpoint
CREATE TABLE "senior_officers" (
	"id" serial PRIMARY KEY NOT NULL,
	"description" text,
	"description2" text,
	"service_number" integer,
	"officer_rank" "rank",
	"officer_first_name" varchar(255),
	"officer_surname" varchar(255),
	"user_id" integer,
	"updated_by_id" integer,
	"facility_id" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "officer_leaves" (
	"id" serial PRIMARY KEY NOT NULL,
	"officer_id" integer NOT NULL,
	"facility_id" integer NOT NULL,
	"leave_type" "leave_type" DEFAULT 'vacation' NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"days_count" integer NOT NULL,
	"reason" text NOT NULL,
	"status" "leave_status" DEFAULT 'pending' NOT NULL,
	"decision_remarks" text,
	"requested_by_id" integer NOT NULL,
	"approved_by_id" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cells" (
	"id" serial PRIMARY KEY NOT NULL,
	"cell_number" varchar(100) NOT NULL,
	"block_name" varchar(150) NOT NULL,
	"category" "cell_category" DEFAULT 'general' NOT NULL,
	"capacity" integer DEFAULT 10 NOT NULL,
	"status" "cell_status" DEFAULT 'active' NOT NULL,
	"notes" text,
	"facility_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "court_mentions" (
	"id" serial PRIMARY KEY NOT NULL,
	"inmate_id" integer NOT NULL,
	"facility_id" integer NOT NULL,
	"court_name" varchar(255) NOT NULL,
	"cause_number" varchar(120),
	"mention_date" date NOT NULL,
	"purpose" "court_appearance_purpose" DEFAULT 'mention' NOT NULL,
	"status" "court_appearance_status" DEFAULT 'scheduled' NOT NULL,
	"escort_officers" text,
	"outcome_remarks" text,
	"next_mention_date" date,
	"recorded_by_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "children" ADD CONSTRAINT "children_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "education_backgrounds" ADD CONSTRAINT "education_backgrounds_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fingerprints" ADD CONSTRAINT "fingerprints_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fingerprints" ADD CONSTRAINT "fingerprints_enrolled_by_users_id_fk" FOREIGN KEY ("enrolled_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "next_of_kin" ADD CONSTRAINT "next_of_kin_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "promotions" ADD CONSTRAINT "promotions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_facility_facilities_id_fk" FOREIGN KEY ("facility") REFERENCES "public"."facilities"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gangs" ADD CONSTRAINT "gangs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gangs" ADD CONSTRAINT "gangs_approved_by_id_users_id_fk" FOREIGN KEY ("approved_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gangs" ADD CONSTRAINT "gangs_updated_by_id_users_id_fk" FOREIGN KEY ("updated_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gangs" ADD CONSTRAINT "gangs_facility_id_facilities_id_fk" FOREIGN KEY ("facility_id") REFERENCES "public"."facilities"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inmate_epd_history" ADD CONSTRAINT "inmate_epd_history_inmate_id_inmates_id_fk" FOREIGN KEY ("inmate_id") REFERENCES "public"."inmates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inmate_epd_history" ADD CONSTRAINT "inmate_epd_history_recorded_by_id_users_id_fk" FOREIGN KEY ("recorded_by_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inmate_escapes" ADD CONSTRAINT "inmate_escapes_inmate_id_inmates_id_fk" FOREIGN KEY ("inmate_id") REFERENCES "public"."inmates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inmate_escapes" ADD CONSTRAINT "inmate_escapes_facility_id_facilities_id_fk" FOREIGN KEY ("facility_id") REFERENCES "public"."facilities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inmate_escapes" ADD CONSTRAINT "inmate_escapes_reported_by_id_users_id_fk" FOREIGN KEY ("reported_by_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inmate_escapes" ADD CONSTRAINT "inmate_escapes_updated_by_id_users_id_fk" FOREIGN KEY ("updated_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inmate_properties" ADD CONSTRAINT "inmate_properties_inmate_id_inmates_id_fk" FOREIGN KEY ("inmate_id") REFERENCES "public"."inmates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inmate_properties" ADD CONSTRAINT "inmate_properties_facility_id_facilities_id_fk" FOREIGN KEY ("facility_id") REFERENCES "public"."facilities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inmate_properties" ADD CONSTRAINT "inmate_properties_received_by_id_users_id_fk" FOREIGN KEY ("received_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inmate_properties" ADD CONSTRAINT "inmate_properties_returned_by_id_users_id_fk" FOREIGN KEY ("returned_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inmate_sentences" ADD CONSTRAINT "inmate_sentences_inmate_id_inmates_id_fk" FOREIGN KEY ("inmate_id") REFERENCES "public"."inmates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inmates" ADD CONSTRAINT "inmates_cell_id_cells_id_fk" FOREIGN KEY ("cell_id") REFERENCES "public"."cells"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inmates" ADD CONSTRAINT "inmates_facility_id_facilities_id_fk" FOREIGN KEY ("facility_id") REFERENCES "public"."facilities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inmates" ADD CONSTRAINT "inmates_gang_id_gangs_id_fk" FOREIGN KEY ("gang_id") REFERENCES "public"."gangs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inmate_transfers" ADD CONSTRAINT "inmate_transfers_inmate_id_inmates_id_fk" FOREIGN KEY ("inmate_id") REFERENCES "public"."inmates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inmate_transfers" ADD CONSTRAINT "inmate_transfers_from_users_id_fk" FOREIGN KEY ("from") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inmate_transfers" ADD CONSTRAINT "inmate_transfers_to_users_id_fk" FOREIGN KEY ("to") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inmate_transfers" ADD CONSTRAINT "inmate_transfers_from_facility_id_facilities_id_fk" FOREIGN KEY ("from_facility_id") REFERENCES "public"."facilities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inmate_transfers" ADD CONSTRAINT "inmate_transfers_to_facility_id_facilities_id_fk" FOREIGN KEY ("to_facility_id") REFERENCES "public"."facilities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "officer_transfers" ADD CONSTRAINT "officer_transfers_officer_id_users_id_fk" FOREIGN KEY ("officer_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "officer_transfers" ADD CONSTRAINT "officer_transfers_from_facility_id_facilities_id_fk" FOREIGN KEY ("from_facility_id") REFERENCES "public"."facilities"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "officer_transfers" ADD CONSTRAINT "officer_transfers_to_facility_id_facilities_id_fk" FOREIGN KEY ("to_facility_id") REFERENCES "public"."facilities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "officer_transfers" ADD CONSTRAINT "officer_transfers_requested_by_id_users_id_fk" FOREIGN KEY ("requested_by_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "officer_transfers" ADD CONSTRAINT "officer_transfers_approved_by_id_users_id_fk" FOREIGN KEY ("approved_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "discharges" ADD CONSTRAINT "discharges_inmate_id_inmates_id_fk" FOREIGN KEY ("inmate_id") REFERENCES "public"."inmates"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "discharges" ADD CONSTRAINT "discharges_prepared_by_users_id_fk" FOREIGN KEY ("prepared_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "discharges" ADD CONSTRAINT "discharges_facility_facilities_id_fk" FOREIGN KEY ("facility") REFERENCES "public"."facilities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "other_persons" ADD CONSTRAINT "other_persons_facility_facilities_id_fk" FOREIGN KEY ("facility") REFERENCES "public"."facilities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "other_persons" ADD CONSTRAINT "other_persons_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visitors" ADD CONSTRAINT "visitors_facility_facilities_id_fk" FOREIGN KEY ("facility") REFERENCES "public"."facilities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visitors" ADD CONSTRAINT "visitors_inmate_inmates_id_fk" FOREIGN KEY ("inmate") REFERENCES "public"."inmates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visitors" ADD CONSTRAINT "visitors_prepared_by_users_id_fk" FOREIGN KEY ("prepared_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visitors" ADD CONSTRAINT "visitors_received_by_users_id_fk" FOREIGN KEY ("received_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance" ADD CONSTRAINT "attendance_post_id_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance" ADD CONSTRAINT "attendance_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance" ADD CONSTRAINT "attendance_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance" ADD CONSTRAINT "attendance_facility_facilities_id_fk" FOREIGN KEY ("facility") REFERENCES "public"."facilities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "post_login_books" ADD CONSTRAINT "post_login_books_post_id_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "post_login_books" ADD CONSTRAINT "post_login_books_facility_id_facilities_id_fk" FOREIGN KEY ("facility_id") REFERENCES "public"."facilities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "post_login_books" ADD CONSTRAINT "post_login_books_officer_id_users_id_fk" FOREIGN KEY ("officer_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "posts" ADD CONSTRAINT "posts_facility_id_facilities_id_fk" FOREIGN KEY ("facility_id") REFERENCES "public"."facilities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "posts" ADD CONSTRAINT "posts_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admissions" ADD CONSTRAINT "admissions_prepared_by_id_users_id_fk" FOREIGN KEY ("prepared_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admissions" ADD CONSTRAINT "admissions_facility_id_facilities_id_fk" FOREIGN KEY ("facility_id") REFERENCES "public"."facilities"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "employees" ADD CONSTRAINT "employees_facility_facilities_id_fk" FOREIGN KEY ("facility") REFERENCES "public"."facilities"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "senior_officers" ADD CONSTRAINT "senior_officers_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "senior_officers" ADD CONSTRAINT "senior_officers_updated_by_id_users_id_fk" FOREIGN KEY ("updated_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "senior_officers" ADD CONSTRAINT "senior_officers_facility_id_facilities_id_fk" FOREIGN KEY ("facility_id") REFERENCES "public"."facilities"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "officer_leaves" ADD CONSTRAINT "officer_leaves_officer_id_users_id_fk" FOREIGN KEY ("officer_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "officer_leaves" ADD CONSTRAINT "officer_leaves_facility_id_facilities_id_fk" FOREIGN KEY ("facility_id") REFERENCES "public"."facilities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "officer_leaves" ADD CONSTRAINT "officer_leaves_requested_by_id_users_id_fk" FOREIGN KEY ("requested_by_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "officer_leaves" ADD CONSTRAINT "officer_leaves_approved_by_id_users_id_fk" FOREIGN KEY ("approved_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cells" ADD CONSTRAINT "cells_facility_id_facilities_id_fk" FOREIGN KEY ("facility_id") REFERENCES "public"."facilities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "court_mentions" ADD CONSTRAINT "court_mentions_inmate_id_inmates_id_fk" FOREIGN KEY ("inmate_id") REFERENCES "public"."inmates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "court_mentions" ADD CONSTRAINT "court_mentions_facility_id_facilities_id_fk" FOREIGN KEY ("facility_id") REFERENCES "public"."facilities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "court_mentions" ADD CONSTRAINT "court_mentions_recorded_by_id_users_id_fk" FOREIGN KEY ("recorded_by_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "user_finger_idx" ON "fingerprints" USING btree ("user_id","finger");--> statement-breakpoint
CREATE UNIQUE INDEX "facility_post_name_idx" ON "posts" USING btree ("facility_id","name");