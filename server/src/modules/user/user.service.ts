import {
  Injectable,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { hashPassword } from 'src/lib/utils/password-hashing';
import { ResponsePayload } from 'src/lib/interface/response';
import { User } from './schema/user.schema';
import { SignUpPayload } from './interfaces/payload';

@Injectable()
export class UserService {
  constructor(@InjectModel(User.name) private userModel: Model<User>) {}

  async createUser(
    createUserDto: CreateUserDto,
  ): Promise<ResponsePayload<SignUpPayload>> {
    try {
      const hashedPassword = await hashPassword(createUserDto.password);
      createUserDto.password = hashedPassword;
      const newUser = new this.userModel(createUserDto);
      await newUser.save();

      return {
        message: 'User created successfully',
        data: {
          _id: newUser._id,
          name: newUser.name,
          email: newUser.email,
        },
      };
    } catch (err) {
      // Handle duplicate email error (MongoDB error code 11000)
      if (err.code === 11000) {
        throw new ConflictException({
          message: 'Email already exists',
          error: 'DUPLICATE_EMAIL',
        });
      }
      // Handle validation errors
      if (err.errors) {
        throw new BadRequestException({
          message: 'Validation failed',
          error: err.errors,
        });
      }
      // Generic error
      throw new BadRequestException({
        message: err.message || 'Failed to create user',
        error: err.toString(),
      });
    }
  }
}
