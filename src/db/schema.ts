import { pgTable, uuid, varchar, timestamp, integer, pgEnum, date, numeric, boolean, text} from 'drizzle-orm/pg-core';
import { relations } from "drizzle-orm";
// import { text } from 'stream/consumers';

export const memberRoleEnum = ['admin', 'member', 'board'] as const;
export type MemberRole = typeof memberRoleEnum[number];

export const memberStatusEnum = ['active', 'inactive', 'pending', 'rejected', 'suspended', 'imported'] as const;
export type MemberStatus = typeof memberStatusEnum[number];

export const paymentStatusEnum = ['pending', 'approved', 'rejected'] as const;
export type PaymentStatus = typeof paymentStatusEnum[number];

export const members = pgTable('members', {
  id: uuid('id').primaryKey().defaultRandom(),
  memberNumber: integer("member_number").notNull().unique(),
  email: varchar('email', { length: 255 }).unique(),
  passwordHash: varchar('password_hash', { length: 255 }),
  name: varchar('name', { length: 255 }).notNull(),
  birthDate: date('birth_date'),
  address: varchar('address', { length: 255 }),
  nif: varchar('nif', { length: 9 }),
  phone: varchar('phone', { length: 20 }),
  profession: varchar('profession', { length: 100 }),
  professionalLicenseNumber: varchar('professional_license_number', { length: 50 }),
  district: varchar('district', { length: 50 }),
  institution: varchar('institution', { length: 255 }),
  habilitacoes: varchar('academic_qualifications', { length: 255 }).array(),
  certificatesUrls: varchar('certificates_urls', { length: 500 }).array(),
  profilePhotoUrl: varchar('profile_photo_url', { length: 500 }),
  professionalCardUrl: varchar('professional_card_url', { length: 500 }),
  role: varchar('role', { length: 50 }).notNull().default('member').$type<MemberRole>(),
  status: varchar('status', { length: 20 }).default('imported').$type<MemberStatus>(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().$onUpdate(() => new Date()).notNull(),
  receiptProofUrl: varchar('receipt_proof_url', { length: 500 }),
  paymentStatus: varchar('payment_status', { length: 150 }).$type<PaymentStatus>().default('pending'), // pending | approved | rejected
  specialties: varchar("specialties", { length: 100 }).array(),
  legacyMember: boolean("legacy_member").default(false).notNull(),
  profileCompleted: boolean("profile_completed").default(false).notNull(),
  isPublicTherapist: boolean('is_public_therapist').default(false).notNull(),
  lastQuotaPaidYear: integer("last_quota_paid_year"),
});

export type Member = typeof members.$inferSelect;
export type NewMember = typeof members.$inferInsert;


export const membershipTypeEnum = pgEnum('membership_type', [
  'yearly',
  'semester'
]);

export const memberships = pgTable('memberships', {
  id: uuid('id').defaultRandom().primaryKey(),

  memberId: uuid('member_id')
    .notNull()
    .references(() => members.id, { onDelete: 'cascade' }),

  startDate: date('start_date').notNull(),
  endDate: date('end_date').notNull(),

  type: membershipTypeEnum('type').notNull(),

  amount: numeric('amount', { precision: 10, scale: 2 }).notNull(),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at')
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull()
});

export const membershipsRelations = relations(memberships, ({ one }) => ({
  member: one(members, {
    fields: [memberships.memberId],
    references: [members.id]
  })
}));

export const membersRelations = relations(members, ({ many }) => ({
  memberships: many(memberships),
}));

export const eventTypeEnum = pgEnum("event_type", [
  "conference",
  "seminar",
  "workshop",
  "webinar",
  "course",
]);

export const trainings = pgTable('trainings', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description').notNull(),
  imageUrl: varchar('image_url', { length: 500 }),
  startDate: timestamp('start_date').notNull(),
  location: varchar('location', { length: 255 }),
  registrationUrl: varchar('registration_url', { length: 500 }).notNull(),
  isPublished: boolean('is_published').default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  
  duration: varchar('duration', { length: 100 }),
  instructor: varchar('instructor', { length: 255 }),
  modules: integer('modules'),
  highlights: text('highlights'),
  price: varchar('price', { length: 100 }),
  format: varchar('format', { length: 50 }),
  level: varchar('level', { length: 50 }),
  certification: boolean('certification').default(false),
});

export type Training = typeof trainings.$inferSelect;
export type NewTraining = typeof trainings.$inferInsert;


export const news = pgTable('news', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: varchar('title', { length: 255 }).notNull(),
  excerpt: varchar('excerpt', { length: 500 }),
  content: text('content').notNull(),
  imageUrl: varchar('image_url', { length: 500 }).notNull(),
  // Whether visitors can see this article
  isPublished: boolean('is_published').notNull().default(true),
  publishedAt: timestamp('published_at').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull()
});

export const events = pgTable('events', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description').notNull(),
  imageUrl: varchar('image_url', { length: 500 }),
  startDate: timestamp('start_date').notNull(),
  endDate: timestamp('end_date'),
  location: varchar('location', { length: 255 }),
  registrationUrl: varchar('registration_url', { length: 500 }),
  type: eventTypeEnum("type").notNull(),
  speaker: varchar('speaker', { length: 255 }),
  duration: varchar('duration', { length: 100 }),
  price: varchar('price', { length: 100 }),
  level: varchar('level', { length: 100 }),
  isPublished: boolean('is_published').default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export type Event = typeof events.$inferSelect;
export type NewEvent = typeof events.$inferInsert;

export const newsImages = pgTable('news_images', {
  id: uuid('id').primaryKey().defaultRandom(),
  newsId: uuid('news_id')
    .notNull()
    .references(() => news.id, { onDelete: 'cascade' }),

  imageUrl: varchar('image_url', { length: 500 }).notNull(),
  caption: varchar('caption', { length: 500 }),
  altText: varchar('alt_text', { length: 500 }),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export type NewsImage = typeof newsImages.$inferSelect;
export type NewNewsImage = typeof newsImages.$inferInsert;

export const newsRelations = relations(news, ({ many }) => ({
  images: many(newsImages),
}));

export const newsImagesRelations = relations(newsImages, ({ one }) => ({
  news: one(news, {
    fields: [newsImages.newsId],
    references: [news.id],
  }),
}));


export const instagramTokenStore = pgTable('instagram_token_store', {
  id: varchar('id', { length: 50 }).primaryKey().default('primary'),

  // AES-256-GCM encrypted access token
  encryptedToken: text('encrypted_token').notNull(),
  encryptionIv: varchar('encryption_iv', { length: 32 }).notNull(),
  encryptionAuthTag: varchar('encryption_auth_tag', { length: 32 }).notNull(),

  // Token lifecycle information
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  lastRefreshedAt: timestamp('last_refreshed_at', { withTimezone: true }),
  lastRefreshAttemptAt: timestamp('last_refresh_attempt_at', { withTimezone: true }),

  // Diagnostic information; never store the access token here
  lastRefreshError: text('last_refresh_error'),

  updatedAt: timestamp('updated_at', { withTimezone: true })
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type InstagramTokenStore = typeof instagramTokenStore.$inferSelect;
export type NewInstagramTokenStore = typeof instagramTokenStore.$inferInsert;
