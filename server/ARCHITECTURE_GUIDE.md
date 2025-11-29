# NestJS Server Architecture - Complete Explanation

## 📊 Visual Flow Diagram

```
USER SENDS REQUEST
        ↓
   (POST /user/create)
        ↓
  ┌─────────────────┐
  │  MAIN.TS        │ ← Entry point of the application
  │  - Creates app  │   - Loads AppModule
  │  - Sets up      │   - Enables global validation pipe
  │    validation   │   - Starts server on PORT
  └────────┬────────┘
           ↓
  ┌─────────────────────────────────────┐
  │       APP.MODULE.TS                 │ ← Root module (organizes everything)
  │  - Loads .env file (ConfigModule)   │
  │  - Connects to MongoDB              │
  │  - Registers UserModule             │
  └────────┬────────────────────────────┘
           ↓
  ┌─────────────────────────────────────┐
  │    USER.MODULE.TS                   │ ← Feature module (isolated feature)
  │  - Registers UserController         │
  │  - Registers UserService            │
  │  - Registers User schema with       │
  │    MongoDB                          │
  └────────┬────────────────────────────┘
           ↓
  ┌─────────────────┐
  │  USER.CONTROLLER│ ← Entry point for HTTP requests
  │  @Post("create")│   - @Body() receives and validates data
  │  createUser()   │   - Calls UserService
  └────────┬────────┘
           ↓
  ┌─────────────────────────────────────────┐
  │  VALIDATION HAPPENS HERE (main.ts)      │
  │  - CreateUserDto is validated           │
  │  - Uses @IsEmail, @IsStrongPassword,    │
  │    @IsNotEmpty decorators               │
  │  - If invalid: returns 400 error        │
  │  - If valid: passes to controller       │
  └────────┬────────────────────────────────┘
           ↓
  ┌──────────────────────┐
  │  USER.SERVICE.TS     │ ← Business logic
  │  createUser()        │   - Creates new user
  │  - Gets userModel    │   - Saves to MongoDB
  │  - Saves to DB       │
  └────────┬─────────────┘
           ↓
  ┌──────────────────────┐
  │  USER.SCHEMA.TS      │ ← MongoDB document structure
  │  (Mongoose Schema)   │   - Defines fields and validation
  │  - name              │   - Required fields marked
  │  - email (unique)    │   - Timestamps auto-added
  │  - password          │
  │  - role              │
  │  - createdAt/        │
  │    updatedAt         │
  └────────┬─────────────┘
           ↓
  ┌──────────────────────┐
  │   MONGODB DATABASE   │ ← Actual data storage
  │   (Persisted Data)   │   - User document saved
  └──────────────────────┘
```

---

## 📁 File-by-File Breakdown

### 1️⃣ **DATABASE.CONFIG.TS** (Helper Function)
**Location:** `src/config/database.config.ts`

**Purpose:** 
- Reads MONGO_URI from `.env` file
- Provides MongoDB connection settings

**What it does:**
```typescript
// Gets the MONGO_URI from your .env file
// If not found, uses local MongoDB as fallback
export const getDatabaseConfig = (configService: ConfigService) => ({
  uri: configService.get<string>('MONGO_URI') || 'mongodb://localhost:27017/codeclash.ai',
});
```

**Used by:** `app.module.ts` (to connect to MongoDB)

---

### 2️⃣ **MAIN.TS** (Application Entry Point)
**Location:** `src/main.ts`

**Purpose:**
- Starts the NestJS application
- Sets up global validation
- Defines server port

**What it does:**
```typescript
// 1. Creates the NestJS app from AppModule
const app = await NestFactory.create(AppModule);

// 2. Sets up GLOBAL VALIDATION PIPE
// - All incoming request bodies are validated against DTOs
// - Before reaching controllers
app.useGlobalPipes(new ValidationPipe({
  whitelist: true,              // Remove extra fields not in DTO
  forbidNonWhitelisted: true,   // Throw error if extra fields exist
  stopAtFirstError: true,       // Stop at first validation error
}));

// 3. Starts server on port from .env or 8080
await app.listen(process.env.PORT ?? 8080);
```

**The Flow:**
```
Request arrives → main.ts → ValidationPipe → Pass to Controller
                              ↓
                        (Validates against DTO)
                        If invalid → 400 error
                        If valid → Continue
```

---

### 3️⃣ **APP.MODULE.TS** (Root/Master Module)
**Location:** `src/app.module.ts`

**Purpose:**
- Main configuration file for the entire app
- Sets up all imports, controllers, providers
- Loads environment variables
- Connects to database

**Key Sections:**

```typescript
ConfigModule.forRoot({
  isGlobal: true,      // ConfigService available EVERYWHERE
  envFilePath: '.env', // Read from .env file
})
// ↓ This loads your .env file when app starts

MongooseModule.forRootAsync({
  useFactory: getDatabaseConfig, // Calls helper function
})
// ↓ This connects to MongoDB using the URI from .env

UserModule  // Registers the user feature
// ↓ Includes UserController, UserService, User Schema
```

**What it controls:**
- Which modules are available
- Which controllers handle requests
- Which services provide business logic
- Database connection settings

---

### 4️⃣ **USER.MODULE.TS** (Feature Module)
**Location:** `src/modules/user/user.module.ts`

**Purpose:**
- Organizes all User-related code
- Encapsulates UserController, UserService, UserSchema
- Makes code modular and reusable

**What it does:**
```typescript
@Module({
  imports: [
    // Registers User schema with MongoDB
    MongooseModule.forFeature([{ name: 'User', schema: UserSchema }])
  ],
  controllers: [UserController],     // Which endpoints to handle
  providers: [UserService],          // Which services to provide
})
// This creates a self-contained "User Feature" that can be imported
// into any other module or plugged into the root app
```

---

### 5️⃣ **USER.CONTROLLER.TS** (HTTP Request Handler)
**Location:** `src/modules/user/user.controller.ts`

**Purpose:**
- Receives HTTP requests
- Validates incoming data (via DTO)
- Calls UserService to process

**What it does:**
```typescript
@Controller('user')  // All endpoints start with /user
export class UserController {

  constructor(private readonly userService: UserService) {}
  // ↑ Dependency Injection: NestJS automatically provides UserService

  @Post("create")    // Endpoint: POST /user/create
  createUser(@Body() CreateUserDto: CreateUserDto) {
    // @Body() - Get request body
    // CreateUserDto - The data structure (validated automatically)
    return this.userService.createUser(CreateUserDto);
  }
}
```

**The Flow:**
```
User sends: POST /user/create with JSON body
         ↓
Controller receives request
         ↓
ValidationPipe checks if body matches CreateUserDto
         ↓
If invalid: Return 400 error
If valid: Pass to createUser() method
         ↓
Call userService.createUser()
         ↓
Return response
```

---

### 6️⃣ **CREATE-USER.DTO.TS** (Data Transfer Object / Input Validation)
**Location:** `src/modules/user/dto/create-user.dto.ts`

**Purpose:**
- Defines what data the client MUST send
- Validates incoming data automatically
- Prevents bad data from reaching the database

**What it does:**
```typescript
export class CreateUserDto {
  @IsString()           // Must be a string
  @IsNotEmpty()         // Cannot be empty/null
  name: string;

  @IsEmail()            // Must be valid email format
  @IsNotEmpty()         // Cannot be empty
  email: string;

  @IsString()           // Must be string
  @IsNotEmpty()         // Cannot be empty
  @IsStrongPassword()   // Must have uppercase, lowercase, numbers, special chars
  password: string;

  @IsString()
  @IsNotEmpty()
  role: string;
}
```

**How it's used:**
```
Client sends: { name: "John", email: "john@email.com", password: "weak", role: "user" }
         ↓
ValidationPipe checks against CreateUserDto
         ↓
password is "weak" → FAILS @IsStrongPassword()
         ↓
Return 400 error: "password is not strong enough"
         ↓
Request never reaches controller/service
```

---

### 7️⃣ **USER.SERVICE.TS** (Business Logic)
**Location:** `src/modules/user/user.service.ts`

**Purpose:**
- Contains the actual logic to create/read/update/delete users
- Interacts with database
- Returns data to controller

**What it does:**
```typescript
@Injectable()
export class UserService {
  // Dependency Injection: NestJS provides the Mongoose User model
  constructor(@InjectModel(User.name) private userModel: Model<User>) {}

  async createUser(createUserDto: CreateUserDto): Promise<User> {
    // 1. Create new instance of User model with DTO data
    const newUser = new this.userModel(createUserDto);

    // 2. Save to MongoDB
    return newUser.save();
    // ↑ Returns the saved user with MongoDB _id
  }
}
```

**The Flow:**
```
Service receives: { name: "John", email: "john@email.com", ... }
       ↓
Create new User document: new this.userModel(data)
       ↓
Save to MongoDB: newUser.save()
       ↓
MongoDB creates document with:
  - Your data
  - _id (unique identifier)
  - createdAt (auto-generated)
  - updatedAt (auto-generated)
       ↓
Return saved user to controller
       ↓
Controller returns JSON response to client
```

---

### 8️⃣ **USER.SCHEMA.TS** (MongoDB Document Structure)
**Location:** `src/modules/user/schema/user.schema.ts`

**Purpose:**
- Defines the structure of User documents in MongoDB
- Sets validation rules at database level
- Defines fields and their properties

**What it does:**
```typescript
@Schema({ timestamps: true })  // Auto-add createdAt/updatedAt
export class User {
  
  @Prop({ required: true })
  name: string;  // ← Required field, must be string
  
  @Prop({ required: true, unique: true })
  email: string;  // ← Required and must be unique (no duplicates)
  
  @Prop({ required: true })
  password: string;  // ← Required field
  
  @Prop({ default: 'user' })
  role: string;  // ← Default value is 'user' if not provided
  
  @Prop()
  dob?: Date;  // ← Optional field (? means optional)
  
  @Prop()
  profilePicture?: string;  // ← Optional field
}

// This generates the actual MongoDB schema
export const UserSchema = SchemaFactory.createForClass(User);
```

**MongoDB Document Example:**
```json
{
  "_id": ObjectId("507f1f77bcf86cd799439011"),
  "name": "John Doe",
  "email": "john@email.com",
  "password": "hashedPassword123",
  "role": "user",
  "dob": "1990-05-15",
  "profilePicture": "url/to/pic.jpg",
  "createdAt": "2025-01-15T10:30:00Z",
  "updatedAt": "2025-01-15T10:30:00Z"
}
```

---

### 9️⃣ **USER.INTERFACE.TS** (TypeScript Interface)
**Location:** `src/modules/user/interfaces/user.interface.ts`

**Purpose:**
- TypeScript type definition for User
- Used for type-checking in code
- Helps IDE autocomplete

**What it does:**
```typescript
export interface User {
  _id?: mongoose.Types.ObjectId;  // MongoDB unique identifier
  name: string;
  email: string;
  password: string;
  role: string;
  dob?: Date;  // Optional
}
```

**When it's used:**
```typescript
// In service, when returning from database:
async getUser(id: string): Promise<User> {
  //                              ↑ This Promise returns a User type
  return this.userModel.findById(id);
}

// TypeScript now knows getUser() returns a User, so:
const user = await getUser("123");
console.log(user.name);  // ← IDE shows autocomplete for 'name'
```

---

## 🔄 Complete Request Flow (Step-by-Step)

### Scenario: Client sends POST /user/create with user data

```
STEP 1: Client sends HTTP request
├─ Method: POST
├─ URL: http://localhost:8080/user/create
└─ Body: {
    "name": "John Doe",
    "email": "john@email.com",
    "password": "SecurePassword123!",
    "role": "user"
  }

STEP 2: main.ts receives request
├─ App is running on port 8080
├─ Request matches route /user/create (POST)
└─ Validation pipe activates

STEP 3: ValidationPipe validates
├─ Checks if body matches CreateUserDto structure
├─ @IsEmail() - Validates email format ✓
├─ @IsStrongPassword() - Validates password strength ✓
├─ @IsNotEmpty() - All fields present ✓
├─ @IsString() - All fields are strings ✓
└─ If ANY validation fails → Return 400 error (stops here)

STEP 4: UserController.createUser() receives validated data
├─ Data is now guaranteed to be valid
├─ Calls this.userService.createUser(CreateUserDto)
└─ Waits for response

STEP 5: UserService.createUser() executes
├─ Receives: { name, email, password, role }
├─ Creates new User document: new this.userModel(data)
├─ Calls .save() → Saves to MongoDB
├─ MongoDB validates against UserSchema
│  ├─ Checks if email is unique ✓
│  ├─ Checks if required fields present ✓
│  ├─ Adds default role if needed
│  ├─ Auto-generates _id
│  └─ Auto-adds createdAt/updatedAt timestamps
└─ Returns saved user from database

STEP 6: UserController receives response
├─ Gets user object with _id and timestamps
└─ Returns as JSON response

STEP 7: Client receives response
└─ Status: 201 Created
   Body: {
     "_id": "507f1f77bcf86cd799439011",
     "name": "John Doe",
     "email": "john@email.com",
     "password": "SecurePassword123!",
     "role": "user",
     "createdAt": "2025-01-15T10:30:00Z",
     "updatedAt": "2025-01-15T10:30:00Z"
   }
```

---

## 📚 File Organization Summary

```
src/
├── main.ts                           ← APP ENTRY POINT
│   └─ Creates app, enables validation, starts server
│
├── app.module.ts                     ← ROOT MODULE
│   └─ Loads config, connects DB, registers modules
│
├── config/
│   └── database.config.ts            ← HELPER FUNCTION
│       └─ Returns database connection settings
│
└── modules/
    └── user/
        ├── user.module.ts            ← FEATURE MODULE
        │   └─ Organizes user-related code
        │
        ├── user.controller.ts        ← HTTP HANDLERS
        │   └─ Receives requests, validates, calls service
        │
        ├── user.service.ts           ← BUSINESS LOGIC
        │   └─ Database operations, data processing
        │
        ├── dto/
        │   └── create-user.dto.ts     ← INPUT VALIDATION
        │       └─ Validates incoming data
        │
        ├── schema/
        │   └── user.schema.ts         ← DATABASE SCHEMA
        │       └─ Defines MongoDB document structure
        │
        └── interfaces/
            └── user.interface.ts      ← TYPESCRIPT TYPE
                └─ Provides type checking
```

---

## 🎯 Summary Table

| File | Purpose | Used For |
|------|---------|----------|
| **main.ts** | App startup | Server initialization, validation setup |
| **app.module.ts** | Root config | Module registration, DB connection |
| **database.config.ts** | Helper | Reading .env variables |
| **user.module.ts** | Feature organization | Bundling user feature |
| **user.controller.ts** | Request handler | Receiving HTTP requests |
| **user.service.ts** | Business logic | Database operations |
| **create-user.dto.ts** | Input validation | Validating request data |
| **user.schema.ts** | DB structure | Defining MongoDB document |
| **user.interface.ts** | Type safety | TypeScript type checking |

---

## 🔐 Security Notes

⚠️ **Current Issues:**
- Password stored in **plain text** (should be hashed with bcrypt)
- No error handling for duplicate emails
- No authentication/authorization

✅ **Should Add:**
```typescript
// In user.service.ts
import * as bcrypt from 'bcrypt';

async createUser(createUserDto: CreateUserDto): Promise<User> {
  // Hash password before saving
  const hashedPassword = await bcrypt.hash(createUserDto.password, 10);
  
  const newUser = new this.userModel({
    ...createUserDto,
    password: hashedPassword  // Store hashed, not plain text
  });
  
  try {
    return newUser.save();
  } catch (error) {
    if (error.code === 11000) {  // MongoDB duplicate key error
      throw new Error('Email already exists');
    }
    throw error;
  }
}
```

---

Hope this clarifies everything! Let me know if you need explanation on any specific part.
