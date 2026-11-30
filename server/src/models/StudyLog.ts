import mongoose, { Schema } from 'mongoose';

const studyLogSchema = new Schema({
  userId: { type: String, required: true, index: true },
  subjectId: { type: Schema.Types.ObjectId, ref: 'Subject' },
  planSessionId: { type: Schema.Types.ObjectId },
  startedAt: { type: Date, required: true },
  endedAt: { type: Date, required: true },
  actualDurationMinutes: { type: Number, min: 1, required: true },
  notes: { type: String, default: '' },
}, { timestamps: true });

export const StudyLog = mongoose.model('StudyLog', studyLogSchema);
