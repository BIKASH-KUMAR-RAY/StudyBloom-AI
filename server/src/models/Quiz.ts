import mongoose, { Schema } from 'mongoose';

const questionSchema = new Schema({
  prompt: { type: String, required: true },
  options: { type: [String], required: true },
  correctOption: { type: Number, min: 0, max: 3, required: true },
  explanation: { type: String, required: true },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], required: true },
});

const quizSchema = new Schema({
  userId: { type: String, required: true, index: true },
  subjectId: { type: Schema.Types.ObjectId, ref: 'Subject', required: true },
  subjectNameSnapshot: { type: String, required: true },
  unitId: { type: Schema.Types.ObjectId, required: true },
  unitNameSnapshot: { type: String, required: true },
  topicId: { type: Schema.Types.ObjectId, required: true },
  topicNameSnapshot: { type: String, required: true },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], required: true },
  questions: { type: [questionSchema], required: true },
}, { timestamps: true });

quizSchema.index({ userId: 1, createdAt: -1 });
export const Quiz = mongoose.model('Quiz', quizSchema);
