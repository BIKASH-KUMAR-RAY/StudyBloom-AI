import mongoose, { Schema } from 'mongoose';

const topicProgressSchema = new Schema({
  topicId: { type: String, required: true },
  title: { type: String, required: true },
  completed: { type: Boolean, required: true },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], required: true },
}, { _id: false });

const unitProgressSchema = new Schema({
  unitId: { type: String, required: true },
  title: { type: String, required: true },
  totalTopics: { type: Number, min: 0, required: true },
  completedTopics: { type: Number, min: 0, required: true },
  topics: { type: [topicProgressSchema], default: [] },
}, { _id: false });

const subjectProgressSchema = new Schema({
  subjectId: { type: String, required: true },
  name: { type: String, required: true },
  units: { type: [unitProgressSchema], default: [] },
}, { _id: false });

const weakTopicSchema = new Schema({
  topicId: { type: String, required: true },
  topicName: { type: String, required: true },
  unitName: { type: String, required: true },
  subjectName: { type: String, required: true },
  attempts: { type: Number, min: 2, required: true },
  averageAccuracy: { type: Number, min: 0, max: 100, required: true },
}, { _id: false });

const prioritySchema = new Schema({
  topicId: { type: String, required: true },
  topicName: { type: String, required: true },
  unitName: { type: String, required: true },
  subjectName: { type: String, required: true },
  priority: { type: String, enum: ['high', 'medium', 'low'], required: true },
  reason: { type: String, required: true },
}, { _id: false });

const weeklyReportSchema = new Schema({
  userId: { type: String, required: true },
  weekStart: { type: String, required: true },
  weekEnd: { type: String, required: true },
  plannedMinutes: { type: Number, min: 0, required: true },
  actualMinutes: { type: Number, min: 0, required: true },
  completedTasks: { type: Number, min: 0, required: true },
  incompleteTasks: { type: Number, min: 0, required: true },
  missedSessions: { type: Number, min: 0, required: true },
  subjects: { type: [subjectProgressSchema], default: [] },
  quizPerformance: {
    attempts: { type: Number, min: 0, required: true },
    correctAnswers: { type: Number, min: 0, required: true },
    totalQuestions: { type: Number, min: 0, required: true },
    averageAccuracy: { type: Number, min: 0, max: 100, required: true },
  },
  weakTopics: { type: [weakTopicSchema], default: [] },
  nextWeekPriorities: { type: [prioritySchema], default: [] },
  generatedAt: { type: Date, default: Date.now, required: true },
}, { timestamps: true });

weeklyReportSchema.index({ userId: 1, weekStart: 1 }, { unique: true });
export const WeeklyReport = mongoose.model('WeeklyReport', weeklyReportSchema);
