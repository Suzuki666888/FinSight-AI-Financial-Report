import {
  users,
  financialReports,
  reconciliationRecords,
  userPreferences,
  subscriptionUsage,
  emailReports,
  type User,
  type UpsertUser,
  type FinancialReport,
  type InsertFinancialReport,
  type ReconciliationRecord,
  type InsertReconciliationRecord,
  type UserPreferences,
  type InsertUserPreferences,
  type SubscriptionUsage,
  type EmailReport,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, gte, lte, count } from "drizzle-orm";

export interface IStorage {
  // User operations (for custom auth)
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: Omit<UpsertUser, 'id'> & { password: string }): Promise<User>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserPassword(userId: string, hashedPassword: string): Promise<void>;
  updateUserStripeInfo(userId: string, stripeCustomerId: string, stripeSubscriptionId: string): Promise<User>;
  updateUserSubscription(userId: string, plan: string, status: string): Promise<User>;
  
  // Financial Reports
  createFinancialReport(report: InsertFinancialReport): Promise<FinancialReport>;
  getFinancialReport(id: string): Promise<FinancialReport | undefined>;
  getFinancialReportsByUser(userId: string, limit?: number): Promise<FinancialReport[]>;
  updateFinancialReportStatus(id: string, status: string, aiSummary?: string, keyMetrics?: any, riskScore?: number): Promise<void>;
  
  // Reconciliation
  createReconciliationRecord(record: InsertReconciliationRecord): Promise<ReconciliationRecord>;
  getReconciliationRecordsByUser(userId: string, limit?: number): Promise<ReconciliationRecord[]>;
  updateReconciliationMatchStatus(id: string, status: string, matchedTransactionId?: string, confidence?: number): Promise<void>;
  getReconciliationStats(userId: string): Promise<{ matched: number; pending: number; unmatched: number; accuracy: number }>;
  
  // User Preferences
  getUserPreferences(userId: string): Promise<UserPreferences | undefined>;
  upsertUserPreferences(preferences: InsertUserPreferences): Promise<UserPreferences>;
  
  // Subscription Usage
  trackUsage(userId: string, usageType: string, count?: number): Promise<void>;
  getUsageStats(userId: string, startDate: Date, endDate: Date): Promise<SubscriptionUsage[]>;
  
  // Email Reports
  queueEmailReport(report: Omit<EmailReport, 'id' | 'createdAt'>): Promise<EmailReport>;
  getPendingEmailReports(): Promise<EmailReport[]>;
  updateEmailReportStatus(id: string, status: string, sentAt?: Date): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUser(userData: Omit<UpsertUser, 'id'> & { password: string }): Promise<User> {
    const [user] = await db
      .insert(users)
      .values({
        ...userData,
        id: undefined, // Let the database generate the ID
      })
      .returning();
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async updateUserPassword(userId: string, hashedPassword: string): Promise<void> {
    await db
      .update(users)
      .set({
        password: hashedPassword,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));
  }

  async updateUserStripeInfo(userId: string, stripeCustomerId: string, stripeSubscriptionId: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({
        stripeCustomerId,
        stripeSubscriptionId,
        subscriptionStatus: 'active',
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async updateUserSubscription(userId: string, plan: string, status: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({
        subscriptionPlan: plan,
        subscriptionStatus: status,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  // Financial Reports
  async createFinancialReport(report: InsertFinancialReport): Promise<FinancialReport> {
    const [newReport] = await db.insert(financialReports).values(report).returning();
    return newReport;
  }

  async getFinancialReport(id: string): Promise<FinancialReport | undefined> {
    const [report] = await db.select().from(financialReports).where(eq(financialReports.id, id));
    return report;
  }

  async getFinancialReportsByUser(userId: string, limit = 50): Promise<FinancialReport[]> {
    return await db
      .select()
      .from(financialReports)
      .where(eq(financialReports.userId, userId))
      .orderBy(desc(financialReports.createdAt))
      .limit(limit);
  }

  async updateFinancialReportStatus(
    id: string,
    status: string,
    aiSummary?: string,
    keyMetrics?: any,
    riskScore?: number
  ): Promise<void> {
    await db
      .update(financialReports)
      .set({
        processingStatus: status,
        aiSummary,
        keyMetrics,
        riskScore: riskScore?.toString(),
        updatedAt: new Date(),
      })
      .where(eq(financialReports.id, id));
  }

  // Enhanced FinSight AI methods
  async updateFinancialReportWithAnalysis(
    id: string,
    data: {
      processingStatus: string;
      aiSummary?: string;
      keyMetrics?: any;
      riskScore?: number;
      structuredData?: any;
      financialIndicators?: any;
      comprehensiveReport?: any;
      extractionMethod?: string;
      dataConfidence?: number;
      fiscalYear?: string;
      currency?: string;
    }
  ): Promise<void> {
    await db
      .update(financialReports)
      .set({
        processingStatus: data.processingStatus,
        aiSummary: data.aiSummary,
        keyMetrics: data.keyMetrics,
        riskScore: data.riskScore?.toString(),
        structuredData: data.structuredData,
        financialIndicators: data.financialIndicators,
        comprehensiveReport: data.comprehensiveReport,
        extractionMethod: data.extractionMethod,
        dataConfidence: data.dataConfidence?.toString(),
        fiscalYear: data.fiscalYear,
        currency: data.currency,
        updatedAt: new Date(),
      })
      .where(eq(financialReports.id, id));
  }

  // Reconciliation
  async createReconciliationRecord(record: InsertReconciliationRecord): Promise<ReconciliationRecord> {
    const [newRecord] = await db.insert(reconciliationRecords).values(record).returning();
    return newRecord;
  }

  async getReconciliationRecordsByUser(userId: string, limit = 100): Promise<ReconciliationRecord[]> {
    return await db
      .select()
      .from(reconciliationRecords)
      .where(eq(reconciliationRecords.userId, userId))
      .orderBy(desc(reconciliationRecords.createdAt))
      .limit(limit);
  }

  async updateReconciliationMatchStatus(
    id: string,
    status: string,
    matchedTransactionId?: string,
    confidence?: number
  ): Promise<void> {
    await db
      .update(reconciliationRecords)
      .set({
        matchStatus: status,
        matchedTransactionId,
        matchConfidence: confidence?.toString(),
        updatedAt: new Date(),
      })
      .where(eq(reconciliationRecords.id, id));
  }

  async getReconciliationStats(userId: string): Promise<{ matched: number; pending: number; unmatched: number; accuracy: number }> {
    const [matchedCount] = await db
      .select({ count: count() })
      .from(reconciliationRecords)
      .where(and(eq(reconciliationRecords.userId, userId), eq(reconciliationRecords.matchStatus, 'matched')));
    
    const [pendingCount] = await db
      .select({ count: count() })
      .from(reconciliationRecords)
      .where(and(eq(reconciliationRecords.userId, userId), eq(reconciliationRecords.matchStatus, 'pending')));
    
    const [unmatchedCount] = await db
      .select({ count: count() })
      .from(reconciliationRecords)
      .where(and(eq(reconciliationRecords.userId, userId), eq(reconciliationRecords.matchStatus, 'unmatched')));
    
    const total = matchedCount.count + pendingCount.count + unmatchedCount.count;
    const accuracy = total > 0 ? (matchedCount.count / total) * 100 : 0;

    return {
      matched: matchedCount.count,
      pending: pendingCount.count,
      unmatched: unmatchedCount.count,
      accuracy: Math.round(accuracy * 10) / 10,
    };
  }

  // User Preferences
  async getUserPreferences(userId: string): Promise<UserPreferences | undefined> {
    const [preferences] = await db.select().from(userPreferences).where(eq(userPreferences.userId, userId));
    return preferences;
  }

  async upsertUserPreferences(preferences: InsertUserPreferences): Promise<UserPreferences> {
    const [result] = await db
      .insert(userPreferences)
      .values(preferences)
      .onConflictDoUpdate({
        target: userPreferences.userId,
        set: {
          ...preferences,
          updatedAt: new Date(),
        },
      })
      .returning();
    return result;
  }

  // Subscription Usage
  async trackUsage(userId: string, usageType: string, count = 1): Promise<void> {
    await db.insert(subscriptionUsage).values({
      userId,
      usageType,
      usageCount: count,
    });
  }

  async getUsageStats(userId: string, startDate: Date, endDate: Date): Promise<SubscriptionUsage[]> {
    return await db
      .select()
      .from(subscriptionUsage)
      .where(
        and(
          eq(subscriptionUsage.userId, userId),
          gte(subscriptionUsage.usageDate, startDate),
          lte(subscriptionUsage.usageDate, endDate)
        )
      )
      .orderBy(desc(subscriptionUsage.usageDate));
  }

  // Email Reports
  async queueEmailReport(report: Omit<EmailReport, 'id' | 'createdAt'>): Promise<EmailReport> {
    const [newReport] = await db.insert(emailReports).values(report).returning();
    return newReport;
  }

  async getPendingEmailReports(): Promise<EmailReport[]> {
    return await db
      .select()
      .from(emailReports)
      .where(eq(emailReports.status, 'pending'))
      .orderBy(emailReports.scheduledAt);
  }

  async updateEmailReportStatus(id: string, status: string, sentAt?: Date): Promise<void> {
    await db
      .update(emailReports)
      .set({
        status,
        sentAt,
      })
      .where(eq(emailReports.id, id));
  }
}

export const storage = new DatabaseStorage();
