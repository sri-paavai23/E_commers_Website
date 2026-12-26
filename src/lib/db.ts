import mongoose, { type Mongoose } from "mongoose";
import { getServerEnv } from "@/lib/env";

interface MongooseCache {
  conn: Mongoose | null;
  promise: Promise<Mongoose> | null;
}

declare global {
  var __mongooseCache: MongooseCache | undefined;
}

const globalForMongoose = globalThis;

function getCache(): MongooseCache {
  if (!globalForMongoose.__mongooseCache) {
    globalForMongoose.__mongooseCache = { conn: null, promise: null };
  }
  return globalForMongoose.__mongooseCache;
}

/**
 * Returns a cached Mongoose connection singleton for Next.js server handlers and scripts.
 */
export async function connectToDatabase(): Promise<Mongoose> {
  if (typeof window !== "undefined") {
    throw new Error("Database connection cannot be initialized in the browser.");
  }

  const cache = getCache();

  if (cache.conn && mongoose.connection.readyState === 1) {
    return cache.conn;
  }

  if (!cache.promise) {
    const { MONGODB_URI } = getServerEnv();
    cache.promise = mongoose
      .connect(MONGODB_URI, {
        bufferCommands: false,
        minPoolSize: 1,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
        connectTimeoutMS: 10000,
        maxIdleTimeMS: 60000,
      })
      .catch((error: unknown) => {
        cache.promise = null;
        throw error;
      });
  }

  cache.conn = await cache.promise;
  return cache.conn;
}

/**
 * Performs a lightweight database ping for health checks.
 */
export async function getDatabaseHealth(): Promise<{
  connected: boolean;
  latencyMs: number;
}> {
  const start = Date.now();
  const conn = await connectToDatabase();
  const db = conn.connection.db;
  if (!db) {
    return { connected: false, latencyMs: Date.now() - start };
  }
  await db.admin().ping();
  return { connected: true, latencyMs: Date.now() - start };
}
