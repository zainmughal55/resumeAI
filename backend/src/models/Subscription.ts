import mongoose, { Document, Schema } from 'mongoose';

export interface ISubscription extends Document {
  userId: mongoose.Types.ObjectId;
  lsSubscriptionId: string;
  plan: 'basic' | 'pro';
  status: 'active' | 'canceled' | 'past_due' | 'incomplete';
  currentPeriodEnd?: Date;
}

const subscriptionSchema = new Schema<ISubscription>(
  {
    userId:           { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    lsSubscriptionId: { type: String, required: true, unique: true },
    plan:             { type: String, enum: ['basic', 'pro'], required: true },
    status: {
      type: String,
      enum: ['active', 'canceled', 'past_due', 'incomplete'],
      default: 'incomplete',
    },
    currentPeriodEnd: Date,
  },
  { timestamps: true }
);

export const Subscription = mongoose.model<ISubscription>('Subscription', subscriptionSchema);
