import mongoose from 'mongoose';

export interface IUser {
  _id?: mongoose.Types.ObjectId;
  name: string;
  email: string;
  password: string;
  role: string;
  dob?: Date;
}
