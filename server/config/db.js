import mongoose from 'mongoose';
import { getEnv } from './env.js';

const CACHE_KEY = '__novaAgentMongoCache';

function getCache() {
  if (!globalThis[CACHE_KEY]) {
    globalThis[CACHE_KEY] = { conn: null, promise: null, lastError: null };
  }
  return globalThis[CACHE_KEY];
}

export async function connectDB() {
  const { mongodbUri } = getEnv();
  if (!mongodbUri) {
    return null;
  }

  const cache = getCache();

  if (cache.conn && mongoose.connection.readyState === 1) {
    return cache.conn;
  }

  if (!cache.promise) {
    mongoose.set('strictQuery', true);
    cache.promise = mongoose
      .connect(mongodbUri, {
        dbName: 'novaagentai',
        bufferCommands: false,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 6000,
        socketTimeoutMS: 20000,
      })
      .then((mongooseInstance) => {
        cache.lastError = null;
        return mongooseInstance;
      })
      .catch((err) => {
        cache.promise = null;
        cache.lastError = err.message;
        throw err;
      });
  }

  cache.conn = await cache.promise;
  return cache.conn;
}

export function getDbStatus() {
  const { mongodbUri } = getEnv();
  const cache = getCache();
  if (!mongodbUri) {
    return { configured: false, connected: false, mode: 'unconfigured' };
  }
  return {
    configured: true,
    connected: mongoose.connection.readyState === 1,
    database: mongoose.connection.name || 'novaagentai',
    mode: 'mongodb-atlas',
    lastError: cache.lastError || null,
  };
}
