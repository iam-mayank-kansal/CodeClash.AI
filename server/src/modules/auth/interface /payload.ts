import mongoose from 'mongoose';

export interface AuthPayload {
  _id: mongoose.Types.ObjectId;
  name: string;
  email: string;
}
