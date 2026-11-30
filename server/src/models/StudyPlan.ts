import mongoose, { Schema } from 'mongoose';

const sessionSchema = new Schema({
  subjectId: { type: Schema.Types.ObjectId, ref: 'Subject', required: true },
  subjectNameSnapshot: { type: String, required: true },
  topic: { type: String, required: true },
  date: { type: String, required: true },
  startTime: { type: String, required: true },
  endTime: { type: String, required: true },
  durationMinutes: { type: Number, min: 1, required: true },
  learningObjective: { type: String, required: true },
  priority: { type: String, enum: ['low', 'medium', 'high'], required: true },
  explanation: { type: String, default: '' },
  status: { type: String, enum: ['pending', 'completed', 'skipped'], default: 'pending' },
  completedAt: Date,
}, { timestamps: false });

const planSchema = new Schema({
  userId: { type: String, required: true, index: true },
  title: { type: String, required: true },
  startDate: { type: String, required: true },
  endDate: { type: String, required: true },
  sessions: [sessionSchema],
  status: { type: String, enum: ['draft', 'active', 'archived'], default: 'active' },
  source: { type: String, enum: ['ai', 'fallback'], default: 'fallback' },
  generatedAt: { type: Date, default: Date.now },
}, { timestamps: true });

export const StudyPlan = mongoose.model('StudyPlan', planSchema);
