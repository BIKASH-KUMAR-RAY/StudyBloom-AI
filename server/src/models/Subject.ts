import mongoose, { Schema } from 'mongoose';

const subjectSchema = new Schema({
  userId: { type: String, required: true, index: true },
  name: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], required: true },
  preparationLevel: { type: Number, min: 1, max: 5, required: true },
  targetLevel: { type: Number, min: 1, max: 5, default: 5 },
  priority: { type: String, enum: ['low', 'medium', 'high'], required: true },
  targetWeeklyHours: { type: Number, min: 0, default: 5 },
  topics: [{ type: String }],
}, { timestamps: true });

subjectSchema.index({ userId: 1, name: 1 }, { unique: true });
export const Subject = mongoose.model('Subject', subjectSchema);
