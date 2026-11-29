import mongoose, { Types } from 'mongoose';
import {
  ClientRecord,
  type ClientSource,
  type ClientType,
  type IClientRecord,
} from './client.model.js';
import {
  ClientArchive,
  type ArchiveEntityType,
  type ArchiveEventType,
} from './clientArchive.model.js';
import { Buyer } from '../buyers/buyer.model.js';
import { Property } from '../properties/property.model.js';
import { encrypt, decrypt } from '../../utils/encryption.js';
import { escapeSearchRegex } from '../properties/property.service.js';
import { logger } from '../../services/logger.service.js';

function isLiveDbReady(): boolean {
  return mongoose.connection.readyState === 1;
}

function mergeUniqueStrings(existing: string[] = [], incoming: string[] = []): string[] {
  const seen = new Set(existing.map((v) => v.trim()).filter(Boolean));
  for (const item of incoming) {
    const clean = item.trim();
    if (clean) seen.add(clean);
  }
  return Array.from(seen);
}

function resolveNextClientType(
  current: ClientType | undefined,
  incoming: 'buyer' | 'seller' | 'inquiry'
): ClientType {
  if (!current || current === 'inquiry') return incoming;
  if (current === 'both') return 'both';
  if (current === 'buyer' && incoming === 'seller') return 'both';
  if (current === 'seller' && incoming === 'buyer') return 'both';
  return current;
}

function safeJsonEncrypt(payload: Record<string, unknown>): string {
  try {
    return encrypt(JSON.stringify(payload));
  } catch (err: any) {
    logger.warn(`Client snapshot encryption skipped: ${err.message}`);
    return '';
  }
}

function safeJsonDecrypt<T = Record<string, unknown>>(cipherText?: string): T | null {
  if (!cipherText) return null;
  try {
    return JSON.parse(decrypt(cipherText)) as T;
  } catch {
    return null;
  }
}

export class ClientService {
  /**
   * Upserts normalized ClientRecord keyed by `(userId, phoneE164)`, updates relationships,
   * and writes an immutable AES-256-GCM encrypted archive snapshot.
   */
  private static async upsertAndArchive(params: {
    userId: string;
    phoneE164: string;
    name: string;
    email?: string;
    city?: string;
    localities?: string[];
    propertyTypes?: string[];
    budgetSummary?: { minPaise?: number; maxPaise?: number; isApproximate?: boolean };
    roleType: 'buyer' | 'seller' | 'inquiry';
    source: ClientSource;
    notesSummary?: string;
    relationField: 'buyerIds' | 'propertyIds' | 'dealIds' | 'leadSubmissionIds' | 'inquiryIds';
    entityType: ArchiveEntityType;
    entityId: Types.ObjectId | string;
    eventType: ArchiveEventType;
    snapshotPayload: Record<string, unknown>;
  }): Promise<IClientRecord | null> {
    if (!isLiveDbReady()) return null;

    try {
      const userObjId = new Types.ObjectId(params.userId);
      const entityObjId = new Types.ObjectId(params.entityId.toString());
      const now = new Date();

      const existing = await ClientRecord.findOne({
        userId: userObjId,
        phoneE164: params.phoneE164,
      }).select('+encryptedVaultBackup');

      const mergedLocalities = mergeUniqueStrings(existing?.localities, params.localities);
      const mergedTypes = mergeUniqueStrings(existing?.propertyTypes, params.propertyTypes);
      const nextClientType = resolveNextClientType(existing?.clientType, params.roleType);
      const isPermanentOrSoftDelete =
        params.eventType === 'soft_deleted' || params.eventType === 'permanent_deleted';

      const backupBundle = {
        ...(safeJsonDecrypt<Record<string, unknown>>(existing?.encryptedVaultBackup) || {}),
        name: params.name.trim(),
        phoneE164: params.phoneE164,
        email: params.email || existing?.email,
        city: params.city || existing?.city,
        localities: mergedLocalities,
        propertyTypes: mergedTypes,
        lastEntityType: params.entityType,
        lastEvent: params.eventType,
        latestSnapshot: params.snapshotPayload,
        updatedAt: now.toISOString(),
      };

      const encryptedVaultBackup = safeJsonEncrypt(backupBundle);

      const clientDoc = await ClientRecord.findOneAndUpdate(
        { userId: userObjId, phoneE164: params.phoneE164 },
        {
          $set: {
            name: params.name.trim(),
            email: params.email || existing?.email,
            city: params.city || existing?.city,
            clientType: nextClientType,
            localities: mergedLocalities,
            propertyTypes: mergedTypes,
            ...(params.budgetSummary ? { budgetSummary: params.budgetSummary } : {}),
            ...(params.notesSummary ? { notesSummary: params.notesSummary.slice(0, 500) } : {}),
            source: existing?.source || params.source,
            ...(encryptedVaultBackup ? { encryptedVaultBackup } : {}),
            lastActivityAt: now,
            ...(isPermanentOrSoftDelete ? {} : { isArchived: false, archivedAt: undefined }),
          },
          $addToSet: {
            [`relationships.${params.relationField}`]: entityObjId,
          },
        },
        { upsert: true, returnDocument: 'after' }
      );

      if (encryptedVaultBackup) {
        await ClientArchive.create({
          userId: userObjId,
          clientId: clientDoc._id,
          entityType: params.entityType,
          entityId: entityObjId,
          eventType: params.eventType,
          encryptedSnapshot: encryptedVaultBackup,
          summary: {
            clientName: params.name.trim(),
            category: nextClientType,
            locality: mergedLocalities[0] || params.city || undefined,
          },
        });
      }

      return clientDoc;
    } catch (err: any) {
      logger.warn(`ClientService sync warning (${params.entityType}): ${err.message}`);
      return null;
    }
  }

  static async syncFromBuyer(
    userId: string,
    buyer: any,
    eventType: ArchiveEventType = 'created'
  ): Promise<Types.ObjectId | undefined> {
    if (!buyer?._id || !buyer?.phoneE164 || buyer.phoneE164 === '+910000000000') return undefined;

    const localities = Array.isArray(buyer.localities)
      ? buyer.localities.map((l: any) => (typeof l === 'string' ? l : l.display)).filter(Boolean)
      : [];

    const client = await this.upsertAndArchive({
      userId,
      phoneE164: buyer.phoneE164,
      name: buyer.name || 'Buyer Client',
      email: buyer.email,
      localities,
      propertyTypes: buyer.types || [],
      budgetSummary: buyer.budget,
      roleType: 'buyer',
      source: buyer.source || 'manual',
      notesSummary: buyer.notes,
      relationField: 'buyerIds',
      entityType: 'buyer',
      entityId: buyer._id,
      eventType,
      snapshotPayload: typeof buyer.toObject === 'function' ? buyer.toObject() : { ...buyer },
    });

    if (client && isLiveDbReady() && !buyer.clientId) {
      await Buyer.updateOne({ _id: buyer._id }, { $set: { clientId: client._id } }).catch(() => {});
    }
    return client?._id;
  }

  static async syncFromProperty(
    userId: string,
    property: any,
    eventType: ArchiveEventType = 'created'
  ): Promise<Types.ObjectId | undefined> {
    const ownerPhone = property?.owner?.phone;
    if (!property?._id || !ownerPhone || ownerPhone === '+910000000000') return undefined;

    const client = await this.upsertAndArchive({
      userId,
      phoneE164: ownerPhone,
      name: property.owner?.name || 'Property Owner',
      email: property.owner?.email,
      city: property.city,
      localities: property.locality ? [property.locality] : [],
      propertyTypes: property.type ? [property.type] : [],
      budgetSummary: property.priceDemandPaise
        ? {
            maxPaise: property.priceDemandPaise,
            isApproximate: Boolean(property.isApproxPrice),
          }
        : undefined,
      roleType: 'seller',
      source: property.source || 'manual',
      notesSummary: property.owner?.notes || property.description,
      relationField: 'propertyIds',
      entityType: 'property',
      entityId: property._id,
      eventType,
      snapshotPayload:
        typeof property.toObject === 'function' ? property.toObject() : { ...property },
    });

    if (client && isLiveDbReady() && !property.clientId) {
      await Property.updateOne({ _id: property._id }, { $set: { clientId: client._id } }).catch(
        () => {}
      );
    }
    return client?._id;
  }

  static async syncFromLeadSubmission(userId: string, submission: any): Promise<Types.ObjectId | undefined> {
    if (!submission?._id || !submission?.phoneE164) return undefined;

    const client = await this.upsertAndArchive({
      userId,
      phoneE164: submission.phoneE164,
      name: submission.name || 'Client Lead',
      email: submission.email,
      localities: submission.localitySummary ? [submission.localitySummary] : [],
      budgetSummary: {
        maxPaise: submission.budgetPaise,
        isApproximate: Boolean(submission.isApproxBudget),
      },
      roleType: submission.category === 'seller' ? 'seller' : 'buyer',
      source: 'lead_form',
      notesSummary: submission.requirementSummary,
      relationField: 'leadSubmissionIds',
      entityType: 'lead_submission',
      entityId: submission._id,
      eventType: 'created',
      snapshotPayload:
        typeof submission.toObject === 'function' ? submission.toObject() : { ...submission },
    });

    return client?._id;
  }

  static async syncFromInquiry(
    userId: string,
    property: any,
    inquiry: any
  ): Promise<Types.ObjectId | undefined> {
    if (!inquiry?._id || !inquiry?.phoneE164) return undefined;

    const client = await this.upsertAndArchive({
      userId,
      phoneE164: inquiry.phoneE164,
      name: inquiry.name || 'Flyer Prospect',
      city: property?.city,
      localities: property?.locality ? [property.locality] : [],
      propertyTypes: property?.type ? [property.type] : [],
      roleType: 'inquiry',
      source: 'flyer_inquiry',
      notesSummary: inquiry.message,
      relationField: 'inquiryIds',
      entityType: 'inquiry',
      entityId: inquiry._id,
      eventType: 'created',
      snapshotPayload: {
        ...(typeof inquiry.toObject === 'function' ? inquiry.toObject() : inquiry),
        propertyTitle: property?.title,
      },
    });

    return client?._id;
  }

  static async syncFromDeal(
    userId: string,
    deal: any,
    eventType: ArchiveEventType = 'created'
  ): Promise<void> {
    if (!isLiveDbReady() || !deal?._id || !deal?.buyerId) return;
    try {
      const buyer = await Buyer.findOne({ _id: deal.buyerId, userId }).lean();
      if (!buyer || !buyer.phoneE164 || buyer.phoneE164 === '+910000000000') return;

      await this.upsertAndArchive({
        userId,
        phoneE164: buyer.phoneE164,
        name: buyer.name,
        email: buyer.email,
        roleType: 'buyer',
        source: 'deal',
        notesSummary: deal.propertyTitleSnapshot,
        relationField: 'dealIds',
        entityType: 'deal',
        entityId: deal._id,
        eventType,
        snapshotPayload: typeof deal.toObject === 'function' ? deal.toObject() : { ...deal },
      });
    } catch (err: any) {
      logger.warn(`ClientService syncFromDeal warning: ${err.message}`);
    }
  }

  /**
   * Marks a client record archived only when no active buyer/property records remain.
   * Crucially, NEVER wipes the encrypted archive snapshot on normal workspace deletes!
   */
  static async archiveEntityDeletion(
    userId: string,
    entityType: 'buyer' | 'property' | 'deal',
    entityDoc: any,
    permanent = false
  ): Promise<void> {
    if (!isLiveDbReady() || !entityDoc?._id) return;
    const eventType: ArchiveEventType = permanent ? 'permanent_deleted' : 'soft_deleted';

    if (entityType === 'buyer') {
      await this.syncFromBuyer(userId, entityDoc, eventType);
    } else if (entityType === 'property') {
      const withOwner =
        entityDoc.owner?.phone
          ? entityDoc
          : await Property.findById(entityDoc._id).select('+owner').lean();
      if (withOwner) {
        await this.syncFromProperty(userId, withOwner, eventType);
      }
    } else if (entityType === 'deal') {
      await this.syncFromDeal(userId, entityDoc, eventType);
    }

    // Update archive flag cleanly if all linked workspace buyers & properties are deleted
    if (entityDoc.clientId) {
      const [activeBuyers, activeProps] = await Promise.all([
        Buyer.countDocuments({ userId, clientId: entityDoc.clientId, isDeleted: false }),
        Property.countDocuments({ userId, clientId: entityDoc.clientId, isDeleted: false }),
      ]);
      if (activeBuyers === 0 && activeProps === 0) {
        await ClientRecord.updateOne(
          { _id: entityDoc.clientId, userId },
          { $set: { isArchived: true, archivedAt: new Date() } }
        ).catch(() => {});
      }
    }
  }

  static async listClients(
    userId: string,
    query: { page?: number; limit?: number; clientType?: string; archived?: string; search?: string }
  ) {
    const page = query.page || 1;
    const limit = Math.min(100, query.limit || 25);
    const skip = (page - 1) * limit;

    const filter: Record<string, unknown> = { userId: new Types.ObjectId(userId) };
    if (query.clientType) filter.clientType = query.clientType;
    if (query.archived === 'true') filter.isArchived = true;
    else if (query.archived === 'false') filter.isArchived = false;

    if (query.search && query.search.trim()) {
      const escaped = escapeSearchRegex(query.search.trim());
      filter.$or = [
        { name: { $regex: escaped, $options: 'i' } },
        { phoneE164: { $regex: escaped, $options: 'i' } },
        { email: { $regex: escaped, $options: 'i' } },
        { localities: { $regex: escaped, $options: 'i' } },
      ];
    }

    const [items, total] = await Promise.all([
      ClientRecord.find(filter).sort({ lastActivityAt: -1 }).skip(skip).limit(limit).lean(),
      ClientRecord.countDocuments(filter),
    ]);

    return {
      items,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async getClientById(userId: string, clientId: string) {
    const client = await ClientRecord.findOne({
      _id: clientId,
      userId: new Types.ObjectId(userId),
    })
      .select('+encryptedVaultBackup')
      .populate('relationships.buyerIds')
      .populate('relationships.propertyIds')
      .populate('relationships.dealIds')
      .populate('relationships.leadSubmissionIds')
      .populate('relationships.inquiryIds')
      .lean();

    if (!client) {
      const err: any = new Error('Client record not found');
      err.statusCode = 404;
      err.code = 'NOT_FOUND';
      throw err;
    }

    const decryptedBackup = safeJsonDecrypt(client.encryptedVaultBackup);
    const { encryptedVaultBackup: _hidden, ...safeClient } = client as any;

    return {
      ...safeClient,
      vaultBackup: decryptedBackup,
    };
  }

  static async getClientHistory(userId: string, clientId: string) {
    const exists = await ClientRecord.exists({
      _id: clientId,
      userId: new Types.ObjectId(userId),
    });
    if (!exists) {
      const err: any = new Error('Client record not found');
      err.statusCode = 404;
      err.code = 'NOT_FOUND';
      throw err;
    }

    const logs = await ClientArchive.find({
      userId: new Types.ObjectId(userId),
      clientId: new Types.ObjectId(clientId),
    })
      .select('+encryptedSnapshot')
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    return logs.map((entry) => ({
      _id: entry._id,
      entityType: entry.entityType,
      entityId: entry.entityId,
      eventType: entry.eventType,
      summary: entry.summary,
      snapshot: safeJsonDecrypt(entry.encryptedSnapshot),
      createdAt: entry.createdAt,
    }));
  }

  /**
   * Disaster recovery: restores the latest archived Buyer or Property snapshot
   * for a preserved ClientRecord if the workspace item was deleted or trashed.
   */
  static async restoreLatestSnapshot(userId: string, clientId: string) {
    const client = await ClientRecord.findOne({
      _id: clientId,
      userId: new Types.ObjectId(userId),
    }).select('+encryptedVaultBackup');

    if (!client) {
      const err: any = new Error('Client record not found');
      err.statusCode = 404;
      err.code = 'NOT_FOUND';
      throw err;
    }

    const latestArchive = await ClientArchive.findOne({
      userId: new Types.ObjectId(userId),
      clientId: client._id,
      entityType: { $in: ['buyer', 'property'] },
    })
      .select('+encryptedSnapshot')
      .sort({ createdAt: -1 })
      .lean();

    if (!latestArchive) {
      const err: any = new Error('No recoverable buyer or property snapshot found for this client');
      err.statusCode = 404;
      err.code = 'NOT_FOUND';
      throw err;
    }

    const decrypted = safeJsonDecrypt<{ latestSnapshot?: Record<string, any> }>(
      latestArchive.encryptedSnapshot
    );
    const snap = decrypted?.latestSnapshot;
    if (!snap) {
      const err: any = new Error('Archive snapshot could not be decrypted');
      err.statusCode = 500;
      err.code = 'DECRYPT_ERROR';
      throw err;
    }

    if (latestArchive.entityType === 'buyer') {
      const existing = await Buyer.findOne({ _id: latestArchive.entityId, userId });
      if (existing) {
        existing.isDeleted = false;
        existing.deletedAt = undefined;
        await existing.save();
        client.isArchived = false;
        client.archivedAt = undefined;
        await client.save();
        return { restoredType: 'buyer', recordId: existing._id.toString(), mode: 'untrashed' };
      }

      const recreated = await Buyer.create({
        userId: new Types.ObjectId(userId),
        clientId: client._id,
        name: snap.name || client.name,
        phoneE164: snap.phoneE164 || client.phoneE164,
        email: snap.email || client.email,
        localities: snap.localities || [],
        anyLocality: Boolean(snap.anyLocality),
        types: snap.types || ['Floor'],
        purpose: snap.purpose || 'Sale',
        budget: snap.budget || { maxPaise: 500000000, isApproximate: true },
        sizeGaj: snap.sizeGaj,
        urgency: snap.urgency || 'warm',
        status: 'active',
        notes: snap.notes,
        source: snap.source || 'manual',
      });

      await this.syncFromBuyer(userId, recreated, 'restored');
      return { restoredType: 'buyer', recordId: recreated._id.toString(), mode: 'recreated' };
    }

    const existingProp = await Property.findOne({ _id: latestArchive.entityId, userId });
    if (existingProp) {
      existingProp.isDeleted = false;
      existingProp.deletedAt = undefined;
      await existingProp.save();
      client.isArchived = false;
      client.archivedAt = undefined;
      await client.save();
      return { restoredType: 'property', recordId: existingProp._id.toString(), mode: 'untrashed' };
    }

    const recreatedProp = await Property.create({
      userId: new Types.ObjectId(userId),
      clientId: client._id,
      title: snap.title || `${client.name} Property`,
      type: snap.type || 'Plot',
      category: snap.category || 'Residential',
      purpose: snap.purpose || 'Sale',
      locality: snap.locality || client.localities[0] || 'Panipat',
      localityKey: snap.localityKey || 'panipat',
      city: snap.city || client.city || 'Panipat',
      size: snap.size || { value: 100, unit: 'gaj' },
      sizeGaj: snap.sizeGaj || 100,
      priceDemandPaise: snap.priceDemandPaise || 500000000,
      isApproxPrice: Boolean(snap.isApproxPrice),
      facing: snap.facing,
      tags: snap.tags || [],
      description: snap.description,
      status: 'available',
      owner: snap.owner || { name: client.name, phone: client.phoneE164, email: client.email },
      source: snap.source || 'manual',
    });

    await this.syncFromProperty(userId, recreatedProp, 'restored');
    return {
      restoredType: 'property',
      recordId: recreatedProp._id.toString(),
      mode: 'recreated',
    };
  }
}
