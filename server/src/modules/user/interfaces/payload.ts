import mongoose from 'mongoose';

export interface SignUpPayload {
  _id: mongoose.Types.ObjectId;
  name: string;
  email: string;
}
