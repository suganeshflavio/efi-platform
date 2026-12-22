import crypto from 'node:crypto';
import { db } from './db.js';

export type LedgerEventType =
  | 'GENESIS'
  | 'PROJECT_MILESTONE'
  | 'VOLUNTEER_PROOF'
  | 'DONATION_VERIFIED'
  | 'BLOG_PUBLISHED'
  | 'BADGE_MINTED'
  | 'TELEMETRY_AUDIT';

export interface LedgerBlock {
  id: number;
  block_index: number;
  timestamp: string;
  event_type: LedgerEventType;
  entity_ref: string;
  title: string;
  payload_json: string;
  prev_hash: string;
  hash: string;
  network_label: string;
}

const NETWORK_LABEL =
  process.env.CHAIN_NETWORK_LABEL || 'EFI BlueGreen Ledger (Polygon Amoy Ready)';

const GENESIS_PREV = '0'.repeat(64);

export function computeBlockHash(params: {
  blockIndex: number;
  timestamp: string;
  eventType: string;
  entityRef: string;
  title: string;
  payloadJson: string;
  prevHash: string;
}): string {
  const preimage = [
    params.blockIndex,
    params.timestamp,
    params.eventType,
    params.entityRef,
    params.title,
    params.payloadJson,
    params.prevHash,
  ].join('|');
  return '0x' + crypto.createHash('sha256').update(preimage).digest('hex');
}

export function appendLedgerBlock(params: {
  eventType: LedgerEventType;
  entityRef: string;
  title: string;
  payload: Record<string, unknown>;
  timestamp?: string;
}): LedgerBlock {
  const last = db
    .prepare('SELECT block_index, hash FROM impact_ledger ORDER BY block_index DESC LIMIT 1')
    .get() as { block_index: number; hash: string } | undefined;

  const blockIndex = last ? last.block_index + 1 : 0;
  const prevHash = last ? last.hash : '0x' + GENESIS_PREV;
  const timestamp = params.timestamp || new Date().toISOString();
  const payloadJson = JSON.stringify(params.payload);

  const hash = computeBlockHash({
    blockIndex,
    timestamp,
    eventType: params.eventType,
    entityRef: params.entityRef,
    title: params.title,
    payloadJson,
    prevHash,
  });

  const info = db
    .prepare(
      `INSERT INTO impact_ledger
        (block_index, timestamp, event_type, entity_ref, title, payload_json, prev_hash, hash, network_label)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      blockIndex,
      timestamp,
      params.eventType,
      params.entityRef,
      params.title,
      payloadJson,
      prevHash,
      hash,
      NETWORK_LABEL
    );

  return db
    .prepare('SELECT * FROM impact_ledger WHERE id = ?')
    .get(Number(info.lastInsertRowid)) as unknown as LedgerBlock;
}

export function verifyLedgerIntegrity(): {
  valid: boolean;
  totalBlocks: number;
  verifiedAt: string;
  networkLabel: string;
  tipHash: string | null;
  brokenAtBlock: number | null;
  reason: string | null;
} {
  const blocks = db
    .prepare('SELECT * FROM impact_ledger ORDER BY block_index ASC')
    .all() as unknown as LedgerBlock[];

  const verifiedAt = new Date().toISOString();
  if (blocks.length === 0) {
    return {
      valid: true,
      totalBlocks: 0,
      verifiedAt,
      networkLabel: NETWORK_LABEL,
      tipHash: null,
      brokenAtBlock: null,
      reason: null,
    };
  }

  let expectedPrev = '0x' + GENESIS_PREV;
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (b.block_index !== i) {
      return {
        valid: false,
        totalBlocks: blocks.length,
        verifiedAt,
        networkLabel: NETWORK_LABEL,
        tipHash: blocks[blocks.length - 1].hash,
        brokenAtBlock: b.block_index,
        reason: `Sequence mismatch at index ${i}, found ${b.block_index}`,
      };
    }
    if (b.prev_hash !== expectedPrev) {
      return {
        valid: false,
        totalBlocks: blocks.length,
        verifiedAt,
        networkLabel: NETWORK_LABEL,
        tipHash: blocks[blocks.length - 1].hash,
        brokenAtBlock: b.block_index,
        reason: `Broken previous hash link at block #${b.block_index}`,
      };
    }
    const recomputed = computeBlockHash({
      blockIndex: b.block_index,
      timestamp: b.timestamp,
      eventType: b.event_type,
      entityRef: b.entity_ref,
      title: b.title,
      payloadJson: b.payload_json,
      prevHash: b.prev_hash,
    });
    if (recomputed !== b.hash) {
      return {
        valid: false,
        totalBlocks: blocks.length,
        verifiedAt,
        networkLabel: NETWORK_LABEL,
        tipHash: blocks[blocks.length - 1].hash,
        brokenAtBlock: b.block_index,
        reason: `Payload hash tamper detected at block #${b.block_index}`,
      };
    }
    expectedPrev = b.hash;
  }

  return {
    valid: true,
    totalBlocks: blocks.length,
    verifiedAt,
    networkLabel: NETWORK_LABEL,
    tipHash: blocks[blocks.length - 1].hash,
    brokenAtBlock: null,
    reason: null,
  };
}
