import mongoose, { Schema } from 'mongoose';

const subjectSchema = new Schema({
  name: { type: String, required: true, trim: true },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
  preparationLevel: { type: Number, min: 1, max: 5, default: 1 },
  targetLevel: { type: Number, min: 1, max: 5, default: 5 },
  priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
  topics: [{ type: String }],
}, { _id: false });

const userProfileSchema = new Schema({
  clerkUserId: { type: String, required: true, unique: true, index: true },
  name: { type: String, trim: true, default: '' },
  email: { type: String, trim: true, default: '' },
  educationLevel: { type: String, default: '' },
  course: { type: String, default: '' },
  institution: { type: String, trim: true, default: '' },
  branch: { type: String, trim: true, default: '' },
  academicYear: { type: Number, min: 1, max: 8 },
  currentSemester: { type: Number, min: 1, max: 12 },
  curriculum: { type: String, trim: true, default: '' },
  timezone: { type: String, default: 'UTC' },
  availableDays: [{ type: String }],
  dailyStudyHours: { type: Number, min: 0, max: 24, default: 2 },
  preferredStudyTime: { type: String, default: 'morning' },
  academicGoals: { type: String, default: '' },
  subjectsSeed: [subjectSchema],
  onboardingCompleted: { type: Boolean, default: false },
}, { timestamps: true });

export const UserProfile = mongoose.model('UserProfile', userProfileSchema);
