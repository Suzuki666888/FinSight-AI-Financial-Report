import { sql } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  decimal,
  boolean,
  pgEnum,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table for custom email/password authentication
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique().notNull(),
  password: varchar("password").notNull(), // hashed password
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  userType: varchar("user_type").notNull().default("individual"), // individual or enterprise
  companyName: varchar("company_name"),
  stripeCustomerId: varchar("stripe_customer_id"),
  stripeSubscriptionId: varchar("stripe_subscription_id"),
  subscriptionPlan: varchar("subscription_plan").default("basic"), // basic, professional, enterprise
  subscriptionStatus: varchar("subscription_status").default("inactive"), // active, inactive, cancelled
  apiKey: varchar("api_key"),
  passwordResetToken: varchar("password_reset_token"), // for password reset functionality
  passwordResetExpires: timestamp("password_reset_expires"), // expiration for reset token
  isVerified: boolean("is_verified").default(false), // email verification status
  verificationToken: varchar("verification_token"), // for email verification
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Financial reports
export const financialReports = pgTable("financial_reports", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  fileName: varchar("file_name").notNull(),
  fileType: varchar("file_type").notNull(), // pdf, excel, csv
  filePath: varchar("file_path").notNull(),
  fileSize: integer("file_size"),
  reportType: varchar("report_type"), // annual, quarterly, monthly
  companyName: varchar("company_name"),
  reportPeriod: varchar("report_period"),
  processingStatus: varchar("processing_status").default("pending"), // pending, processing, completed, failed
  aiSummary: text("ai_summary"),
  keyMetrics: jsonb("key_metrics"), // revenue, profit, cash_flow, etc.
  riskScore: decimal("risk_score", { precision: 5, scale: 2 }),
  riskFactors: jsonb("risk_factors"),
  // Enhanced FinSight AI fields
  structuredData: jsonb("structured_data"), // Parsed financial statements
  financialIndicators: jsonb("financial_indicators"), // Calculated metrics
  comprehensiveReport: jsonb("comprehensive_report"), // Full analysis report
  extractionMethod: varchar("extraction_method"), // table-extraction, pdf-parse, hybrid
  dataConfidence: decimal("data_confidence", { precision: 3, scale: 2 }), // 0-1 extraction confidence
  fiscalYear: varchar("fiscal_year"),
  currency: varchar("currency").default("CNY"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Reconciliation records
export const reconciliationRecords = pgTable("reconciliation_records", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  batchId: varchar("batch_id"), // Group related reconciliation items
  transactionDate: timestamp("transaction_date"),
  transactionType: varchar("transaction_type"), // income, expense, transfer
  amount: decimal("amount", { precision: 15, scale: 2 }),
  description: text("description"),
  counterparty: varchar("counterparty"),
  sourceType: varchar("source_type"), // bank, alipay, wechat, manual
  sourceReference: varchar("source_reference"),
  matchStatus: varchar("match_status").default("pending"), // matched, pending, unmatched, exception
  matchedTransactionId: varchar("matched_transaction_id"),
  matchConfidence: decimal("match_confidence", { precision: 5, scale: 2 }),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Subscription usage tracking
export const subscriptionUsage = pgTable("subscription_usage", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  usageType: varchar("usage_type").notNull(), // api_call, report_analysis, file_upload
  usageCount: integer("usage_count").default(1),
  usageDate: timestamp("usage_date").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Email reports queue
export const emailReports = pgTable("email_reports", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  reportType: varchar("report_type").notNull(), // weekly, monthly, alert
  recipientEmail: varchar("recipient_email").notNull(),
  subject: varchar("subject").notNull(),
  content: text("content"),
  attachments: jsonb("attachments"),
  status: varchar("status").default("pending"), // pending, sent, failed
  scheduledAt: timestamp("scheduled_at"),
  sentAt: timestamp("sent_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// User preferences
export const userPreferences = pgTable("user_preferences", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  emailNotifications: boolean("email_notifications").default(true),
  riskAlerts: boolean("risk_alerts").default(true),
  reconciliationNotifications: boolean("reconciliation_notifications").default(false),
  reportFrequency: varchar("report_frequency").default("weekly"), // daily, weekly, monthly
  watchedCompanies: jsonb("watched_companies"), // Array of company symbols/names
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

// Create user registration schema with validation
export const userRegistrationSchema = z.object({
  email: z.string().email("请输入有效的邮箱地址"),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  userType: z.enum(["individual", "enterprise"]).default("individual"),
  companyName: z.string().optional(),
  password: z.string()
    .min(8, "密码至少需要8个字符")
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, "密码必须包含大小写字母和数字"),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "两次输入的密码不一致",
  path: ["confirmPassword"],
});

// Create user login schema
export const userLoginSchema = z.object({
  email: z.string().email("请输入有效的邮箱地址"),
  password: z.string().min(1, "请输入密码"),
});

export type UserRegistrationInput = z.infer<typeof userRegistrationSchema>;
export type UserLoginInput = z.infer<typeof userLoginSchema>;

export const insertFinancialReportSchema = createInsertSchema(financialReports).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertReconciliationRecordSchema = createInsertSchema(reconciliationRecords).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertUserPreferencesSchema = createInsertSchema(userPreferences).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertFinancialReport = z.infer<typeof insertFinancialReportSchema>;
export type FinancialReport = typeof financialReports.$inferSelect;
export type InsertReconciliationRecord = z.infer<typeof insertReconciliationRecordSchema>;
export type ReconciliationRecord = typeof reconciliationRecords.$inferSelect;
export type InsertUserPreferences = z.infer<typeof insertUserPreferencesSchema>;
export type UserPreferences = typeof userPreferences.$inferSelect;
export type SubscriptionUsage = typeof subscriptionUsage.$inferSelect;
export type EmailReport = typeof emailReports.$inferSelect;
