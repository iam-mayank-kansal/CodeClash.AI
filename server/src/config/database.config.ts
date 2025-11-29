import { ConfigService } from '@nestjs/config';

// This function receives the 'ConfigService' which has already loaded your .env file
export const getDatabaseConfig = (configService: ConfigService) => {
  // LOGIC:
  // 1. Try to find a variable named 'MONGO_URI' in your .env file.
  // 2. If it exists, use it.
  // 3. If it is undefined (e.g., you forgot the .env file), use the fallback string.

  const uri =
    configService.get<string>('MONGO_URI') ||
    'mongodb://localhost:27017/codeclash.ai';

  return {
    uri: uri, // This is the object Mongoose needs to connect
  };
};
