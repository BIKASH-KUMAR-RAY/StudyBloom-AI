import mongoose, { Schema } from 'mongoose';

const aiConversationSchema = new Schema({
  userId: { type: String, required: true, index: true },
  title: { type: String, default: 'Study assistant' },
  messages: [{
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true },
  }],
}, { timestamps: true });

export const AIConversation = mongoose.model('AIConversation', aiConversationSchema);
