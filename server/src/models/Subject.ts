import mongoose, { Schema } from 'mongoose';

const subjectSchema = new Schema({
  userId: { type: String, required: true, index: true },
  name: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  semesterNumber: { type: Number, min: 1, max: 12, default: 1 },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], required: true },
  preparationLevel: { type: Number, min: 1, max: 5, required: true },
  targetLevel: { type: Number, min: 1, max: 5, default: 5 },
  priority: { type: String, enum: ['low', 'medium', 'high'], required: true },
  targetWeeklyHours: { type: Number, min: 0, default: 5 },
  topics: [{ type: String }],
  units: [{
    title: { type: String, required: true, trim: true },
    order: { type: Number, min: 0, required: true },
    topics: [{
      title: { type: String, required: true, trim: true },
      difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
      estimatedMinutes: { type: Number, min: 1, max: 1440, default: 30 },
      completed: { type: Boolean, default: false },
    }],
  }],
  archived: { type: Boolean, default: false },
}, { timestamps: true });

subjectSchema.index({ userId: 1, name: 1 }, { unique: true });
export const Subject = mongoose.model('Subject', subjectSchema);
