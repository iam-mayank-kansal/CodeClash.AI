// MongoDB Error Codes Reference
// These are NOT HTTP status codes - they're MongoDB-specific error codes

/*
MongoDB Error Codes (some common ones):

11000  - DUPLICATE_KEY_ERROR
         When you try to insert a document with a duplicate unique field
         Example: Email already exists
         
11001  - DUPLICATE_KEY_UPDATE
         When you try to update a document to create a duplicate unique field
         
121    - DOCUMENT_VALIDATION_FAILED
         When document fails schema validation
         
13297  - CANNOT_CREATE_INDEX
         When MongoDB can't create an index
         
112    - WRITE_CONCERN_ERROR
         When write concern level is not met

And many more... MongoDB has 100+ error codes!

Reference: https://github.com/mongodb/mongo/blob/master/docs/errors.md
*/

// HOW TO CHECK ERROR CODES:

// 1. During development, log the full error to see what code you get:
import { ConflictException, BadRequestException } from '@nestjs/common';

async function createUser(createUserDto) {
    try {
        const newUser = new this.userModel(createUserDto);
        await newUser.save();
    }
    catch (err) {
        // ALWAYS LOG THE FULL ERROR FIRST!
        console.log('Full error object:', err);
        console.log('Error code:', err.code);      // MongoDB error code
        console.log('Error name:', err.name);      // MongoServerError, ValidationError, etc.
        console.log('Error message:', err.message); // Human readable message
        
        // THEN check the code
        if (err.code === 11000) {
            console.log('This is a duplicate key error!');
            throw new ConflictException('Duplicate email');
        }
    }
}

// 2. You can also use Mongoose's built-in error types:
import mongoose from 'mongoose';

async function createUserSafe(createUserDto) {
    try {
        const newUser = new this.userModel(createUserDto);
        await newUser.save();
    }
    catch (err) {
        // Mongoose provides error constructors you can use:
        if (err instanceof mongoose.mongo.MongoServerError && err.code === 11000) {
            throw new ConflictException('Email already exists');
        }
        
        if (err instanceof mongoose.Error.ValidationError) {
            throw new BadRequestException('Validation failed');
        }
        
        throw new BadRequestException('Unknown error');
    }
}

// 3. Better approach - extract the error field name from 11000 error:
async function createUserAdvanced(createUserDto) {
    try {
        const newUser = new this.userModel(createUserDto);
        await newUser.save();
    }
    catch (err) {
        if (err.code === 11000) {
            // Extract which field has the duplicate
            // err.keyPattern = { email: 1 } means email field
            const field = Object.keys(err.keyPattern)[0];
            throw new ConflictException(`${field} already exists`);
        }
    }
}

// SUMMARY:
// - HTTP Status Codes: 0-599 (what the client receives)
// - MongoDB Error Codes: Internal database codes (100+)
// - They are COMPLETELY DIFFERENT systems
// - 11000 is MongoDB's code for "duplicate key" - it's ALWAYS 11000 for duplicates
// - You check it with err.code === 11000 or err instanceof mongoose.mongo.MongoServerError
