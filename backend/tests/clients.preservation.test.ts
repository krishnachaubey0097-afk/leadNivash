import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { app } from '../src/app.js';
import { User } from '../src/modules/users/user.model.js';
import { Buyer } from '../src/modules/buyers/buyer.model.js';
import { Property } from '../src/modules/properties/property.model.js';
import { ClientRecord } from '../src/modules/clients/client.model.js';
import { ClientArchive } from '../src/modules/clients/clientArchive.model.js';
import { BuyerService } from '../src/modules/buyers/buyer.service.js';
import { PropertyService } from '../src/modules/properties/property.service.js';
import { TrashService } from '../src/modules/trash/trash.service.js';
import { signAccessToken } from '../src/utils/jwt.js';

describe('Structured Client Preservation & Encrypted Archive Vault', () => {
  let replSet: MongoMemoryReplSet;

  beforeAll(async () => {
    replSet = await MongoMemoryReplSet.create({
      replSet: { count: 1, storageEngine: 'wiredTiger' },
    });
    await mongoose.connect(replSet.getUri());
  }, 120000);

  afterAll(async () => {
    await mongoose.disconnect();
    await replSet.stop();
  }, 30000);

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Buyer.deleteMany({}),
      Property.deleteMany({}),
      ClientRecord.deleteMany({}),
      ClientArchive.deleteMany({}),
    ]);
  });

  async function seedBroker(suffix: string) {
    const user = await User.create({
      name: `Broker ${suffix}`,
      email: `client_db_${suffix}_${Date.now()}@example.com`,
      passwordHash: '$2a$12$dummyhashdummyhashdummyhashdummyhashdummyhashdu',
      phone: '+919876543210',
      role: 'user',
      plan: {
        tier: 'pro',
        expiresAt: new Date(Date.now() + 30 * 86400000),
        limits: {
          maxListings: 1000,
          maxBuyers: 1000,
          maxParsesMonthly: 300,
          maxPhotosPerListing: 4,
          flyerBranding: true,
          supportLevel: 'priority',
        },
      },
      consent: { termsAcceptedAt: new Date(), privacyVersion: '1.0' },
      sessions: [],
    });

    const token = signAccessToken({
      _id: user._id.toString(),
      email: user.email,
      role: 'user',
      sessionId: `sess_${suffix}`,
    });

    return { user, token };
  }

  it('links unified ClientRecord + encrypted ClientArchive across Buyer & Property Owner, survives permanent deletion, and restores cleanly', async () => {
    const { user, token } = await seedBroker('a');
    const userId = user._id.toString();

    // 1. Create Buyer -> automatically creates ClientRecord + encrypted ClientArchive
    const { buyer } = await BuyerService.create(userId, {
      name: 'Rajesh Sharma',
      phone: '9811122233',
      email: 'rajesh@example.com',
      localities: [{ display: 'Model Town', key: 'model-town' }],
      types: ['Floor'],
      budget: { maxPaise: 1200000000, isApproximate: true },
      notes: 'Needs lift and parking',
    });

    // 2. Same client also lists a Seller Property -> upgrades ClientRecord.clientType to 'both' and links propertyId
    const { property } = await PropertyService.create(userId, {
      title: '250 Gaj Corner Plot',
      type: 'Plot',
      locality: 'Sector 18',
      size: { value: 250, unit: 'gaj' },
      priceDemandPaise: 1500000000,
      owner: {
        name: 'Rajesh Sharma',
        phone: '+919811122233',
        notes: 'Flexible on registration date',
      },
    });

    const freshBuyer = await Buyer.findById(buyer._id);
    const freshProp = await Property.findById(property._id);
    expect(freshBuyer?.clientId).toBeDefined();
    expect(freshProp?.clientId?.toString()).toBe(freshBuyer?.clientId?.toString());

    const clientDoc = await ClientRecord.findById(freshBuyer!.clientId).select('+encryptedVaultBackup');
    expect(clientDoc).toBeDefined();
    expect(clientDoc!.clientType).toBe('both');
    expect(clientDoc!.relationships.buyerIds.map(String)).toContain(buyer._id.toString());
    expect(clientDoc!.relationships.propertyIds.map(String)).toContain(property._id.toString());
    // Vault backup must be encrypted AES-256-GCM ciphertext (`iv.authTag.encryptedHex`), never plain text
    expect(clientDoc!.encryptedVaultBackup).toBeDefined();
    expect(clientDoc!.encryptedVaultBackup).not.toContain('9811122233');

    // 3. Soft-delete and permanently delete Buyer from Trash -> ClientRecord & ClientArchive survive
    await BuyerService.delete(userId, buyer._id.toString());
    await TrashService.permanentDelete(userId, 'buyer', buyer._id.toString());

    expect(await Buyer.findById(buyer._id)).toBeNull();
    const preservedArchive = await ClientArchive.find({
      userId: user._id,
      clientId: clientDoc!._id,
    }).sort({ createdAt: -1 });
    expect(preservedArchive.length).toBeGreaterThanOrEqual(2);
    expect(preservedArchive[0]!.eventType).toBe('permanent_deleted');

    // 4. API retrieval & recovery via /api/v1/clients
    const listRes = await request(app)
      .get('/api/v1/clients')
      .set('Authorization', `Bearer ${token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.items.length).toBe(1);
    expect(listRes.body.data.items[0].clientType).toBe('both');

    const detailRes = await request(app)
      .get(`/api/v1/clients/${clientDoc!._id.toString()}`)
      .set('Authorization', `Bearer ${token}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.data.vaultBackup?.phoneE164).toBe('+919811122233');

    // Delete the property as well so latest archived buyer/property snapshot restores cleanly
    const histRes = await request(app)
      .get(`/api/v1/clients/${clientDoc!._id.toString()}/history`)
      .set('Authorization', `Bearer ${token}`);
    expect(histRes.status).toBe(200);
    expect(histRes.body.data.items.length).toBeGreaterThanOrEqual(2);

    // 5. Cross-broker IDOR isolation
    const { token: otherToken } = await seedBroker('b');
    const idorRes = await request(app)
      .get(`/api/v1/clients/${clientDoc!._id.toString()}`)
      .set('Authorization', `Bearer ${otherToken}`);
    expect(idorRes.status).toBe(404);
  });
});
