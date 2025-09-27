import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import session from "express-session";
import type { Express, Request, Response, NextFunction, RequestHandler } from "express";
import connectPg from "connect-pg-simple";
import { storage } from "./storage";
import type { User } from "@shared/schema";

if (!process.env.SESSION_SECRET) {
  throw new Error("Environment variable SESSION_SECRET not provided");
}

// JWT secret for token signing
const JWT_SECRET = process.env.SESSION_SECRET;
const JWT_EXPIRES_IN = "7d";

export function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  const pgStore = connectPg(session);
  const sessionStore = new pgStore({
    conString: process.env.DATABASE_URL,
    createTableIfMissing: false,
    ttl: sessionTtl,
    tableName: "sessions",
  });
  return session({
    secret: process.env.SESSION_SECRET!,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: sessionTtl,
    },
  });
}

// Password hashing utilities
export const hashPassword = async (password: string): Promise<string> => {
  const saltRounds = 12;
  return bcrypt.hash(password, saltRounds);
};

export const comparePassword = async (
  password: string,
  hashedPassword: string
): Promise<boolean> => {
  return bcrypt.compare(password, hashedPassword);
};

// JWT utilities
export const generateJWT = (userId: string): string => {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
};

export const verifyJWT = (token: string): { userId: string } | null => {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
    return decoded;
  } catch (error) {
    return null;
  }
};

// Generate secure random tokens
export const generateSecureToken = (): string => {
  return crypto.randomBytes(32).toString("hex");
};

// Email verification utilities
export const generateVerificationToken = (): string => {
  return generateSecureToken();
};

// Password reset utilities
export const generatePasswordResetToken = (): {
  token: string;
  expires: Date;
} => {
  const token = generateSecureToken();
  const expires = new Date(Date.now() + 3600000); // 1 hour from now
  return { token, expires };
};

// Extend Express Request type to include user
declare global {
  namespace Express {
    interface User {
      id: string;
      email: string;
      firstName?: string;
      lastName?: string;
      userType: string;
    }
    interface Request {
      user?: User;
    }
  }
}

export async function setupAuth(app: Express) {
  app.set("trust proxy", 1);
  app.use(getSession());

  // Register route
  app.post("/api/auth/register", async (req: Request, res: Response) => {
    try {
      const { email, password, firstName, lastName, userType, companyName } = req.body;

      // Check if user already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ 
          message: "该邮箱已被注册",
          field: "email"
        });
      }

      // Hash password
      const hashedPassword = await hashPassword(password);
      
      // Generate verification token
      const verificationToken = generateVerificationToken();

      // Create user
      const newUser = await storage.createUser({
        email,
        password: hashedPassword,
        firstName: firstName || null,
        lastName: lastName || null,
        userType: userType || "individual",
        companyName: userType === "enterprise" ? companyName : null,
        isVerified: false, // Set to true if you don't want email verification
        verificationToken,
      });

      // Set session
      req.session.userId = newUser.id;

      // Return user data (without password)
      const { password: _, verificationToken: __, ...userResponse } = newUser;
      res.status(201).json({
        message: "注册成功",
        user: userResponse
      });
    } catch (error: any) {
      console.error("Registration error:", error);
      res.status(500).json({ message: "注册失败，请稍后重试" });
    }
  });

  // Login route
  app.post("/api/auth/login", async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body;

      // Find user by email
      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ 
          message: "邮箱或密码错误",
          field: "email"
        });
      }

      // Verify password
      const isValidPassword = await comparePassword(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ 
          message: "邮箱或密码错误",
          field: "password"
        });
      }

      // Check if user is verified (optional)
      // if (!user.isVerified) {
      //   return res.status(401).json({ 
      //     message: "请先验证您的邮箱地址",
      //     field: "email"
      //   });
      // }

      // Set session
      req.session.userId = user.id;

      // Return user data (without password and sensitive fields)
      const { password: _, verificationToken: __, passwordResetToken: ___, ...userResponse } = user;
      res.json({
        message: "登录成功",
        user: userResponse
      });
    } catch (error: any) {
      console.error("Login error:", error);
      res.status(500).json({ message: "登录失败，请稍后重试" });
    }
  });

  // Logout route (support both GET and POST for compatibility)
  const handleLogout = (req: Request, res: Response) => {
    req.session.destroy((err) => {
      if (err) {
        console.error("Logout error:", err);
        return res.status(500).json({ message: "登出失败" });
      }
      res.clearCookie("connect.sid", {
        path: "/",
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
      });
      
      // For GET requests (redirect), for POST requests (JSON response)
      if (req.method === "GET") {
        res.redirect("/login");
      } else {
        res.json({ message: "登出成功" });
      }
    });
  };

  app.get("/api/logout", handleLogout);
  app.post("/api/auth/logout", handleLogout);

  // Get current user route
  app.get("/api/auth/user", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user!.id;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "用户不存在" });
      }

      // Return user data (without password and sensitive fields)
      const { password: _, verificationToken: __, passwordResetToken: ___, ...userResponse } = user;
      res.json(userResponse);
    } catch (error: any) {
      console.error("Get user error:", error);
      res.status(500).json({ message: "获取用户信息失败" });
    }
  });

  // Change password route
  app.post("/api/auth/change-password", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const { currentPassword, newPassword } = req.body;
      const userId = req.user!.id;

      // Get user with password
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "用户不存在" });
      }

      // Verify current password
      const isValidPassword = await comparePassword(currentPassword, user.password);
      if (!isValidPassword) {
        return res.status(400).json({ 
          message: "当前密码错误",
          field: "currentPassword"
        });
      }

      // Hash new password
      const hashedPassword = await hashPassword(newPassword);

      // Update password
      await storage.updateUserPassword(userId, hashedPassword);

      res.json({ message: "密码修改成功" });
    } catch (error: any) {
      console.error("Change password error:", error);
      res.status(500).json({ message: "密码修改失败" });
    }
  });
}

// Authentication middleware
export const isAuthenticated: RequestHandler = async (req, res, next) => {
  try {
    const userId = req.session.userId;
    
    if (!userId) {
      return res.status(401).json({ message: "请先登录" });
    }

    // Get user from database
    const user = await storage.getUser(userId);
    if (!user) {
      // Clear invalid session
      req.session.destroy(() => {});
      return res.status(401).json({ message: "用户不存在，请重新登录" });
    }

    // Set user in request object
    req.user = {
      id: user.id,
      email: user.email,
      firstName: user.firstName || undefined,
      lastName: user.lastName || undefined,
      userType: user.userType,
    };

    next();
  } catch (error: any) {
    console.error("Authentication middleware error:", error);
    res.status(500).json({ message: "认证失败" });
  }
};

// Extend session data type
declare module "express-session" {
  interface SessionData {
    userId?: string;
  }
}