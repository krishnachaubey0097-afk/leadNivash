import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IBuyerLocality {
  display: string;
  key: string;
}

export interface IBuyer extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  clientId?: Types.ObjectId;
  name: string;
  phoneE164: string;
  email?: string;
  localities: IBuyerLocality[];
  anyLocality: boolean; // Must be explicitly true to match any locality
  types: string[]; // ['Plot', 'Kothi', etc.]
  purpose: 'Sale' | 'Rent';
  budget: {
    minPaise?: number;
    maxPaise: number;
    isApproximate?: boolean;
  };
  sizeGaj?: {
    min?: number;
    max?: number;
  };
  urgency: 'hot' | 'warm' | 'cold';
  status: 'active' | 'paused' | 'closed';
  notes?: string;
  rawText?: string;
  lastContactedAt?: Date;
  source: 'manual' | 'paste' | 'lead_form';
  isDeleted: boolean;
  deletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const BuyerLocalitySchema = new Schema<IBuyerLocality>(
  {
    display: { type: String, required: true },
    key: { type: String, required: true, lowercase: true, trim: true },
  },
  { _id: false }
);

const BuyerSchema = new Schema<IBuyer>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    clientId: {
      type: Schema.Types.ObjectId,
      ref: 'ClientRecord',
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    phoneE164: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
    },
    localities: [BuyerLocalitySchema],
    anyLocality: {
      type: Boolean,
      default: false,
    },
    types: [{ type: String, trim: true }],
    purpose: {
      type: String,
      enum: ['Sale', 'Rent'],
      default: 'Sale',
    },
    budget: {
      minPaise: { type: Number, min: 0 },
      maxPaise: { type: Number, required: true, min: 10000 },
      isApproximate: { type: Boolean, default: false },
    },
    sizeGaj: {
      min: { type: Number, min: 0 },
      max: { type: Number },
    },
    urgency: {
      type: String,
      enum: ['hot', 'warm', 'cold'],
      default: 'warm',
    },
    status: {
      type: String,
      enum: ['active', 'paused', 'closed'],
      default: 'active',
      index: true,
    },
    notes: { type: String, trim: true },
    rawText: { type: String },
    lastContactedAt: { type: Date },
    source: {
      type: String,
      enum: ['manual', 'paste', 'lead_form'],
      default: 'manual',
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    deletedAt: { type: Date },
  },
  {
    timestamps: true,
  }
);

// Compound index for querying active buyers per user
BuyerSchema.index({ userId: 1, isDeleted: 1, createdAt: -1 });
BuyerSchema.index({ userId: 1, status: 1, 'budget.maxPaise': 1 });

export const Buyer = mongoose.model<IBuyer>('Buyer', BuyerSchema);

