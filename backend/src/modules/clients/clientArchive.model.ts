import mongoose, { Schema, type Document, type Types } from 'mongoose';

export type ArchiveEntityType = 'buyer' | 'property' | 'deal' | 'lead_submission' | 'inquiry';
export type ArchiveEventType =
  | 'created'
  | 'updated'
  | 'soft_deleted'
  | 'restored'
  | 'permanent_deleted';

export interface IClientArchive extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  clientId?: Types.ObjectId;
  entityType: ArchiveEntityType;
  entityId: Types.ObjectId;
  eventType: ArchiveEventType;
  /**
   * AES-256-GCM encrypted full entity snapshot for disaster recovery & deletion protection.
   */
  encryptedSnapshot: string;
  summary: {
    clientName?: string;
    category?: string;
    locality?: string;
  };
  createdAt: Date;
}

const ClientArchiveSchema = new Schema<IClientArchive>(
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
    entityType: {
      type: String,
      enum: ['buyer', 'property', 'deal', 'lead_submission', 'inquiry'],
      required: true,
      index: true,
    },
    entityId: {
      type: Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    eventType: {
      type: String,
      enum: ['created', 'updated', 'soft_deleted', 'restored', 'permanent_deleted'],
      required: true,
    },
    encryptedSnapshot: {
      type: String,
      required: true,
      select: false,
    },
    summary: {
      clientName: { type: String, trim: true },
      category: { type: String, trim: true },
      locality: { type: String, trim: true },
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

ClientArchiveSchema.index({ userId: 1, clientId: 1, createdAt: -1 });
ClientArchiveSchema.index({ userId: 1, entityType: 1, entityId: 1, createdAt: -1 });

export const ClientArchive = mongoose.model<IClientArchive>('ClientArchive', ClientArchiveSchema);
