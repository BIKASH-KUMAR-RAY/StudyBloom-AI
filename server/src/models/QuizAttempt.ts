import mongoose, { Schema } from 'mongoose';

const answerSchema = new Schema({
  questionId: { type: Schema.Types.ObjectId, required: true },
  selectedOption: { type: Number, min: 0, max: 3, required: true },
  correctOption: { type: Number, min: 0, max: 3, required: true },
  isCorrect: { type: Boolean, required: true },
  explanation: { type: String, required: true },
});

const quizAttemptSchema = new Schema({
  userId: { type: String, required: true, index: true },
  quizId: { type: Schema.Types.ObjectId, ref: 'Quiz', required: true },
  subjectId: { type: Schema.Types.ObjectId, ref: 'Subject', required: true },
  subjectNameSnapshot: { type: String, required: true },
  unitId: { type: Schema.Types.ObjectId, required: true },
  unitNameSnapshot: { type: String, required: true },
  topicId: { type: Schema.Types.ObjectId, required: true },
  topicNameSnapshot: { type: String, required: true },
  answers: { type: [answerSchema], required: true },
  score: { type: Number, min: 0, required: true },
  totalQuestions: { type: Number, min: 1, required: true },
  accuracyPercent: { type: Number, min: 0, max: 100, required: true },
  weakTopic: { type: Boolean, default: false },
  submittedAt: { type: Date, default: Date.now, required: true },
}, { timestamps: true });

quizAttemptSchema.index({ userId: 1, topicId: 1, submittedAt: -1 });
quizAttemptSchema.index({ userId: 1, submittedAt: -1 });
export const QuizAttempt = mongoose.model('QuizAttempt', quizAttemptSchema);
