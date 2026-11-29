import mongoose, { Schema, type Document, type Types } from 'mongoose';

export type ClientType = 'buyer' | 'seller' | 'both' | 'inquiry';
export type ClientSource = 'manual' | 'paste' | 'lead_form' | 'flyer_inquiry' | 'deal';

export interface IClientRelationships {
  buyerIds: Types.ObjectId[];
  propertyIds: Types.ObjectId[];
  dealIds: Types.ObjectId[];
  leadSubmissionIds: Types.ObjectId[];
  inquiryIds: Types.ObjectId[];
}

export interface IClientRecord extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  clientType: ClientType;
  name: string;
  phoneE164: string;
  email?: string;
  city?: string;
  localities: string[];
  propertyTypes: string[];
  budgetSummary?: {
    minPaise?: number;
    maxPaise?: number;
    isApproximate?: boolean;
  };
  relationships: IClientRelationships;
  source: ClientSource;
  notesSummary?: string;
  /**
   * AES-256-GCM encrypted JSON snapshot preserving complete client contact & requirement details
   * even if active workspace Buyer/Property rows are trashed or accidentally deleted.
   */
  encryptedVaultBackup?: string;
  isArchived: boolean;
  archivedAt?: Date;
  lastActivityAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ClientRelationshipsSchema = new Schema<IClientRelationships>(
  {
    buyerIds: [{ type: Schema.Types.ObjectId, ref: 'Buyer' }],
    propertyIds: [{ type: Schema.Types.ObjectId, ref: 'Property' }],
    dealIds: [{ type: Schema.Types.ObjectId, ref: 'Deal' }],
    leadSubmissionIds: [{ type: Schema.Types.ObjectId, ref: 'LeadSubmission' }],
    inquiryIds: [{ type: Schema.Types.ObjectId, ref: 'Inquiry' }],
  },
  { _id: false }
);

const ClientRecordSchema = new Schema<IClientRecord>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    clientType: {
      type: String,
      enum: ['buyer', 'seller', 'both', 'inquiry'],
      default: 'buyer',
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
    city: {
      type: String,
      trim: true,
    },
    localities: [{ type: String, trim: true }],
    propertyTypes: [{ type: String, trim: true }],
    budgetSummary: {
      minPaise: { type: Number, min: 0 },
      maxPaise: { type: Number, min: 0 },
      isApproximate: { type: Boolean, default: false },
    },
    relationships: {
      type: ClientRelationshipsSchema,
      default: () => ({
        buyerIds: [],
        propertyIds: [],
        dealIds: [],
        leadSubmissionIds: [],
        inquiryIds: [],
      }),
    },
    source: {
      type: String,
      enum: ['manual', 'paste', 'lead_form', 'flyer_inquiry', 'deal'],
      default: 'manual',
    },
    notesSummary: {
      type: String,
      trim: true,
    },
    encryptedVaultBackup: {
      type: String,
      select: false,
    },
    isArchived: {
      type: Boolean,
      default: false,
      index: true,
    },
    archivedAt: {
      type: Date,
    },
    lastActivityAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound unique client key per broker workspace + query indexes
ClientRecordSchema.index({ userId: 1, phoneE164: 1 }, { unique: true });
ClientRecordSchema.index({ userId: 1, clientType: 1, isArchived: 1 });
ClientRecordSchema.index({ userId: 1, lastActivityAt: -1 });

export const ClientRecord = mongoose.model<IClientRecord>('ClientRecord', ClientRecordSchema);
