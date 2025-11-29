import { Body, Controller, Post } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UserService } from './user.service';

@Controller('user')
export class UserController {
  // this will inject an instance of UserService into the controller
  constructor(private readonly userService: UserService) {}

  @Post('create')
  async createUser(@Body() CreateUserDto: CreateUserDto) {
    try {
      return await this.userService.createUser(CreateUserDto);
    } catch (err) {
      throw err;
    }
  }
}
