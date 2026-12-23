import crypto from 'node:crypto';
import { prisma } from './prisma.js';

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
  event_type: string;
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

export async function appendLedgerBlock(params: {
  eventType: LedgerEventType;
  entityRef: string;
  title: string;
  payload: Record<string, unknown>;
  timestamp?: string;
}): Promise<LedgerBlock> {
  const last = await prisma.impactLedger.findFirst({
    orderBy: { block_index: 'desc' },
    select: { block_index: true, hash: true },
  });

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

  return prisma.impactLedger.create({
    data: {
      block_index: blockIndex,
      timestamp,
      event_type: params.eventType,
      entity_ref: params.entityRef,
      title: params.title,
      payload_json: payloadJson,
      prev_hash: prevHash,
      hash,
      network_label: NETWORK_LABEL,
    },
  });
}

export async function verifyLedgerIntegrity(): Promise<{
  valid: boolean;
  totalBlocks: number;
  verifiedAt: string;
  networkLabel: string;
  tipHash: string | null;
  brokenAtBlock: number | null;
  reason: string | null;
}> {
  const blocks = await prisma.impactLedger.findMany({
    orderBy: { block_index: 'asc' },
  });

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
