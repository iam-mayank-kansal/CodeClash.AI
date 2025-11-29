import { Injectable } from '@nestjs/common';
import { AuthPayload } from './interface /payload';
import { loginDto } from './dto/login.dto';
import { InjectModel } from '@nestjs/mongoose';
import { User } from '../user/schema/user.schema';
import { Model } from 'mongoose';
import { comparePasswords } from 'src/lib/utils/password-hashing';
import { ResponsePayload } from 'src/lib/interface/response';

@Injectable()
export class AuthService {
  constructor(@InjectModel(User.name) private userModel: Model<User>) {}

  async login(loginDto: loginDto): Promise<ResponsePayload<AuthPayload>> {
    const user = await this.userModel.findOne({ email: loginDto.email });

    // if user doesn't exist
    if (!user) {
      return {
        message: 'User not found',
        data: null,
        error: 'INVALID_CREDENTIALS',
      };
    }

    // verify password
    const isPasswordValid = await comparePasswords(
      loginDto.password,
      user.password,
    );

    if (!isPasswordValid) {
      return {
        message: 'Invalid password',
        data: null,
        error: 'INVALID_CREDENTIALS',
      };
    } else {
      return {
        message: 'Login successful',
        data: {
          _id: user._id,
          name: user.name,
          email: user.email,
        },
      };
    }
  }
}
