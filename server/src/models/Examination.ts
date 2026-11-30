import mongoose, { Schema } from 'mongoose';

const examinationSchema = new Schema({
  userId: { type: String, required: true, index: true },
  title: { type: String, required: true, trim: true },
  date: { type: Date, required: true },
  subjectIds: [{ type: Schema.Types.ObjectId, ref: 'Subject' }],
  syllabusTopics: [{ type: String }],
  notes: { type: String, default: '' },
}, { timestamps: true });

export const Examination = mongoose.model('Examination', examinationSchema);
