import mongoose from 'mongoose';

export const EVENT_CATEGORIES = [
  'Technical',
  'Cultural',
  'Sports',
  'Academic',
  'Workshop',
  'Seminar',
  'Other',
];

export const EVENT_STATUSES = [
  'pending',
  'published',
  'rejected',
  'cancelled',
  'completed',
];

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Event title is required'],
      trim: true,
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      required: [true, 'Event description is required'],
      trim: true,
    },
    category: {
      type: String,
      enum: EVENT_CATEGORIES,
      required: [true, 'Event category is required'],
      index: true,
    },
    image: {
      type: String,
      required: [true, 'Event banner image is required'],
      trim: true,
    },
    date: {
      type: Date,
      required: [true, 'Event date is required'],
      index: true,
    },
    startTime: {
      type: String,
      required: [true, 'Start time is required'],
      trim: true,
    },
    endTime: {
      type: String,
      required: [true, 'End time is required'],
      trim: true,
    },
    venue: {
      type: String,
      required: [true, 'Event venue is required'],
      trim: true,
    },
    registrationDeadline: {
      type: Date,
      required: [true, 'Registration deadline is required'],
    },
    fee: {
      type: Number,
      required: true,
      min: [0, 'Registration fee cannot be negative'],
      default: 0,
    },
    capacity: {
      type: Number,
      required: [true, 'Maximum capacity is required'],
      min: [1, 'Capacity must be at least 1 participant'],
    },
    organizer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: EVENT_STATUSES,
      default: 'pending',
      index: true,
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: null,
    },
    registeredCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

eventSchema.index({ title: 'text', venue: 'text', description: 'text' });
eventSchema.index({ status: 1, date: 1 });

eventSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.__v;
    return ret;
  },
});

const Event = mongoose.model('Event', eventSchema);
export default Event;
