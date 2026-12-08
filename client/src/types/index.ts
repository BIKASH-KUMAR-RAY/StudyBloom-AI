export type Topic = {
  _id?: string;
  title: string;
  difficulty: 'easy' | 'medium' | 'hard';
  estimatedMinutes: number;
  completed: boolean;
};

export type Unit = {
  _id?: string;
  title: string;
  order: number;
  topics: Topic[];
};

export type Subject = {
  _id: string;
  name: string;
  description?: string;
  semesterNumber?: number;
  difficulty: 'easy' | 'medium' | 'hard';
  preparationLevel: number;
  targetLevel: number;
  priority: 'low' | 'medium' | 'high';
  targetWeeklyHours: number;
  topics: string[];
  units?: Unit[];
  archived?: boolean;
};

export type AcademicProfile = {
  name: string;
  institution: string;
  branch: string;
  academicYear: number;
  currentSemester: number;
  curriculum: string;
  dailyStudyHours: number;
  preferredStudyTime: string;
  availableDays: string[];
  timezone: string;
  academicGoals: string;
};

export type Examination = {
  _id: string;
  title: string;
  date: string;
  subjectIds: string[];
  syllabusTopics: string[];
  notes?: string;
};

export type Session = {
  _id: string;
  subjectId: string;
  subjectNameSnapshot: string;
  topic: string;
  date: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  learningObjective: string;
  priority: 'low' | 'medium' | 'high';
  explanation: string;
  status: 'pending' | 'completed' | 'skipped';
};

export type StudyPlan = {
  _id: string;
  title: string;
  startDate: string;
  endDate: string;
  sessions: Session[];
  status: 'draft' | 'active' | 'archived';
  source: 'ai' | 'fallback';
};
