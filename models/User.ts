import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const UserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    avatar: { type: String, default: null }
  },
  { timestamps: true }
);

export type UserType = InferSchemaType<typeof UserSchema>;

export const User = (mongoose.models.User as mongoose.Model<UserType>) || mongoose.model<UserType>('User', UserSchema);
