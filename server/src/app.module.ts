import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UserModule } from './modules/user/user.module';
import { MongooseModule } from '@nestjs/mongoose';
import { getDatabaseConfig } from './config/database.config';
import { AuthModule } from './modules/auth/auth.module';

@Module({
  imports: [
    // 1. CONFIGURATION SETUP
    // This loads the .env file immediately when the app starts.
    ConfigModule.forRoot({
      isGlobal: true, // Makes ConfigService available everywhere (no need to import it in other modules)
      envFilePath: '.env', // Explicitly looks for a file named '.env' in the root folder
    }),

    // 2. DATABASE SETUP
    // We use 'forRootAsync' instead of standard 'forRoot'.
    // WHY? Because we need to wait for ConfigModule to finish reading the .env file
    // before we can know what the Database URL is.
    MongooseModule.forRootAsync({
      imports: [ConfigModule], // Import ConfigModule so we can use it here
      inject: [ConfigService], // Inject the actual 'ConfigService' instance to use inside useFactory

      // The 'useFactory' determines the settings.
      // It calls your helper function 'getDatabaseConfig' and passes the injected ConfigService to it.
      useFactory: getDatabaseConfig,
    }),

    UserModule,
    AuthModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
