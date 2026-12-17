import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  Unsubscribe,
  writeBatch,
  deleteField,
  arrayUnion,
  arrayRemove,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase/config';
import {
  AllowedEmail,
  Reservation,
  ReservationSlot,
  ReservationDetails,
  UserProfile,
  MemberDirectoryProfile,
  HuntDay,
  PriorityRank,
  DoubleXpSettings,
  DoubleXpRecord,
  CustomRespawn,
  ReleasedRespawn,
  LfgPost,
  SpecialRespawnsBackup,
  OpenEventBookingSettings,
  UserDailyQuota,
  SponsorAdAccent,
  SponsorAdSlot,
  SponsorAdsSettings,
} from '../types';
import {
  SUPER_ADMIN_EMAIL,
  OPEN_EVENT_MAX_SLOTS_PER_DAY,
  parseSlotRange,
  PLANILHADOS_RESPAWNS,
  THREE_HOUR_RESPAWNS,
  resolveAgendaCanonicalReservation,
  getReservationDedupeKey,
  getCanonicalPlayerName,
  normalizeRespawnName,
  normalizeSlotString,
} from '../constants/guildData';
import { DEFAULT_FIXED_SCHEDULE } from '../constants/defaultSchedule';

// ---- ALLOWED EMAILS ----
export async function getAllowedEmails(): Promise<AllowedEmail[]> {
  const path = 'allowed_emails';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs.map(d => ({ id: d.id, ...(d.data() as Omit<AllowedEmail, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function isEmailWhitelisted(email: string): Promise<boolean> {
  const clean = email.trim().toLowerCase();
  if (clean === SUPER_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  const path = `allowed_emails/${encodeURIComponent(clean)}`;
  try {
    const snap = await getDoc(doc(db, 'allowed_emails', encodeURIComponent(clean)));
    return snap.exists();
  } catch (error) {
    // If not found or read restricted, fallback
    console.warn('Check whitelist notice:', error);
    return false;
  }
}

export async function addAllowedEmail(email: string, role: 'admin' | 'member', addedBy: string, note?: string): Promise<void> {
  const clean = email
    .replace(/[\u200B-\u200D\uFEFF\u00A0\s]/g, '')
    .trim()
    .toLowerCase();

  if (!clean || clean.length < 3 || clean.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
    throw new Error('Formato de e-mail inválido.');
  }

  const encodedId = encodeURIComponent(clean);
  if (encodedId.length > 128) {
    throw new Error('O endereço de e-mail excede o limite de caracteres permitido.');
  }

  const safeAddedBy = (addedBy || 'admin').trim().slice(0, 120) || 'admin';
  const safeNote = (note || '').trim().slice(0, 200);
  const path = `allowed_emails/${encodedId}`;
  try {
    await setDoc(doc(db, 'allowed_emails', encodedId), {
      email: clean,
      role,
      addedBy: safeAddedBy,
      note: safeNote,
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeAllowedEmail(email: string): Promise<void> {
  const clean = email.trim().toLowerCase();
  const path = `allowed_emails/${encodeURIComponent(clean)}`;
  try {
    await deleteDoc(doc(db, 'allowed_emails', encodeURIComponent(clean)));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- USER PROFILES ----
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return null;
  }
}

function toMemberDirectoryPayload(profile: Partial<UserProfile> & { uid: string }): Record<string, unknown> {
  return cleanData({
    uid: profile.uid,
    charName: profile.charName,
    guildName: profile.guildName,
    rank: profile.rank,
    vocation: profile.vocation,
    level: profile.level,
    sharedWith: profile.sharedWith,
    updatedAt: new Date().toISOString(),
  });
}

function directoryDocToUserProfile(d: MemberDirectoryProfile): UserProfile {
  return {
    uid: d.uid,
    email: '',
    charName: d.charName || '',
    guildName: d.guildName || 'Missclick',
    rank: d.rank || 'Member',
    vocation: d.vocation || '',
    level: typeof d.level === 'number' ? d.level : 0,
    isAdmin: false,
    sharedWith: d.sharedWith || [],
    createdAt: '',
    updatedAt: d.updatedAt,
  };
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  const path = `users/${profile.uid}`;
  try {
    const nowIso = new Date().toISOString();
    const payload = cleanData({
      ...profile,
      updatedAt: nowIso,
    } as unknown as Record<string, unknown>);
    const dirPayload = cleanData({
      uid: profile.uid,
      charName: profile.charName,
      guildName: profile.guildName,
      rank: profile.rank,
      vocation: profile.vocation,
      level: profile.level,
      sharedWith: profile.sharedWith ?? [],
      updatedAt: nowIso,
    });
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', profile.uid), payload);
    batch.set(doc(db, 'member_directory', profile.uid), dirPayload);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfile(uid: string, updates: Partial<UserProfile>): Promise<void> {
  const path = `users/${uid}`;
  try {
    const nowIso = new Date().toISOString();
    await updateDoc(doc(db, 'users', uid), {
      ...updates,
      updatedAt: nowIso,
    });

    const dirUpdates: Record<string, unknown> = {};
    if (updates.charName !== undefined) dirUpdates.charName = updates.charName;
    if (updates.guildName !== undefined) dirUpdates.guildName = updates.guildName;
    if (updates.rank !== undefined) dirUpdates.rank = updates.rank;
    if (updates.vocation !== undefined) dirUpdates.vocation = updates.vocation;
    if (updates.level !== undefined) dirUpdates.level = updates.level;
    if (updates.sharedWith !== undefined) dirUpdates.sharedWith = updates.sharedWith;

    if (Object.keys(dirUpdates).length > 0) {
      dirUpdates.updatedAt = nowIso;
      try {
        await updateDoc(doc(db, 'member_directory', uid), dirUpdates);
      } catch {
        // Fallback if directory entry doesn't exist yet
        const snap = await getDoc(doc(db, 'users', uid));
        if (snap.exists()) {
          const full = snap.data() as UserProfile;
          await setDoc(doc(db, 'member_directory', uid), toMemberDirectoryPayload({ ...full, ...updates }));
        }
      }
    }

    if (updates.sharedWith !== undefined) {
      const normalizedSharedWith = Array.from(
        new Set(
          (updates.sharedWith || []).filter(
            (item): item is string => typeof item === 'string' && item.trim().length > 0 && item !== uid
          )
        )
      );
      const ownDetailsSnap = await getDocs(
        query(collection(db, 'reservation_details'), where('userUid', '==', uid))
      );
      if (!ownDetailsSnap.empty) {
        const chunkSize = 400;
        for (let i = 0; i < ownDetailsSnap.docs.length; i += chunkSize) {
          const chunk = ownDetailsSnap.docs.slice(i, i + chunkSize);
          try {
            const syncBatch = writeBatch(db);
            chunk.forEach(d => {
              syncBatch.update(d.ref, {
                sharedViewerUids: normalizedSharedWith,
                isPublicVisibility: false,
                updatedAt: nowIso,
              });
            });
            await syncBatch.commit();
          } catch {
            // Fallback per-doc so a single legacy malformed doc never blocks revoking access on all other slots
            for (const d of chunk) {
              try {
                await updateDoc(d.ref, {
                  sharedViewerUids: normalizedSharedWith,
                  isPublicVisibility: false,
                  updatedAt: nowIso,
                });
              } catch (singleErr) {
                console.warn(`Reservation details sync failed for ${d.id}:`, singleErr);
              }
            }
          }
        }
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function ensureMemberDirectoryEntry(profile: UserProfile): Promise<void> {
  if (!profile?.uid) return;
  const cacheKey = `major_dir_synced_v2_${profile.uid}`;
  try {
    if (sessionStorage.getItem(cacheKey) === '1') return;
    const dirRef = doc(db, 'member_directory', profile.uid);
    const snap = await getDoc(dirRef);
    const expectedShared = sanitizeUidList(profile.sharedWith, profile.uid);
    if (!snap.exists()) {
      await setDoc(dirRef, cleanData({
        uid: profile.uid,
        charName: profile.charName,
        guildName: profile.guildName,
        rank: profile.rank,
        vocation: profile.vocation,
        level: profile.level,
        sharedWith: expectedShared,
        updatedAt: new Date().toISOString(),
      }));
    } else {
      const curShared = sanitizeUidList(snap.data()?.sharedWith, profile.uid);
      if (JSON.stringify(curShared) !== JSON.stringify(expectedShared)) {
        await updateDoc(dirRef, {
          sharedWith: expectedShared,
          updatedAt: new Date().toISOString(),
        });
      }
    }
    sessionStorage.setItem(cacheKey, '1');
  } catch (err) {
    console.debug('Member directory sync notice:', err);
  }
}

export async function syncMemberDirectoryFromUsers(users: UserProfile[]): Promise<void> {
  if (!users || users.length === 0) return;
  try {
    const dirSnap = await getDocs(collection(db, 'member_directory'));
    const existingMap = new Map<string, MemberDirectoryProfile>();
    dirSnap.docs.forEach(d => existingMap.set(d.id, d.data() as MemberDirectoryProfile));

    const toSync = users.filter(u => {
      if (!u.uid || !u.charName) return false;
      const cur = existingMap.get(u.uid);
      if (!cur) return true;
      return (
        cur.charName !== u.charName ||
        cur.rank !== u.rank ||
        cur.guildName !== u.guildName ||
        cur.level !== u.level ||
        cur.vocation !== u.vocation ||
        JSON.stringify(cur.sharedWith || []) !== JSON.stringify(u.sharedWith || [])
      );
    });

    if (toSync.length === 0) return;
    const chunkSize = 400;
    for (let i = 0; i < toSync.length; i += chunkSize) {
      const batch = writeBatch(db);
      toSync.slice(i, i + chunkSize).forEach(u => {
        batch.set(
          doc(db, 'member_directory', u.uid),
          cleanData({
            uid: u.uid,
            charName: u.charName,
            guildName: u.guildName,
            rank: u.rank,
            vocation: u.vocation,
            level: u.level,
            sharedWith: u.sharedWith ?? [],
            updatedAt: new Date().toISOString(),
          })
        );
      });
      await batch.commit();
    }
  } catch (err) {
    console.warn('Directory backfill notice:', err);
  }
}

export async function getAllUserProfiles(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs.map(d => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function getAllMemberDirectory(): Promise<UserProfile[]> {
  const path = 'member_directory';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs.map(d => directoryDocToUserProfile(d.data() as MemberDirectoryProfile));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

// Live real-time subscription to user profiles directory (for administrators)
export function subscribeToUserProfiles(
  callback: (profiles: UserProfile[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = 'users';
  return onSnapshot(
    collection(db, path),
    snapshot => {
      const profiles = snapshot.docs.map(d => d.data() as UserProfile);
      callback(profiles);
    },
    error => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

// Live real-time subscription to PII-free member directory (for regular whitelisted members)
export function subscribeToMemberDirectory(
  callback: (profiles: UserProfile[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = 'member_directory';
  return onSnapshot(
    collection(db, path),
    snapshot => {
      const profiles = snapshot.docs.map(d => directoryDocToUserProfile(d.data() as MemberDirectoryProfile));
      callback(profiles);
    },
    error => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

// Real-time user presence heartbeat
export async function updateUserPresence(uid: string, isOnline: boolean = true): Promise<void> {
  if (!uid) return;
  const path = `users/${uid}`;
  try {
    const now = new Date();
    await updateDoc(doc(db, 'users', uid), {
      isOnline,
      lastSeen: now.toISOString(),
      lastSeenAt: now.getTime(),
    });
  } catch (error) {
    // Non-fatal presence ping notice
    console.debug('Presence heartbeat notice:', error);
  }
}

// Helper: Determine if a user is currently online in the app (default heartbeat window: 360 seconds / 6 minutes)
export function isUserOnline(user: UserProfile | undefined | null, thresholdSeconds: number = 360): boolean {
  if (!user) return false;
  // If explicitly flagged offline
  if (user.isOnline === false) return false;
  const now = Date.now();
  const lastTime = user.lastSeenAt || (user.lastSeen ? new Date(user.lastSeen).getTime() : 0);
  if (!lastTime) return false;
  return now - lastTime <= thresholdSeconds * 1000;
}

// Utility to sanitize payloads and strip any undefined fields before writing to Firestore
function cleanData<T extends Record<string, unknown>>(data: T): Record<string, unknown> {
  const cleaned: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(data)) {
    if (val !== undefined) {
      if (val !== null && typeof val === 'object' && !Array.isArray(val)) {
        cleaned[key] = cleanData(val as Record<string, unknown>);
      } else {
        cleaned[key] = val;
      }
    }
  }
  return cleaned;
}

// ---- ZERO-KNOWLEDGE SPLIT RESERVATIONS ----
// Public slots (/reservations): id, day, slotType, timeSlot, respawnName, userUid, isOccupied.
// Private details (/reservation_details): charName, userRank, partyMembers, notes (Restricted to owner & admin).
export function subscribeToReservations(
  currentUserUid: string | null | undefined,
  isAdmin: boolean,
  callback: (reservations: Reservation[]) => void,
  onError?: (err: unknown) => void,
  currentUserCharName?: string | null | (() => string | null | undefined)
): Unsubscribe {
  let slotsList: ReservationSlot[] = [];
  let deletedFixedIds = new Set<string>();
  const ownDetailsMap = new Map<string, ReservationDetails>();
  const fixedOwnDetailsMap = new Map<string, ReservationDetails>();
  const attemptedFixedDetailGets = new Set<string>();
  const partyDetailsMap = new Map<string, ReservationDetails>();
  const sharedDetailsMap = new Map<string, ReservationDetails>();
  const detailsMap = new Map<string, ReservationDetails>();
  let isDisposed = false;
  let unsubDetails: Unsubscribe | null = null;
  let unsubPartyDetails: Unsubscribe | null = null;
  let unsubSharedDetails: Unsubscribe | null = null;

  const rebuildDetailsMap = () => {
    detailsMap.clear();
    sharedDetailsMap.forEach((v, k) => detailsMap.set(k, v));
    partyDetailsMap.forEach((v, k) => detailsMap.set(k, v));
    fixedOwnDetailsMap.forEach((v, k) => detailsMap.set(k, v));
    ownDetailsMap.forEach((v, k) => detailsMap.set(k, v));
  };

  const defaultFixedById = new Map<string, Reservation>();
  const defaultFixedByKey = new Map<string, Reservation>();
  DEFAULT_FIXED_SCHEDULE.forEach(fixed => {
    const canonicalFixed = resolveAgendaCanonicalReservation({
      ...fixed,
      partyMemberUids: [],
    });
    defaultFixedById.set(canonicalFixed.id, canonicalFixed);
    defaultFixedByKey.set(getReservationDedupeKey(canonicalFixed), canonicalFixed);
  });

  const emit = () => {
    const getCleanName = (name: string) => (name || '').replace(/^[A-Z0-9]+\s*—\s*/, '');
    const resolvedCharName =
      typeof currentUserCharName === 'function' ? currentUserCharName() : currentUserCharName;
    const myCleanChar = (resolvedCharName || '').trim().toLowerCase();
    const myCanonicalChar = resolvedCharName
      ? getCanonicalPlayerName(resolvedCharName).toLowerCase()
      : '';

    const matchesCurrentUserChar = (candidateName?: string | null): boolean => {
      if (!myCleanChar || !candidateName) return false;
      const clean = candidateName.trim().toLowerCase();
      const canonical = getCanonicalPlayerName(candidateName).toLowerCase();
      return (
        clean === myCleanChar ||
        canonical === myCleanChar ||
        clean === myCanonicalChar ||
        canonical === myCanonicalChar
      );
    };

    const myFixedSlugSet = new Set<string>();
    if (myCleanChar) {
      const firstWord = myCleanChar.split(/\s+/)[0];
      if (firstWord) myFixedSlugSet.add(`fixed-${firstWord}`);
      myFixedSlugSet.add(`fixed-${myCleanChar.replace(/[^a-z0-9]/g, '-')}`);
      myFixedSlugSet.add(`fixed-${myCleanChar.replace(/[^a-z0-9]/g, '')}`);
    }
    if (myCanonicalChar) {
      const firstCanonical = myCanonicalChar.split(/\s+/)[0];
      if (firstCanonical) myFixedSlugSet.add(`fixed-${firstCanonical}`);
      myFixedSlugSet.add(`fixed-${myCanonicalChar.replace(/[^a-z0-9]/g, '-')}`);
      myFixedSlugSet.add(`fixed-${myCanonicalChar.replace(/[^a-z0-9]/g, '')}`);
    }

    // Ignore legacy / non-occupied slots so Agenda and My Controls match 1:1
    const activeSlotsList = slotsList.filter(s => {
      if (s.isOccupied === false) return false;
      const cleanRespawn = getCleanName(s.respawnName).trim().toLowerCase();
      if (s.id.startsWith('fixed-ab1-prezord')) return false;
      if (cleanRespawn === 'forgotten crypt') {
        if (s.slotType === 'normal') return false;
        if ((s.timeSlot || '').includes('20:40')) return false;
      }
      if (s.id.startsWith('fixed-b3-') || s.id.startsWith('fixed-xbloodyx')) return false;
      return true;
    });

    const firestoreMerged: Reservation[] = activeSlotsList.map(slot => {
      const canonicalSlotKey = getReservationDedupeKey(
        resolveAgendaCanonicalReservation({
          ...slot,
          respawnName: getCleanName(slot.respawnName),
          charName: '',
        })
      );
      const matchedDefaultFixed =
        defaultFixedById.get(slot.id) || defaultFixedByKey.get(canonicalSlotKey);
      const isFixedMatchedByDefault = Boolean(
        matchedDefaultFixed && matchesCurrentUserChar(matchedDefaultFixed.charName)
      );
      const isFixedMatchedBySlug = Boolean(
        slot.userUid && myFixedSlugSet.has(slot.userUid.trim().toLowerCase())
      );
      const isFixedMatchedByChar = Boolean(
        !isAdmin &&
          currentUserUid &&
          slot.userUid?.startsWith('fixed-') &&
          (isFixedMatchedByDefault || isFixedMatchedBySlug)
      );

      if (
        isFixedMatchedByChar &&
        !detailsMap.has(slot.id) &&
        !fixedOwnDetailsMap.has(slot.id) &&
        !attemptedFixedDetailGets.has(slot.id)
      ) {
        attemptedFixedDetailGets.add(slot.id);
        getDoc(doc(db, 'reservation_details', slot.id))
          .then(snap => {
            if (!isDisposed && snap.exists()) {
              fixedOwnDetailsMap.set(slot.id, {
                id: snap.id,
                ...(snap.data() as Omit<ReservationDetails, 'id'>),
              });
              rebuildDetailsMap();
              emit();
            }
          })
          .catch(() => {
            // Silently ignore if detail doc doesn't exist or rules deny access
          });
      }

      const rawDetail = detailsMap.get(slot.id);
      const isFixedSlot = Boolean(slot.userUid?.startsWith('fixed-'));
      const isVerifiedDetailOwner = Boolean(
        isFixedSlot && rawDetail && matchesCurrentUserChar(rawDetail.charName)
      );
      const isOwner = Boolean(
        currentUserUid &&
          (slot.userUid === currentUserUid ||
            (isFixedSlot && (isFixedMatchedByDefault || isVerifiedDetailOwner)))
      );
      const detailIsAuthorizedForViewer = Boolean(
        isAdmin ||
          (currentUserUid &&
            rawDetail &&
            (rawDetail.userUid === currentUserUid ||
              isOwner ||
              (Array.isArray(rawDetail.partyMemberUids) &&
                rawDetail.partyMemberUids.includes(currentUserUid)) ||
              (Array.isArray(rawDetail.sharedViewerUids) &&
                (rawDetail.sharedViewerUids.includes(currentUserUid) ||
                  rawDetail.sharedViewerUids.includes('all')))))
      );
      const detail = detailIsAuthorizedForViewer ? rawDetail : undefined;
      const canSee = isAdmin || isOwner || Boolean(detail);
      const fallbackFixed = isFixedSlot && isFixedMatchedByDefault ? matchedDefaultFixed : undefined;

      const merged: Reservation = {
        ...slot,
        userUid:
          isFixedSlot && (isFixedMatchedByDefault || isVerifiedDetailOwner) && currentUserUid
            ? currentUserUid
            : slot.userUid,
        respawnName: getCleanName(slot.respawnName),
        isPublicVisibility: false,
        partyMemberUids:
          detail?.partyMemberUids ||
          (slot as unknown as { partyMemberUids?: string[] }).partyMemberUids ||
          [],
        sharedViewerUids: detail?.sharedViewerUids,
        // Strict Zero-Knowledge: regular members NEVER receive other players' character names, party, or notes unless visibility is granted!
        charName: canSee
          ? detail?.charName ||
            (isOwner ? (slot as unknown as { charName?: string }).charName : '') ||
            fallbackFixed?.charName ||
            ''
          : '',
        userRank: canSee
          ? detail?.userRank ||
            (isOwner ? (slot as unknown as { userRank?: Reservation['userRank'] }).userRank : undefined) ||
            fallbackFixed?.userRank ||
            'Member'
          : undefined,
        partyMembers: canSee
          ? detail?.partyMembers ||
            (isOwner ? (slot as unknown as { partyMembers?: string }).partyMembers : undefined) ||
            fallbackFixed?.partyMembers
          : undefined,
        notes: canSee
          ? detail?.notes ||
            (isOwner ? (slot as unknown as { notes?: string }).notes : undefined) ||
            fallbackFixed?.notes
          : undefined,
      };

      return resolveAgendaCanonicalReservation(merged);
    });

    const firestoreIdSet = new Set(firestoreMerged.map(s => s.id));
    const firestoreDedupeSet = new Set(firestoreMerged.map(s => getReservationDedupeKey(s)));

    const fixedNotOverridden: Reservation[] = DEFAULT_FIXED_SCHEDULE.map(fixed => {
      const canonicalFixed = resolveAgendaCanonicalReservation({
        ...fixed,
        partyMemberUids: [],
        isPublicVisibility: false,
      });
      const isFixedOwner = Boolean(currentUserUid && matchesCurrentUserChar(canonicalFixed.charName));
      if (isFixedOwner && currentUserUid) {
        return {
          ...canonicalFixed,
          userUid: currentUserUid,
        };
      }
      if (!isAdmin) {
        return {
          ...canonicalFixed,
          charName: '',
          userRank: undefined,
          partyMembers: undefined,
          notes: undefined,
        };
      }
      return canonicalFixed;
    }).filter(
      fixed =>
        !deletedFixedIds.has(fixed.id) &&
        !firestoreIdSet.has(fixed.id) &&
        !firestoreDedupeSet.has(getReservationDedupeKey(fixed))
    );

    // Deduplicate merged list strictly by Agenda standard (day + canonical respawn + time range)
    const seenKeys = new Set<string>();
    const deduplicatedResult: Reservation[] = [];

    for (const item of [...firestoreMerged, ...fixedNotOverridden]) {
      const key = getReservationDedupeKey(item);
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        deduplicatedResult.push(item);
      }
    }

    callback(deduplicatedResult);
  };

  // 1. Subscribe to public slot occupancy
  const unsubSlots = onSnapshot(
    collection(db, 'reservations'),
    snapshot => {
      slotsList = snapshot.docs.map(d => ({
        id: d.id,
        ...(d.data() as Omit<ReservationSlot, 'id'>),
      }));
      emit();
    },
    error => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, 'reservations');
    }
  );

  // 1b. Subscribe to deleted fixed schedule overrides
  const unsubDeletedFixed = onSnapshot(
    doc(db, 'settings', 'deleted_fixed_reservations'),
    snapshot => {
      const data = snapshot.data() as { ids?: string[] } | undefined;
      deletedFixedIds = new Set(Array.isArray(data?.ids) ? data.ids : []);
      emit();
    },
    error => {
      console.warn('Deleted fixed schedule subscription:', error);
    }
  );

  // 2. Subscribe to details strictly according to permissions
  if (isAdmin) {
    // Admin is authorized to observe all reservation details in real time
    unsubDetails = onSnapshot(
      collection(db, 'reservation_details'),
      snapshot => {
        ownDetailsMap.clear();
        snapshot.docs.forEach(d => {
          ownDetailsMap.set(d.id, { id: d.id, ...(d.data() as Omit<ReservationDetails, 'id'>) });
        });
        rebuildDetailsMap();
        emit();
      },
      error => {
        console.warn('Admin reservation_details subscription:', error);
      }
    );
  } else if (currentUserUid) {
    // 2a. Own reservation details
    unsubDetails = onSnapshot(
      query(collection(db, 'reservation_details'), where('userUid', '==', currentUserUid)),
      snapshot => {
        ownDetailsMap.clear();
        snapshot.docs.forEach(d => {
          ownDetailsMap.set(d.id, { id: d.id, ...(d.data() as Omit<ReservationDetails, 'id'>) });
        });
        rebuildDetailsMap();
        emit();
      },
      error => {
        console.warn('Own reservation_details subscription:', error);
      }
    );

    // 2b. Party member reservation details (only hunts where currentUserUid is explicitly in party)
    unsubPartyDetails = onSnapshot(
      query(collection(db, 'reservation_details'), where('partyMemberUids', 'array-contains', currentUserUid)),
      snapshot => {
        partyDetailsMap.clear();
        snapshot.docs.forEach(d => {
          partyDetailsMap.set(d.id, { id: d.id, ...(d.data() as Omit<ReservationDetails, 'id'>) });
        });
        rebuildDetailsMap();
        emit();
      },
      error => {
        console.warn('Party reservation_details subscription:', error);
      }
    );

    // 2c. Reservations shared directly with this member or 'all' via sharedViewerUids
    unsubSharedDetails = onSnapshot(
      query(
        collection(db, 'reservation_details'),
        where('sharedViewerUids', 'array-contains-any', [currentUserUid, 'all'])
      ),
      snapshot => {
        sharedDetailsMap.clear();
        snapshot.docs.forEach(d => {
          sharedDetailsMap.set(d.id, { id: d.id, ...(d.data() as Omit<ReservationDetails, 'id'>) });
        });
        rebuildDetailsMap();
        emit();
      },
      error => {
        console.warn('Shared reservation_details subscription:', error);
      }
    );
  }

  return () => {
    isDisposed = true;
    unsubSlots();
    unsubDeletedFixed();
    if (unsubDetails) unsubDetails();
    if (unsubPartyDetails) unsubPartyDetails();
    if (unsubSharedDetails) unsubSharedDetails();
  };
}

function sanitizeUidList(list: unknown, ownerUid?: string): string[] {
  if (!Array.isArray(list)) return [];
  return Array.from(
    new Set(
      list.filter(
        (item): item is string =>
          typeof item === 'string' && item.trim().length > 0 && (!ownerUid || item !== ownerUid)
      )
    )
  );
}

async function resolveOwnerSharedWith(userUid: string): Promise<string[]> {
  if (!userUid || userUid.startsWith('fixed-')) return [];
  try {
    const userSnap = await getDoc(doc(db, 'users', userUid));
    if (userSnap.exists()) {
      const data = userSnap.data() as Partial<UserProfile>;
      if (Array.isArray(data.sharedWith)) return sanitizeUidList(data.sharedWith, userUid);
    }
  } catch {
    // Non-admin reading another user's private profile falls back to member_directory
  }
  try {
    const snap = await getDoc(doc(db, 'member_directory', userUid));
    if (snap.exists()) {
      const data = snap.data() as Partial<MemberDirectoryProfile>;
      if (Array.isArray(data.sharedWith)) return sanitizeUidList(data.sharedWith, userUid);
    }
  } catch {
    // ignore
  }
  return [];
}

function getDailyQuotaDocId(uid: string, day: HuntDay): string {
  return `${uid}_${day}`;
}

export async function setReservation(
  reservation: Reservation,
  options?: { isUnlimitedBooker?: boolean; isAdmin?: boolean }
): Promise<void> {
  const pathSlot = `reservations/${reservation.id}`;
  try {
    const nowIso = new Date().toISOString();
    const [sharedViewerUids, existingSlotSnap] = await Promise.all([
      Promise.resolve(
        sanitizeUidList(
          reservation.sharedViewerUids ?? (await resolveOwnerSharedWith(reservation.userUid)),
          reservation.userUid
        )
      ),
      getDoc(doc(db, 'reservations', reservation.id)),
    ]);
    const partyMemberUids = sanitizeUidList(reservation.partyMemberUids, reservation.userUid);

    const prevSlotData = existingSlotSnap.exists()
      ? (existingSlotSnap.data() as Partial<ReservationSlot>)
      : null;
    const prevOwnerUid = prevSlotData?.userUid;
    const prevDay = prevSlotData?.day;

    // Regular owner (or Leader) updating notes/party on their own already-stored reservation:
    // update ONLY reservation_details so Firestore update rules and quota remain intact.
    if (
      !options?.isAdmin &&
      existingSlotSnap.exists() &&
      prevOwnerUid === reservation.userUid &&
      prevDay === reservation.day
    ) {
      await updateDoc(
        doc(db, 'reservation_details', reservation.id),
        cleanData({
          partyMembers: reservation.partyMembers || '',
          partyMemberUids,
          sharedViewerUids,
          isPublicVisibility: false,
          notes: reservation.notes || '',
          updatedAt: nowIso,
        })
      );
      return;
    }

    const batch = writeBatch(db);

    const hasRealOwnerUid = Boolean(
      reservation.userUid && !reservation.userUid.startsWith('fixed-')
    );
    if (hasRealOwnerUid) {
      const quotaId = getDailyQuotaDocId(reservation.userUid, reservation.day);
      const quotaRef = doc(db, 'user_daily_quotas', quotaId);
      const quotaSnap = await getDoc(quotaRef);
      const existingQuota = quotaSnap.exists()
        ? (quotaSnap.data() as Partial<UserDailyQuota>)
        : null;
      const existingSlotIds = Array.isArray(existingQuota?.slotIds)
        ? existingQuota.slotIds.filter((s): s is string => typeof s === 'string' && s.length > 0)
        : [];

      if (
        !options?.isUnlimitedBooker &&
        !existingSlotIds.includes(reservation.id) &&
        existingSlotIds.length >= OPEN_EVENT_MAX_SLOTS_PER_DAY
      ) {
        throw new Error(
          `Limite diário de ${OPEN_EVENT_MAX_SLOTS_PER_DAY} respawns atingido para este dia (incluindo planilhados/fixos).`
        );
      }

      if (!quotaSnap.exists()) {
        batch.set(quotaRef, {
          id: quotaId,
          userUid: reservation.userUid,
          day: reservation.day,
          slotIds: [reservation.id],
          updatedAt: nowIso,
        });
      } else if (!existingSlotIds.includes(reservation.id)) {
        batch.update(quotaRef, {
          slotIds: [...existingSlotIds, reservation.id],
          lastReleasedSlotId: deleteField(),
          updatedAt: nowIso,
        });
      }
    }

    // If Admin reassigned this slot from a previous owner or moved its day, release the old quota entry
    if (
      prevOwnerUid &&
      !prevOwnerUid.startsWith('fixed-') &&
      prevDay &&
      (prevOwnerUid !== reservation.userUid || prevDay !== reservation.day)
    ) {
      const prevQuotaId = getDailyQuotaDocId(prevOwnerUid, prevDay);
      const prevQuotaRef = doc(db, 'user_daily_quotas', prevQuotaId);
      const prevQuotaSnap = await getDoc(prevQuotaRef);
      if (prevQuotaSnap.exists()) {
        const prevSlotIds = Array.isArray(prevQuotaSnap.data()?.slotIds)
          ? (prevQuotaSnap.data().slotIds as string[])
          : [];
        if (prevSlotIds.includes(reservation.id)) {
          batch.update(prevQuotaRef, {
            slotIds: prevSlotIds.filter(id => id !== reservation.id),
            lastReleasedSlotId: reservation.id,
            updatedAt: nowIso,
          });
        }
      }
    }

    // 1. Public anonymous slot (strictly no charName, no partyMembers, no notes)
    const publicSlot: Record<string, unknown> = {
      id: reservation.id,
      day: reservation.day,
      slotType: reservation.slotType,
      timeSlot: reservation.timeSlot,
      respawnName: reservation.respawnName,
      userUid: reservation.userUid,
      isOccupied: true,
      isPublicVisibility: false,
      partyMemberUids,
      reservedAt: reservation.reservedAt || nowIso,
      releasedRespawnId: reservation.releasedRespawnId,
    };

    // 2. Private details document
    const privateDetails: Record<string, unknown> = {
      id: reservation.id,
      charName: reservation.charName || '',
      userUid: reservation.userUid,
      userRank: reservation.userRank || 'Member',
      partyMembers: reservation.partyMembers || '',
      partyMemberUids,
      sharedViewerUids,
      isPublicVisibility: false,
      notes: reservation.notes || '',
      createdAt: reservation.reservedAt || nowIso,
      updatedAt: nowIso,
      releasedRespawnId: reservation.releasedRespawnId,
    };

    batch.set(doc(db, 'reservations', reservation.id), cleanData(publicSlot));
    batch.set(doc(db, 'reservation_details', reservation.id), cleanData(privateDetails));
    if (
      options?.isAdmin &&
      (reservation.id.startsWith('fixed-') ||
        DEFAULT_FIXED_SCHEDULE.some(f => f.id === reservation.id))
    ) {
      batch.set(
        doc(db, 'settings', 'deleted_fixed_reservations'),
        { ids: arrayRemove(reservation.id), updatedAt: nowIso },
        { merge: true }
      );
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, pathSlot);
    throw error;
  }
}

export async function deleteReservation(
  reservationId: string,
  options?: { isAdmin?: boolean; fallbackOwnerUid?: string; fallbackDay?: HuntDay }
): Promise<void> {
  const path = `reservations/${reservationId}`;
  const isFixedScheduleItem =
    reservationId.startsWith('fixed-') ||
    DEFAULT_FIXED_SCHEDULE.some(f => f.id === reservationId);

  try {
    const nowIso = new Date().toISOString();
    const [slotSnap, detailSnap] = await Promise.all([
      getDoc(doc(db, 'reservations', reservationId)),
      getDoc(doc(db, 'reservation_details', reservationId)),
    ]);

    const ownerUid = slotSnap.exists()
      ? (slotSnap.data()?.userUid as string | undefined)
      : options?.fallbackOwnerUid;
    const day = slotSnap.exists()
      ? (slotSnap.data()?.day as HuntDay | undefined)
      : options?.fallbackDay;

    const batch = writeBatch(db);
    let hasOps = false;

    if (slotSnap.exists()) {
      batch.delete(doc(db, 'reservations', reservationId));
      hasOps = true;
    }
    if (detailSnap.exists()) {
      batch.delete(doc(db, 'reservation_details', reservationId));
      hasOps = true;
    }

    const resolvedQuotaOwnerUid =
      ownerUid && !ownerUid.startsWith('fixed-')
        ? ownerUid
        : options?.fallbackOwnerUid && !options.fallbackOwnerUid.startsWith('fixed-')
        ? options.fallbackOwnerUid
        : undefined;

    if (resolvedQuotaOwnerUid && day) {
      const quotaId = getDailyQuotaDocId(resolvedQuotaOwnerUid, day);
      const quotaRef = doc(db, 'user_daily_quotas', quotaId);
      const quotaSnap = await getDoc(quotaRef);
      if (quotaSnap.exists()) {
        const currentIds = Array.isArray(quotaSnap.data()?.slotIds)
          ? (quotaSnap.data().slotIds as string[])
          : [];
        if (currentIds.includes(reservationId)) {
          batch.update(quotaRef, {
            slotIds: currentIds.filter(id => id !== reservationId),
            lastReleasedSlotId: reservationId,
            updatedAt: nowIso,
          });
          hasOps = true;
        }
      }
    }

    if (isFixedScheduleItem && options?.isAdmin !== false) {
      batch.set(
        doc(db, 'settings', 'deleted_fixed_reservations'),
        { ids: arrayUnion(reservationId), updatedAt: nowIso },
        { merge: true }
      );
      hasOps = true;
    }

    if (hasOps) {
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
    throw error;
  }
}

export async function clearAllReservations(dayFilter?: HuntDay): Promise<number> {
  const path = 'reservations';
  try {
    const [snap, quotasSnap, releasedSnap] = await Promise.all([
      getDocs(collection(db, path)),
      getDocs(collection(db, 'user_daily_quotas')),
      getDocs(collection(db, 'released_respawns')),
    ]);
    const toDelete = snap.docs.filter(d => {
      if (!dayFilter) return true;
      const data = d.data();
      return data.day === dayFilter;
    });

    const quotasToDelete = quotasSnap.docs.filter(d => {
      if (!dayFilter) return true;
      return d.data()?.day === dayFilter;
    });

    const releasedToDelete = releasedSnap.docs.filter(d => {
      if (!dayFilter) return true;
      return d.data()?.day === dayFilter;
    });

    const fixedIdsForScope = DEFAULT_FIXED_SCHEDULE.filter(
      f => !dayFilter || f.day === dayFilter
    ).map(f => f.id);

    const batchSize = 200;
    for (let i = 0; i < toDelete.length; i += batchSize) {
      const chunk = toDelete.slice(i, i + batchSize);
      const batch = writeBatch(db);
      chunk.forEach(docSnap => {
        batch.delete(docSnap.ref);
        batch.delete(doc(db, 'reservation_details', docSnap.id));
      });
      await batch.commit();
    }

    for (let i = 0; i < quotasToDelete.length; i += batchSize) {
      const chunk = quotasToDelete.slice(i, i + batchSize);
      const batch = writeBatch(db);
      chunk.forEach(qSnap => {
        batch.delete(qSnap.ref);
      });
      await batch.commit();
    }

    for (let i = 0; i < releasedToDelete.length; i += batchSize) {
      const chunk = releasedToDelete.slice(i, i + batchSize);
      const batch = writeBatch(db);
      chunk.forEach(rSnap => {
        batch.delete(rSnap.ref);
      });
      await batch.commit();
    }

    if (fixedIdsForScope.length > 0) {
      await setDoc(
        doc(db, 'settings', 'deleted_fixed_reservations'),
        { ids: arrayUnion(...fixedIdsForScope), updatedAt: new Date().toISOString() },
        { merge: true }
      );
    }

    return toDelete.length + fixedIdsForScope.length + releasedToDelete.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
    throw error;
  }
}

// One-time auto sanitizer for legacy reservations and visibility privacy (runs automatically on admin login)
export async function sanitizeLegacyReservations(): Promise<number> {
  let totalFixed = 0;

  // v3 Privacy Audit runs independently of v2 so previously migrated databases still clean up automatically
  try {
    const v3SessionKey = 'major_visibility_audit_v3';
    if (sessionStorage.getItem(v3SessionKey) !== '1') {
      const v3MarkerRef = doc(db, 'settings', 'visibility_privacy_audit_v3');
      const v3MarkerSnap = await getDoc(v3MarkerRef);
      if (!v3MarkerSnap.exists()) {
        const fixedCount = await auditAndSyncVisibilityPrivacy();
        await setDoc(v3MarkerRef, {
          completedAt: new Date().toISOString(),
          fixedCount,
        });
        totalFixed += fixedCount;
      }
      sessionStorage.setItem(v3SessionKey, '1');
    }
  } catch (auditErr) {
    console.warn('Automatic visibility privacy audit notice:', auditErr);
  }

  // One-time cleanup for Gloom Pillars Sat/Sun update (19:20-22:00 Metaleiro Veeloz, 22:00-01:20 Xbloodyx)
  try {
    const gloomV3SessionKey = 'major_gloom_sat_sun_v3';
    if (sessionStorage.getItem(gloomV3SessionKey) !== '1') {
      const gloomV3Ref = doc(db, 'settings', 'gloom_pillars_sat_sun_v3');
      const gloomV3Snap = await getDoc(gloomV3Ref);
      if (!gloomV3Snap.exists()) {
        const slotsSnap = await getDocs(collection(db, 'reservations'));

        const gloomV3Batch = writeBatch(db);
        let gloomV3Removed = 0;

        for (const d of slotsSnap.docs) {
          const data = d.data() as Record<string, unknown>;
          const respawnName = String(data.respawnName || '').replace(/^[A-Z0-9]+\s*—\s*/, '').trim().toLowerCase();
          const day = String(data.day || '');
          const timeSlot = String(data.timeSlot || '');

          const isOldWeekendSlot =
            !d.id.startsWith('fixed-dxp26-') &&
            respawnName === 'gloom pillars' &&
            (day === 'saturday' || day === 'sunday') &&
            (d.id.startsWith('fixed-b3-') || d.id.includes('xbloodyx'));

          if (isOldWeekendSlot) {
            gloomV3Batch.delete(d.ref);
            gloomV3Batch.delete(doc(db, 'reservation_details', d.id));
            gloomV3Removed++;
          }
        }

        // Ensure old weekend overrides in deleted_fixed_reservations don't hide the updated Sat/Sun schedule
        gloomV3Batch.set(
          doc(db, 'settings', 'deleted_fixed_reservations'),
          {
            ids: arrayRemove(
              'fixed-b3-xbloodyx1-sat-1',
              'fixed-b3-xbloodyx1-sun-1',
              'fixed-b3-metaleiro-sat-1',
              'fixed-b3-metaleiro-sun-1'
            ),
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        );

        gloomV3Batch.set(gloomV3Ref, {
          migratedAt: new Date().toISOString(),
          removedCount: gloomV3Removed,
        });
        await gloomV3Batch.commit();
        totalFixed += gloomV3Removed;
      }
      sessionStorage.setItem(gloomV3SessionKey, '1');
    }
  } catch (gloomErr) {
    console.warn('Automatic Gloom Pillars Sat/Sun migration notice:', gloomErr);
  }

  // Ensure Gloom Pillars 17:00h – 19:15h for Saturday and Sunday is set and active for Ragha Healer
  try {
    const gloomRaghaKey = 'major_gloom_ragha_1700_v1';
    if (sessionStorage.getItem(gloomRaghaKey) !== '1') {
      const raghaMarkerRef = doc(db, 'settings', 'gloom_ragha_wknd_1700');
      const raghaMarkerSnap = await getDoc(raghaMarkerRef);
      if (!raghaMarkerSnap.exists()) {
        const repairBatch = writeBatch(db);
        const nowIso = new Date().toISOString();

        // 1. Clear any deleted_fixed_reservations entries for these IDs
        repairBatch.set(
          doc(db, 'settings', 'deleted_fixed_reservations'),
          {
            ids: arrayRemove(
              'fixed-dxp26-gloompillars-raghahealer-wknd-1700-saturday',
              'fixed-dxp26-gloompillars-raghahealer-wknd-1700-sunday',
              'saturday_Gloom-Pillars_17-00h-19-15h',
              'sunday_Gloom-Pillars_17-00h-19-15h'
            ),
            updatedAt: nowIso,
          },
          { merge: true }
        );

        // 2. Clear any lingering released_respawns docs for this slot
        const relSnap = await getDocs(collection(db, 'released_respawns'));
        for (const relDoc of relSnap.docs) {
          const rData = relDoc.data();
          if (
            (rData.day === 'saturday' || rData.day === 'sunday') &&
            normalizeRespawnName(rData.respawnName) === 'gloom pillars' &&
            normalizeSlotString(rData.timeSlot).includes('17:00')
          ) {
            repairBatch.delete(relDoc.ref);
          }
        }

        // 3. Find Ragha Healer user UID if already registered in /users or /member_directory
        let resolvedRaghaUid = 'fixed-raghahealer';
        let resolvedRaghaRank: PriorityRank = 'Leader';
        try {
          const usersSnap = await getDocs(collection(db, 'users'));
          for (const uDoc of usersSnap.docs) {
            const uData = uDoc.data();
            const uClean = (uData.charName || '').trim().toLowerCase();
            const uCanon = getCanonicalPlayerName(uData.charName).toLowerCase();
            if (uClean === 'ragha healer' || uCanon === 'ragha healer') {
              resolvedRaghaUid = uDoc.id;
              resolvedRaghaRank = (uData.rank as PriorityRank) || 'Leader';
              break;
            }
          }
        } catch {
          // ignore
        }

        // 4. Set public and private reservation documents for Saturday and Sunday
        const weekendDays: HuntDay[] = ['saturday', 'sunday'];
        for (const wDay of weekendDays) {
          const resId = `fixed-dxp26-gloompillars-raghahealer-wknd-1700-${wDay}`;
          const publicDocRef = doc(db, 'reservations', resId);
          const detailDocRef = doc(db, 'reservation_details', resId);

          repairBatch.set(publicDocRef, cleanData({
            id: resId,
            day: wDay,
            slotType: 'planilhados',
            timeSlot: '17:00h – 19:15h',
            respawnName: 'Gloom Pillars',
            userUid: resolvedRaghaUid,
            isOccupied: true,
            isPublicVisibility: false,
            partyMemberUids: [],
            reservedAt: nowIso,
          }));

          repairBatch.set(detailDocRef, cleanData({
            id: resId,
            charName: 'Ragha Healer',
            userUid: resolvedRaghaUid,
            userRank: resolvedRaghaRank,
            partyMembers: '',
            partyMemberUids: [],
            sharedViewerUids: [],
            isPublicVisibility: false,
            notes: 'Horário Planilhado: 17:00 – 19:15',
            createdAt: nowIso,
            updatedAt: nowIso,
          }));
        }

        repairBatch.set(raghaMarkerRef, {
          appliedAt: nowIso,
          assignedTo: 'Ragha Healer',
          respawnName: 'Gloom Pillars',
          timeSlot: '17:00h – 19:15h',
        });

        await repairBatch.commit();
        totalFixed += 2;
      }
      sessionStorage.setItem(gloomRaghaKey, '1');
    }
  } catch (raghaSyncErr) {
    console.warn('Notice syncing Gloom Pillars for Ragha Healer:', raghaSyncErr);
  }

  const sessionKey = 'major_legacy_sanitized_v2';
  try {
    if (sessionStorage.getItem(sessionKey) === '1') {
      return totalFixed;
    }

    const doneMarkerRef = doc(db, 'settings', 'legacy_sanitization_v2');
    const doneMarkerSnap = await getDoc(doneMarkerRef);
    if (doneMarkerSnap.exists()) {
      sessionStorage.setItem(sessionKey, '1');
      return totalFixed;
    }

    const snap = await getDocs(collection(db, 'reservations'));
    let cleanedCount = 0;
    const batch = writeBatch(db);

    for (const d of snap.docs) {
      const data = d.data() as Record<string, unknown>;
      if (data.charName || data.partyMembers || data.notes || data.userRank) {
        // Ensure reservation_details has the legacy data
        const detailRef = doc(db, 'reservation_details', d.id);
        const detailData = {
          id: d.id,
          charName: (data.charName as string) || '',
          userUid: (data.userUid as string) || '',
          userRank: (data.userRank as string) || 'Member',
          partyMembers: (data.partyMembers as string) || '',
          notes: (data.notes as string) || '',
          createdAt: (data.reservedAt as string) || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        batch.set(detailRef, cleanData(detailData), { merge: true });

        // Strip sensitive fields from public reservation document
        batch.update(d.ref, {
          charName: deleteField(),
          partyMembers: deleteField(),
          notes: deleteField(),
          userRank: deleteField(),
        });
        cleanedCount++;
      }
    }

    if (cleanedCount > 0) {
      await batch.commit();
      console.info(`Sanitized and isolated ${cleanedCount} legacy reservation(s) into private details.`);
    }

    // One-time cleanup for Forgotten Crypt migration to Especiais (19:30–22:00 Prezord, 22:00+ free)
    const migrationRef = doc(db, 'settings', 'forgotten_crypt_special_v1');
    const migrationSnap = await getDoc(migrationRef);
    if (!migrationSnap.exists()) {
      const cleanupBatch = writeBatch(db);
      let removedCount = 0;

      for (const d of snap.docs) {
        const data = d.data() as Record<string, unknown>;
        const respawnName = String(data.respawnName || '').replace(/^[A-Z0-9]+\s*—\s*/, '').trim().toLowerCase();
        const timeSlot = String(data.timeSlot || '');
        const slotType = String(data.slotType || '');
        const range = parseSlotRange(timeSlot);

        const isLegacyPrezord = d.id.startsWith('fixed-ab1-prezord');
        const isLegacyForgottenCrypt =
          respawnName === 'forgotten crypt' &&
          (slotType === 'normal' || timeSlot.includes('20:40') || range.start >= 1320);

        if (isLegacyPrezord || isLegacyForgottenCrypt) {
          cleanupBatch.delete(d.ref);
          cleanupBatch.delete(doc(db, 'reservation_details', d.id));
          removedCount++;
        }
      }

      cleanupBatch.set(migrationRef, {
        migratedAt: new Date().toISOString(),
        removedCount,
      });
      await cleanupBatch.commit();
      if (removedCount > 0) {
        console.info(`Cleaned ${removedCount} legacy Forgotten Crypt reservation(s).`);
      }
    }

    // One-time cleanup for Gloom Pillars Xbloodyx Sat/Sun change (19:15–22:30 -> 21:00–23:00)
    const gloomMigrationRef = doc(db, 'settings', 'gloom_pillars_xbloodyx_v1');
    const gloomMigrationSnap = await getDoc(gloomMigrationRef);
    if (!gloomMigrationSnap.exists()) {
      const detailsSnap = await getDocs(collection(db, 'reservation_details'));
      const detailsCharMap = new Map<string, string>();
      detailsSnap.docs.forEach(detailDoc => {
        const dData = detailDoc.data() as Record<string, unknown>;
        if (dData.charName) {
          detailsCharMap.set(detailDoc.id, String(dData.charName));
        }
      });

      const gloomBatch = writeBatch(db);
      let gloomRemovedCount = 0;

      for (const d of snap.docs) {
        const data = d.data() as Record<string, unknown>;
        const respawnName = String(data.respawnName || '').replace(/^[A-Z0-9]+\s*—\s*/, '').trim().toLowerCase();
        const day = String(data.day || '');
        const timeSlot = String(data.timeSlot || '');
        const charName = (detailsCharMap.get(d.id) || String(data.charName || '')).trim().toLowerCase();

        const isXbloodyx =
          charName === 'xbloodyx' ||
          d.id.toLowerCase().includes('xbloodyx') ||
          String(data.userUid || '') === 'fixed-xbloodyx';

        const isWeekendGloomOldSlot =
          respawnName === 'gloom pillars' &&
          (day === 'saturday' || day === 'sunday') &&
          isXbloodyx &&
          (timeSlot.includes('19:15') ||
            ((d.id === 'fixed-b3-xbloodyx1-sat-1' || d.id === 'fixed-b3-xbloodyx1-sun-1') &&
              !timeSlot.includes('21:00')));

        if (isWeekendGloomOldSlot) {
          gloomBatch.delete(d.ref);
          gloomBatch.delete(doc(db, 'reservation_details', d.id));
          gloomRemovedCount++;
        }
      }

      gloomBatch.set(gloomMigrationRef, {
        migratedAt: new Date().toISOString(),
        removedCount: gloomRemovedCount,
      });
      await gloomBatch.commit();
      if (gloomRemovedCount > 0) {
        console.info(`Cleaned ${gloomRemovedCount} legacy Gloom Pillars Xbloodyx reservation(s).`);
      }
    }

    // Backfill claimReservationId on any existing released_respawns docs so members can claim them atomically
    const releasedSnap = await getDocs(collection(db, 'released_respawns'));
    const releasedToPatch = releasedSnap.docs.filter(d => !d.data().claimReservationId);
    if (releasedToPatch.length > 0) {
      const relBatch = writeBatch(db);
      releasedToPatch.forEach(d => {
        const rd = d.data() as Partial<ReleasedRespawn>;
        if (rd.day && rd.respawnName && rd.timeSlot) {
          const claimReservationId = `${rd.day}_${rd.respawnName.replace(/[^a-zA-Z0-9]/g, '-')}_${rd.timeSlot.replace(/[^a-zA-Z0-9]/g, '-')}`;
          relBatch.update(d.ref, { claimReservationId });
        }
      });
      await relBatch.commit();
    }

    // Backfill sharedViewerUids, partyMemberUids, and isPublicVisibility on existing reservation_details
    const [allDetailsSnap, dirSnap] = await Promise.all([
      getDocs(collection(db, 'reservation_details')),
      getDocs(collection(db, 'member_directory')),
    ]);
    const dirShareMap = new Map<string, string[]>();
    dirSnap.docs.forEach(d => {
      const dd = d.data() as Partial<MemberDirectoryProfile>;
      if (Array.isArray(dd.sharedWith)) {
        dirShareMap.set(d.id, dd.sharedWith);
      }
    });
    const detailsToPatch = allDetailsSnap.docs.filter(d => {
      const data = d.data() as Record<string, unknown>;
      return (
        data.sharedViewerUids === undefined ||
        data.partyMemberUids === undefined ||
        data.isPublicVisibility === undefined
      );
    });
    if (detailsToPatch.length > 0) {
      for (let i = 0; i < detailsToPatch.length; i += 200) {
        const patchBatch = writeBatch(db);
        detailsToPatch.slice(i, i + 200).forEach(d => {
          const data = d.data() as Partial<ReservationDetails>;
          const ownerShared = data.userUid ? (dirShareMap.get(data.userUid) || []) : [];
          patchBatch.update(d.ref, {
            sharedViewerUids: data.sharedViewerUids ?? ownerShared,
            partyMemberUids: data.partyMemberUids ?? [],
            isPublicVisibility: data.isPublicVisibility ?? false,
          });
        });
        await patchBatch.commit();
      }
    }

    await setDoc(doneMarkerRef, {
      completedAt: new Date().toISOString(),
      cleanedCount,
    });
    sessionStorage.setItem(sessionKey, '1');

    return totalFixed + cleanedCount;
  } catch (err) {
    console.warn('Legacy reservations sanitization notice:', err);
    return totalFixed;
  }
}

// ---- DOUBLE XP & EXPERIENCE TRACKING ----
export async function getDoubleXpSettings(): Promise<DoubleXpSettings | null> {
  const path = 'settings/double_xp';
  try {
    const snap = await getDoc(doc(db, 'settings', 'double_xp'));
    if (snap.exists()) {
      return snap.data() as DoubleXpSettings;
    }
    return null;
  } catch (err) {
    console.warn('Get double xp settings error:', err);
    return null;
  }
}

export async function saveDoubleXpSettings(settings: DoubleXpSettings): Promise<void> {
  const path = 'settings/double_xp';
  try {
    await setDoc(doc(db, 'settings', 'double_xp'), cleanData({
      ...settings,
      updatedAt: new Date().toISOString(),
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
    throw err;
  }
}

export async function getDoubleXpRecord(uid: string): Promise<DoubleXpRecord | null> {
  const path = `double_xp_records/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'double_xp_records', uid));
    if (snap.exists()) {
      return snap.data() as DoubleXpRecord;
    }
    return null;
  } catch (err) {
    console.warn('Get double xp record error:', err);
    return null;
  }
}

export async function getAllDoubleXpRecords(): Promise<DoubleXpRecord[]> {
  const path = 'double_xp_records';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs.map(d => d.data() as DoubleXpRecord);
  } catch (err) {
    console.warn('Get all double xp records error:', err);
    return [];
  }
}

export async function saveDoubleXpRecord(record: DoubleXpRecord): Promise<void> {
  const path = `double_xp_records/${record.uid}`;
  try {
    await setDoc(doc(db, 'double_xp_records', record.uid), cleanData({
      ...record,
      lastCapturedAt: new Date().toISOString(),
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
    throw err;
  }
}

export async function getSystemStatus(): Promise<{ lastAutoSyncDate?: string } | null> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'system_status'));
    if (snap.exists()) {
      return snap.data() as { lastAutoSyncDate?: string };
    }
    return null;
  } catch (err) {
    console.warn('Get system status error:', err);
    return null;
  }
}

export async function updateSystemStatus(status: { lastAutoSyncDate: string }): Promise<void> {
  try {
    await setDoc(doc(db, 'settings', 'system_status'), cleanData({
      ...status,
      updatedAt: new Date().toISOString(),
    }));
  } catch (err) {
    console.warn('Update system status error:', err);
  }
}

// ---- HIDDEN DAYS VISIBILITY (ADMIN) ----
const VALID_HUNT_DAYS: HuntDay[] = ['wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

function sanitizeHiddenDays(raw: unknown): HuntDay[] {
  if (!Array.isArray(raw)) return [];
  const unique = Array.from(
    new Set(raw.filter((d): d is HuntDay => typeof d === 'string' && VALID_HUNT_DAYS.includes(d as HuntDay)))
  );
  // Always keep at least 1 day visible
  if (unique.length >= VALID_HUNT_DAYS.length) {
    return unique.slice(0, VALID_HUNT_DAYS.length - 1);
  }
  return unique;
}

export function subscribeToHiddenDays(
  callback: (hiddenDays: HuntDay[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = 'settings/schedule_visibility';
  return onSnapshot(
    doc(db, 'settings', 'schedule_visibility'),
    snapshot => {
      if (!snapshot.exists()) {
        callback([]);
        return;
      }
      const data = snapshot.data() as { hiddenDays?: unknown };
      callback(sanitizeHiddenDays(data?.hiddenDays));
    },
    error => {
      if (onError) onError(error);
      console.warn(`Hidden days subscription error (${path}):`, error);
    }
  );
}

export async function saveHiddenDays(hiddenDays: HuntDay[], updatedBy?: string): Promise<void> {
  const unique = Array.from(
    new Set(hiddenDays.filter((d): d is HuntDay => VALID_HUNT_DAYS.includes(d)))
  );
  if (unique.length >= VALID_HUNT_DAYS.length) {
    throw new Error('Pelo menos 1 dia deve permanecer visível no aplicativo.');
  }

  const path = 'settings/schedule_visibility';
  try {
    await setDoc(
      doc(db, 'settings', 'schedule_visibility'),
      cleanData({
        hiddenDays: unique,
        updatedBy: updatedBy || 'admin',
        updatedAt: new Date().toISOString(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    throw error;
  }
}

// ---- OPEN EVENT BOOKING MODE (ADMIN TOGGLE + DAILY QUOTA SYNC) ----
export function subscribeToOpenEventBooking(
  callback: (settings: OpenEventBookingSettings) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = 'settings/open_event_booking';
  return onSnapshot(
    doc(db, 'settings', 'open_event_booking'),
    snapshot => {
      if (!snapshot.exists()) {
        callback({ enabled: false, maxSlotsPerDay: OPEN_EVENT_MAX_SLOTS_PER_DAY });
        return;
      }
      const data = snapshot.data() as Partial<OpenEventBookingSettings>;
      callback({
        enabled: Boolean(data?.enabled),
        maxSlotsPerDay:
          typeof data?.maxSlotsPerDay === 'number' && data.maxSlotsPerDay >= 1
            ? data.maxSlotsPerDay
            : OPEN_EVENT_MAX_SLOTS_PER_DAY,
        updatedBy: data?.updatedBy,
        updatedAt: data?.updatedAt,
      });
    },
    error => {
      if (onError) onError(error);
      console.warn(`Open event booking subscription error (${path}):`, error);
    }
  );
}

export async function syncAllUserDailyQuotas(
  reservationsList: Reservation[],
  usersList: UserProfile[]
): Promise<number> {
  const nowIso = new Date().toISOString();
  const userByChar = new Map<string, UserProfile>();
  usersList.forEach(u => {
    if (u.charName && u.uid) {
      userByChar.set(u.charName.trim().toLowerCase(), u);
      userByChar.set(getCanonicalPlayerName(u.charName).toLowerCase(), u);
    }
  });

  const quotaMap = new Map<string, { userUid: string; day: HuntDay; slotIds: Set<string> }>();

  reservationsList.forEach(r => {
    if (!r.id || !r.day || !VALID_HUNT_DAYS.includes(r.day)) return;
    let resolvedUid = r.userUid;
    if (!resolvedUid || resolvedUid.startsWith('fixed-')) {
      const cleanName = (r.charName || '').trim().toLowerCase();
      const canonicalName = r.charName ? getCanonicalPlayerName(r.charName).toLowerCase() : '';
      const matched =
        (cleanName ? userByChar.get(cleanName) : undefined) ||
        (canonicalName ? userByChar.get(canonicalName) : undefined);
      if (matched?.uid) {
        resolvedUid = matched.uid;
      }
    }
    if (!resolvedUid || resolvedUid.startsWith('fixed-')) return;

    const quotaId = getDailyQuotaDocId(resolvedUid, r.day);
    if (!quotaMap.has(quotaId)) {
      quotaMap.set(quotaId, { userUid: resolvedUid, day: r.day, slotIds: new Set() });
    }
    quotaMap.get(quotaId)!.slotIds.add(r.id);
  });

  const existingSnap = await getDocs(collection(db, 'user_daily_quotas'));
  const ops: Array<{ type: 'set' | 'delete'; ref: ReturnType<typeof doc>; data?: Record<string, unknown> }> = [];

  existingSnap.docs.forEach(d => {
    if (!quotaMap.has(d.id)) {
      ops.push({ type: 'delete', ref: d.ref });
    }
  });

  quotaMap.forEach((entry, quotaId) => {
    ops.push({
      type: 'set',
      ref: doc(db, 'user_daily_quotas', quotaId),
      data: {
        id: quotaId,
        userUid: entry.userUid,
        day: entry.day,
        slotIds: Array.from(entry.slotIds),
        updatedAt: nowIso,
      },
    });
  });

  const chunkSize = 200;
  for (let i = 0; i < ops.length; i += chunkSize) {
    const batch = writeBatch(db);
    ops.slice(i, i + chunkSize).forEach(op => {
      if (op.type === 'delete') {
        batch.delete(op.ref);
      } else if (op.data) {
        batch.set(op.ref, op.data);
      }
    });
    await batch.commit();
  }

  return quotaMap.size;
}

export async function setOpenEventBookingMode(
  enabled: boolean,
  reservationsList: Reservation[],
  usersList: UserProfile[],
  updatedBy?: string
): Promise<void> {
  const path = 'settings/open_event_booking';
  try {
    if (enabled) {
      await syncAllUserDailyQuotas(reservationsList, usersList);
    }
    await setDoc(
      doc(db, 'settings', 'open_event_booking'),
      cleanData({
        enabled,
        maxSlotsPerDay: OPEN_EVENT_MAX_SLOTS_PER_DAY,
        updatedBy: (updatedBy || 'admin').slice(0, 120),
        updatedAt: new Date().toISOString(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    throw error;
  }
}

// ---- CUSTOM RESPAWNS ----
export async function getCustomRespawns(): Promise<CustomRespawn[]> {
  const path = 'custom_respawns';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs.map(d => ({ id: d.id, ...(d.data() as Omit<CustomRespawn, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function addCustomRespawn(name: string, type: 'normal' | '3h', addedBy: string): Promise<void> {
  const cleanName = name.trim();
  if (!cleanName) return;
  const id = cleanName.toLowerCase().replace(/[^a-z0-9]/g, '-');
  const path = `custom_respawns/${id}`;
  try {
    await setDoc(doc(db, 'custom_respawns', id), {
      name: cleanName,
      type,
      addedBy,
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeCustomRespawn(id: string): Promise<void> {
  const path = `custom_respawns/${id}`;
  try {
    await deleteDoc(doc(db, 'custom_respawns', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeToCustomRespawns(
  callback: (list: CustomRespawn[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = 'custom_respawns';
  return onSnapshot(
    collection(db, path),
    snapshot => {
      const list = snapshot.docs.map(d => ({ id: d.id, ...(d.data() as Omit<CustomRespawn, 'id'>) }));
      callback(list);
    },
    error => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

// ---- RELEASED RESPAWNS ----
export async function getReleasedRespawns(): Promise<ReleasedRespawn[]> {
  const path = 'released_respawns';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs.map(d => ({ id: d.id, ...(d.data() as Omit<ReleasedRespawn, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function addReleasedRespawn(data: Omit<ReleasedRespawn, 'id'>): Promise<void> {
  const claimReservationId =
    data.claimReservationId ||
    `${data.day}_${data.respawnName.replace(/[^a-zA-Z0-9]/g, '-')}_${data.timeSlot.replace(/[^a-zA-Z0-9]/g, '-')}`;
  const id = claimReservationId.slice(0, 128);
  const path = `released_respawns/${id}`;
  try {
    await setDoc(doc(db, 'released_respawns', id), cleanData({
      ...data,
      id,
      claimReservationId: id,
    } as unknown as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function claimReleasedRespawn(
  releasedItem: ReleasedRespawn,
  reservation: Reservation,
  options?: { enforceDailyQuota?: boolean; isUnlimitedBooker?: boolean }
): Promise<void> {
  const path = `released_respawns/${releasedItem.id}`;
  const targetReservationId = releasedItem.claimReservationId || reservation.id;
  try {
    const sharedViewerUids = sanitizeUidList(
      reservation.sharedViewerUids ?? (await resolveOwnerSharedWith(reservation.userUid)),
      reservation.userUid
    );
    const partyMemberUids = sanitizeUidList(reservation.partyMemberUids, reservation.userUid);
    const batch = writeBatch(db);
    const nowIso = new Date().toISOString();

    if (
      options?.enforceDailyQuota &&
      reservation.userUid &&
      !reservation.userUid.startsWith('fixed-')
    ) {
      const quotaId = getDailyQuotaDocId(reservation.userUid, reservation.day);
      const quotaRef = doc(db, 'user_daily_quotas', quotaId);
      const quotaSnap = await getDoc(quotaRef);
      const existingSlotIds = quotaSnap.exists() && Array.isArray(quotaSnap.data()?.slotIds)
        ? (quotaSnap.data().slotIds as string[])
        : [];

      if (
        !options?.isUnlimitedBooker &&
        !existingSlotIds.includes(targetReservationId) &&
        existingSlotIds.length >= OPEN_EVENT_MAX_SLOTS_PER_DAY
      ) {
        throw new Error(
          `Limite diário de ${OPEN_EVENT_MAX_SLOTS_PER_DAY} respawns atingido para este dia (incluindo planilhados/fixos).`
        );
      }

      if (!quotaSnap.exists()) {
        batch.set(quotaRef, {
          id: quotaId,
          userUid: reservation.userUid,
          day: reservation.day,
          slotIds: [targetReservationId],
          updatedAt: nowIso,
        });
      } else if (!existingSlotIds.includes(targetReservationId)) {
        batch.update(quotaRef, {
          slotIds: [...existingSlotIds, targetReservationId],
          lastReleasedSlotId: deleteField(),
          updatedAt: nowIso,
        });
      }
    }

    const publicSlot: Record<string, unknown> = {
      id: targetReservationId,
      day: reservation.day,
      slotType: reservation.slotType,
      timeSlot: reservation.timeSlot,
      respawnName: reservation.respawnName,
      userUid: reservation.userUid,
      isOccupied: true,
      isPublicVisibility: false,
      partyMemberUids,
      reservedAt: reservation.reservedAt || nowIso,
      releasedRespawnId: releasedItem.id,
    };

    const privateDetails: Record<string, unknown> = {
      id: targetReservationId,
      charName: reservation.charName || '',
      userUid: reservation.userUid,
      userRank: reservation.userRank || 'Member',
      partyMembers: reservation.partyMembers || '',
      partyMemberUids,
      sharedViewerUids,
      isPublicVisibility: false,
      notes: reservation.notes || '',
      createdAt: reservation.reservedAt || nowIso,
      updatedAt: nowIso,
      releasedRespawnId: releasedItem.id,
    };

    batch.delete(doc(db, 'released_respawns', releasedItem.id));
    batch.set(doc(db, 'reservations', targetReservationId), cleanData(publicSlot));
    batch.set(doc(db, 'reservation_details', targetReservationId), cleanData(privateDetails));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    throw error;
  }
}

export async function deleteReleasedRespawn(releasedId: string): Promise<void> {
  const path = `released_respawns/${releasedId}`;
  try {
    await deleteDoc(doc(db, 'released_respawns', releasedId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeToReleasedRespawns(
  callback: (list: ReleasedRespawn[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = 'released_respawns';
  return onSnapshot(
    collection(db, path),
    snapshot => {
      const list = snapshot.docs.map(d => ({ id: d.id, ...(d.data() as Omit<ReleasedRespawn, 'id'>) }));
      callback(list);
    },
    error => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

// ---- QUERO HUNT! (LFG POSTS) ----
export async function getLfgPosts(): Promise<LfgPost[]> {
  const path = 'lfg_posts';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs.map(d => ({ id: d.id, ...(d.data() as Omit<LfgPost, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function saveLfgPost(post: LfgPost): Promise<void> {
  const path = `lfg_posts/${post.id}`;
  try {
    const payload = cleanData({
      ...post,
      updatedAt: new Date().toISOString(),
    } as unknown as Record<string, unknown>);
    await setDoc(doc(db, 'lfg_posts', post.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    throw error;
  }
}

export async function deleteLfgPost(postId: string): Promise<void> {
  const path = `lfg_posts/${postId}`;
  try {
    await deleteDoc(doc(db, 'lfg_posts', postId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
    throw error;
  }
}

export function subscribeToLfgPosts(
  callback: (list: LfgPost[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = 'lfg_posts';
  return onSnapshot(
    collection(db, path),
    snapshot => {
      const list = snapshot.docs.map(d => ({ id: d.id, ...(d.data() as Omit<LfgPost, 'id'>) }));
      // Sort by newest updated
      list.sort((a, b) => new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime());
      callback(list);
    },
    error => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

// ---- ADMIN SPECIAL RESPAWNS BACKUPS ----
export function isSpecialReservation(r: Pick<Reservation, 'slotType' | 'respawnName'>): boolean {
  if (r.slotType === 'planilhados' || r.slotType === '3h') return true;
  const cleanName = (r.respawnName || '')
    .replace(/^[A-Z0-9]+\s*—\s*/i, '')
    .replace(/[()]/g, '')
    .trim()
    .toLowerCase();
  const specialSet = new Set(
    [...PLANILHADOS_RESPAWNS, ...THREE_HOUR_RESPAWNS].map(n => n.trim().toLowerCase())
  );
  return specialSet.has(cleanName);
}

export async function saveSpecialRespawnsBackup(
  backup: Omit<SpecialRespawnsBackup, 'id'>
): Promise<SpecialRespawnsBackup> {
  const id = `backup-${Date.now()}`;
  const path = `admin_backups/${id}`;
  try {
    const cleanedReservations = backup.reservations.map(r =>
      cleanData(r as unknown as Record<string, unknown>)
    );
    const cleanedCustomRespawns = (backup.slotsConfig?.customSpecialRespawns || []).map(c =>
      cleanData(c as unknown as Record<string, unknown>)
    );

    const payload = cleanData({
      id,
      name: backup.name,
      createdAt: backup.createdAt || new Date().toISOString(),
      createdBy: backup.createdBy,
      specialCount: backup.specialCount,
      respawnsCount: backup.respawnsCount,
      reservations: cleanedReservations,
      slotsConfig: backup.slotsConfig
        ? {
            baseSlotsMap: backup.slotsConfig.baseSlotsMap,
            slotsByDay: backup.slotsConfig.slotsByDay || {},
            customSpecialRespawns: cleanedCustomRespawns,
          }
        : undefined,
    } as unknown as Record<string, unknown>);

    await setDoc(doc(db, 'admin_backups', id), payload);
    return {
      ...backup,
      id,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    throw error;
  }
}

export function subscribeToSpecialRespawnsBackups(
  callback: (list: SpecialRespawnsBackup[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = 'admin_backups';
  return onSnapshot(
    collection(db, path),
    snapshot => {
      const list = snapshot.docs.map(d => ({
        id: d.id,
        ...(d.data() as Omit<SpecialRespawnsBackup, 'id'>),
      }));
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      callback(list);
    },
    error => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function deleteSpecialRespawnsBackup(backupId: string): Promise<void> {
  const path = `admin_backups/${backupId}`;
  try {
    await deleteDoc(doc(db, 'admin_backups', backupId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
    throw error;
  }
}

export async function restoreSpecialRespawnsBackup(
  reservationsToRestore: Reservation[],
  customSpecialRespawns?: CustomRespawn[]
): Promise<number> {
  const path = 'reservations';
  try {
    // 1. Fetch existing reservations and delete all special ones (leave normal 2h20m reservations untouched)
    const snap = await getDocs(collection(db, 'reservations'));
    const existingSpecialDocs = snap.docs.filter(d => {
      const data = d.data() as Partial<Reservation>;
      return isSpecialReservation({
        slotType: (data.slotType as Reservation['slotType']) || 'normal',
        respawnName: String(data.respawnName || ''),
      });
    });

    const deleteChunkSize = 180;
    for (let i = 0; i < existingSpecialDocs.length; i += deleteChunkSize) {
      const chunk = existingSpecialDocs.slice(i, i + deleteChunkSize);
      const batch = writeBatch(db);
      chunk.forEach(docSnap => {
        batch.delete(docSnap.ref);
        batch.delete(doc(db, 'reservation_details', docSnap.id));
      });
      await batch.commit();
    }

    // 2. Resolve registered user UIDs by character name so restored reservations immediately bind to real accounts
    const memberSnap = await getDocs(collection(db, 'member_directory'));
    const userByChar = new Map<string, { uid: string; rank?: Reservation['userRank']; sharedWith?: string[] }>();
    memberSnap.docs.forEach(d => {
      const data = d.data() as Partial<MemberDirectoryProfile>;
      if (data.charName) {
        const entry = {
          uid: data.uid || d.id,
          rank: data.rank,
          sharedWith: Array.isArray(data.sharedWith) ? data.sharedWith : [],
        };
        userByChar.set(data.charName.trim().toLowerCase(), entry);
        userByChar.set(getCanonicalPlayerName(data.charName).toLowerCase(), entry);
      }
    });

    // 3. Restore backed-up special reservations split cleanly into zero-knowledge public/private collections
    const validReservations = reservationsToRestore.filter(
      r => r && r.id && r.day && r.respawnName && r.timeSlot
    );

    const writeChunkSize = 180;
    for (let i = 0; i < validReservations.length; i += writeChunkSize) {
      const chunk = validReservations.slice(i, i + writeChunkSize);
      const batch = writeBatch(db);

      chunk.forEach(r => {
        const cleanChar = (r.charName || '').trim().toLowerCase();
        const canonicalChar = getCanonicalPlayerName(r.charName || '').toLowerCase();
        const matchedMember = userByChar.get(cleanChar) || userByChar.get(canonicalChar);
        const resolvedUid =
          matchedMember?.uid ||
          r.userUid ||
          `fixed-${(r.charName || 'player').toLowerCase().replace(/[^a-z0-9]/g, '')}`;

        const partyMembersText = typeof r.partyMembers === 'string' ? r.partyMembers.trim() : '';
        const currentPartyUids = partyMembersText ? sanitizeUidList(r.partyMemberUids, resolvedUid) : [];
        const currentSharedUids = sanitizeUidList(matchedMember?.sharedWith, resolvedUid);

        const publicSlot: Record<string, unknown> = {
          id: r.id,
          day: r.day,
          slotType: r.slotType || 'planilhados',
          timeSlot: r.timeSlot,
          respawnName: r.respawnName,
          userUid: resolvedUid,
          isOccupied: true,
          isPublicVisibility: false,
          partyMemberUids: currentPartyUids,
          reservedAt: r.reservedAt || new Date().toISOString(),
        };

        const privateDetails: Record<string, unknown> = {
          id: r.id,
          charName: r.charName || '',
          userUid: resolvedUid,
          userRank: matchedMember?.rank || r.userRank || 'Member',
          partyMembers: r.partyMembers || '',
          partyMemberUids: currentPartyUids,
          sharedViewerUids: currentSharedUids,
          isPublicVisibility: false,
          notes: r.notes || '',
          createdAt: r.reservedAt || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        batch.set(doc(db, 'reservations', r.id), cleanData(publicSlot));
        batch.set(doc(db, 'reservation_details', r.id), cleanData(privateDetails));
      });

      await batch.commit();
    }

    // 3. Restore any missing custom 3h special respawns included in the backup
    if (customSpecialRespawns && customSpecialRespawns.length > 0) {
      const customSnap = await getDocs(collection(db, 'custom_respawns'));
      const existingCustomIds = new Set(customSnap.docs.map(d => d.id));
      const customBatch = writeBatch(db);
      let hasCustomWrites = false;

      customSpecialRespawns.forEach(c => {
        if (c.id && c.name && !existingCustomIds.has(c.id)) {
          customBatch.set(doc(db, 'custom_respawns', c.id), cleanData({
            name: c.name,
            type: c.type || '3h',
            addedBy: c.addedBy || 'backup-restore',
            createdAt: c.createdAt || new Date().toISOString(),
          }));
          hasCustomWrites = true;
        }
      });

      if (hasCustomWrites) {
        await customBatch.commit();
      }
    }

    // 4. Clear deleted fixed schedule overrides when restoring special respawns backup
    await setDoc(
      doc(db, 'settings', 'deleted_fixed_reservations'),
      { ids: [], updatedAt: new Date().toISOString() },
      { merge: true }
    );

    return validReservations.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    throw error;
  }
}

// Reconcile existing Firestore fixed-* reservations so they carry the player's real Firebase UID
export async function reconcileFixedReservationsWithUsers(
  reservationsList: Reservation[],
  usersList: UserProfile[]
): Promise<number> {
  if (!reservationsList.length || !usersList.length) return 0;

  const userByChar = new Map<string, UserProfile>();
  usersList.forEach(u => {
    if (u.charName && u.uid) {
      userByChar.set(u.charName.trim().toLowerCase(), u);
      userByChar.set(getCanonicalPlayerName(u.charName).toLowerCase(), u);
    }
  });

  const candidates = reservationsList.filter(r => {
    if (!r.id || !r.userUid?.startsWith('fixed-') || !r.charName) return false;
    const c = r.charName.trim().toLowerCase();
    const canon = getCanonicalPlayerName(r.charName).toLowerCase();
    return Boolean(userByChar.get(c) || userByChar.get(canon));
  });

  if (candidates.length === 0) return 0;

  let updated = 0;
  for (const r of candidates) {
    try {
      const charName = (r.charName || '').trim();
      if (!charName) continue;
      const matched =
        userByChar.get(charName.toLowerCase()) ||
        userByChar.get(getCanonicalPlayerName(charName).toLowerCase());
      if (!matched) continue;

      const [slotSnap, detailSnap] = await Promise.all([
        getDoc(doc(db, 'reservations', r.id)),
        getDoc(doc(db, 'reservation_details', r.id)),
      ]);

      if (!slotSnap.exists() && !detailSnap.exists()) continue;

      const batch = writeBatch(db);
      if (slotSnap.exists() && slotSnap.data()?.userUid !== matched.uid) {
        batch.update(doc(db, 'reservations', r.id), { userUid: matched.uid });
      }
      if (detailSnap.exists()) {
        batch.update(doc(db, 'reservation_details', r.id), {
          userUid: matched.uid,
          userRank: matched.rank || r.userRank || 'Member',
          sharedViewerUids: sanitizeUidList(matched.sharedWith, matched.uid),
          isPublicVisibility: false,
          updatedAt: new Date().toISOString(),
        });
      }
      if (r.day && VALID_HUNT_DAYS.includes(r.day)) {
        const quotaId = getDailyQuotaDocId(matched.uid, r.day);
        const quotaRef = doc(db, 'user_daily_quotas', quotaId);
        const quotaSnap = await getDoc(quotaRef);
        const nowIso = new Date().toISOString();
        if (!quotaSnap.exists()) {
          batch.set(quotaRef, {
            id: quotaId,
            userUid: matched.uid,
            day: r.day,
            slotIds: [r.id],
            updatedAt: nowIso,
          });
        } else {
          const prevIds = Array.isArray(quotaSnap.data()?.slotIds)
            ? (quotaSnap.data().slotIds as string[])
            : [];
          if (!prevIds.includes(r.id)) {
            batch.update(quotaRef, {
              slotIds: [...prevIds, r.id],
              lastReleasedSlotId: deleteField(),
              updatedAt: nowIso,
            });
          }
        }
      }
      await batch.commit();
      updated += 1;
    } catch {
      // ignore individual doc errors
    }
  }

  return updated;
}

// Audit and enforce strict reservation visibility parity across users, member_directory, reservations, and reservation_details
export async function auditAndSyncVisibilityPrivacy(): Promise<number> {
  const [usersSnap, dirSnap, slotsSnap, detailsSnap] = await Promise.all([
    getDocs(collection(db, 'users')),
    getDocs(collection(db, 'member_directory')),
    getDocs(collection(db, 'reservations')),
    getDocs(collection(db, 'reservation_details')),
  ]);

  const nowIso = new Date().toISOString();
  const authoritativeSharedByUid = new Map<string, string[]>();
  const validUserUids = new Set<string>();

  usersSnap.docs.forEach(d => {
    const data = d.data() as Partial<UserProfile>;
    validUserUids.add(d.id);
    authoritativeSharedByUid.set(d.id, sanitizeUidList(data.sharedWith, d.id));
  });

  const ops: Array<{ ref: ReturnType<typeof doc>; data: Record<string, unknown> }> = [];

  // 1. Sync member_directory.sharedWith strictly with users.sharedWith
  dirSnap.docs.forEach(d => {
    if (!validUserUids.has(d.id)) return;
    const expectedShared = authoritativeSharedByUid.get(d.id) || [];
    const currentShared = sanitizeUidList(d.data()?.sharedWith, d.id);
    if (JSON.stringify(currentShared) !== JSON.stringify(expectedShared)) {
      ops.push({
        ref: d.ref,
        data: { sharedWith: expectedShared, updatedAt: nowIso },
      });
    }
  });

  // 2. Clean reservation_details: enforce authoritative sharedViewerUids & disable isPublicVisibility bypass
  const detailPartyMap = new Map<string, { partyMemberUids: string[]; partyMembers: string }>();
  detailsSnap.docs.forEach(d => {
    const data = d.data() as Record<string, unknown>;
    const ownerUid = typeof data.userUid === 'string' ? data.userUid : '';
    const expectedShared =
      ownerUid && validUserUids.has(ownerUid) ? authoritativeSharedByUid.get(ownerUid) || [] : [];
    const currentShared = Array.isArray(data.sharedViewerUids) ? data.sharedViewerUids : undefined;

    const rawPartyUids = sanitizeUidList(data.partyMemberUids, ownerUid).filter(uid =>
      validUserUids.has(uid)
    );
    const partyMembersText = typeof data.partyMembers === 'string' ? data.partyMembers.trim() : '';
    const cleanPartyUids = partyMembersText ? rawPartyUids : [];
    detailPartyMap.set(d.id, { partyMemberUids: cleanPartyUids, partyMembers: partyMembersText });

    const needsDetailFix =
      data.isPublicVisibility === true ||
      data.isPublicVisibility === undefined ||
      JSON.stringify(currentShared ?? []) !== JSON.stringify(expectedShared) ||
      JSON.stringify(Array.isArray(data.partyMemberUids) ? data.partyMemberUids : []) !==
        JSON.stringify(cleanPartyUids);

    if (needsDetailFix) {
      ops.push({
        ref: d.ref,
        data: {
          sharedViewerUids: expectedShared,
          partyMemberUids: cleanPartyUids,
          isPublicVisibility: false,
          updatedAt: nowIso,
        },
      });
    }
  });

  // 3. Clean slots: remove legacy PII and disable isPublicVisibility bypass
  slotsSnap.docs.forEach(d => {
    const data = d.data() as Record<string, unknown>;
    const detailParty = detailPartyMap.get(d.id);
    const expectedParty = detailParty
      ? detailParty.partyMemberUids
      : sanitizeUidList(data.partyMemberUids, typeof data.userUid === 'string' ? data.userUid : '');

    const hasLegacyFields =
      data.charName !== undefined ||
      data.partyMembers !== undefined ||
      data.notes !== undefined ||
      data.userRank !== undefined;

    const needsSlotFix =
      hasLegacyFields ||
      data.isPublicVisibility === true ||
      data.isPublicVisibility === undefined ||
      JSON.stringify(Array.isArray(data.partyMemberUids) ? data.partyMemberUids : []) !==
        JSON.stringify(expectedParty);

    if (needsSlotFix) {
      const updatePayload: Record<string, unknown> = {
        isPublicVisibility: false,
        partyMemberUids: expectedParty,
      };
      if (data.charName !== undefined) updatePayload.charName = deleteField();
      if (data.partyMembers !== undefined) updatePayload.partyMembers = deleteField();
      if (data.notes !== undefined) updatePayload.notes = deleteField();
      if (data.userRank !== undefined) updatePayload.userRank = deleteField();
      ops.push({ ref: d.ref, data: updatePayload });
    }
  });

  const chunkSize = 400;
  for (let i = 0; i < ops.length; i += chunkSize) {
    const batch = writeBatch(db);
    ops.slice(i, i + chunkSize).forEach(op => batch.update(op.ref, op.data));
    await batch.commit();
  }

  return ops.length;
}

// Emergency admin reset: revoke all shared visibility and per-slot party lists so ONLY owners & admins can see respawns
export async function resetAllSharedVisibility(): Promise<number> {
  const [usersSnap, dirSnap, slotsSnap, detailsSnap] = await Promise.all([
    getDocs(collection(db, 'users')),
    getDocs(collection(db, 'member_directory')),
    getDocs(collection(db, 'reservations')),
    getDocs(collection(db, 'reservation_details')),
  ]);

  const nowIso = new Date().toISOString();
  const ops: Array<{ ref: ReturnType<typeof doc>; data: Record<string, unknown> }> = [];

  usersSnap.docs.forEach(d => {
    const shared = d.data()?.sharedWith;
    if (Array.isArray(shared) && shared.length > 0) {
      ops.push({ ref: d.ref, data: { sharedWith: [], updatedAt: nowIso } });
    }
  });

  dirSnap.docs.forEach(d => {
    const shared = d.data()?.sharedWith;
    if (Array.isArray(shared) && shared.length > 0) {
      ops.push({ ref: d.ref, data: { sharedWith: [], updatedAt: nowIso } });
    }
  });

  slotsSnap.docs.forEach(d => {
    const data = d.data() as Record<string, unknown>;
    if (
      data.isPublicVisibility === true ||
      (Array.isArray(data.partyMemberUids) && data.partyMemberUids.length > 0)
    ) {
      ops.push({
        ref: d.ref,
        data: { isPublicVisibility: false, partyMemberUids: [] },
      });
    }
  });

  detailsSnap.docs.forEach(d => {
    const data = d.data() as Record<string, unknown>;
    if (
      data.isPublicVisibility === true ||
      (Array.isArray(data.sharedViewerUids) && data.sharedViewerUids.length > 0) ||
      (Array.isArray(data.partyMemberUids) && data.partyMemberUids.length > 0) ||
      (typeof data.partyMembers === 'string' && data.partyMembers.trim().length > 0)
    ) {
      ops.push({
        ref: d.ref,
        data: {
          sharedViewerUids: [],
          partyMemberUids: [],
          partyMembers: '',
          isPublicVisibility: false,
          updatedAt: nowIso,
        },
      });
    }
  });

  const chunkSize = 400;
  for (let i = 0; i < ops.length; i += chunkSize) {
    const batch = writeBatch(db);
    ops.slice(i, i + chunkSize).forEach(op => batch.update(op.ref, op.data));
    await batch.commit();
  }

  return ops.length;
}

// ---- TOP SPONSOR / AD CARDS (8 SLOTS) ----
const VALID_AD_ACCENTS: SponsorAdAccent[] = ['amber', 'blue', 'emerald', 'purple', 'rose'];

export const DEFAULT_SPONSOR_ADS: SponsorAdSlot[] = [
  {
    id: 'ad-1',
    slotNumber: 1,
    status: 'available',
    title: 'Espaço Anúncio #1',
    subtitle: 'Divulgue sua loja, coins, stream ou serviço para a guild',
    badge: 'Disponível',
    ctaLabel: 'Anunciar aqui',
    linkUrl: '',
    imageUrl: '',
    accentColor: 'amber',
  },
  {
    id: 'ad-2',
    slotNumber: 2,
    status: 'available',
    title: 'Espaço Anúncio #2',
    subtitle: 'Destaque sua marca no topo de todas as abas do Major',
    badge: 'Disponível',
    ctaLabel: 'Anunciar aqui',
    linkUrl: '',
    imageUrl: '',
    accentColor: 'blue',
  },
  {
    id: 'ad-3',
    slotNumber: 3,
    status: 'available',
    title: 'Espaço Anúncio #3',
    subtitle: 'Visibilidade garantida para todos os jogadores da Double',
    badge: 'Disponível',
    ctaLabel: 'Anunciar aqui',
    linkUrl: '',
    imageUrl: '',
    accentColor: 'emerald',
  },
  {
    id: 'ad-4',
    slotNumber: 4,
    status: 'available',
    title: 'Espaço Anúncio #4',
    subtitle: 'Fale com a liderança para reservar este espaço',
    badge: 'Disponível',
    ctaLabel: 'Anunciar aqui',
    linkUrl: '',
    imageUrl: '',
    accentColor: 'purple',
  },
  {
    id: 'ad-5',
    slotNumber: 5,
    status: 'available',
    title: 'Espaço Anúncio #5',
    subtitle: 'Divulgue sua loja, coins, stream ou serviço para a guild',
    badge: 'Disponível',
    ctaLabel: 'Anunciar aqui',
    linkUrl: '',
    imageUrl: '',
    accentColor: 'rose',
  },
  {
    id: 'ad-6',
    slotNumber: 6,
    status: 'available',
    title: 'Espaço Anúncio #6',
    subtitle: 'Destaque sua marca no topo de todas as abas do Major',
    badge: 'Disponível',
    ctaLabel: 'Anunciar aqui',
    linkUrl: '',
    imageUrl: '',
    accentColor: 'amber',
  },
  {
    id: 'ad-7',
    slotNumber: 7,
    status: 'available',
    title: 'Espaço Anúncio #7',
    subtitle: 'Visibilidade garantida para todos os jogadores da Double',
    badge: 'Disponível',
    ctaLabel: 'Anunciar aqui',
    linkUrl: '',
    imageUrl: '',
    accentColor: 'blue',
  },
  {
    id: 'ad-8',
    slotNumber: 8,
    status: 'available',
    title: 'Espaço Anúncio #8',
    subtitle: 'Fale com a liderança para reservar este espaço',
    badge: 'Disponível',
    ctaLabel: 'Anunciar aqui',
    linkUrl: '',
    imageUrl: '',
    accentColor: 'emerald',
  },
];

export function sanitizeSafeHttpUrl(raw?: string): string {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim().slice(0, 300);
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function sanitizeSponsorSlots(rawSlots: unknown): SponsorAdSlot[] {
  const inputList = Array.isArray(rawSlots) ? rawSlots : [];
  return DEFAULT_SPONSOR_ADS.map((def, idx) => {
    const candidate = inputList.find(
      item =>
        item &&
        typeof item === 'object' &&
        ((item as { id?: string }).id === def.id ||
          (item as { slotNumber?: number }).slotNumber === def.slotNumber)
    ) || inputList[idx];

    if (!candidate || typeof candidate !== 'object') {
      return def;
    }

    const c = candidate as Partial<SponsorAdSlot>;
    const status = c.status === 'active' ? 'active' : 'available';
    const accentColor = VALID_AD_ACCENTS.includes(c.accentColor as SponsorAdAccent)
      ? (c.accentColor as SponsorAdAccent)
      : def.accentColor;

    const cleanText = (val: unknown, fallback: string, maxLen: number) => {
      if (typeof val !== 'string') return fallback;
      const trimmed = val.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
      return trimmed || fallback;
    };

    return {
      id: def.id,
      slotNumber: def.slotNumber,
      status,
      title: cleanText(c.title, def.title, 50),
      subtitle: cleanText(c.subtitle, def.subtitle, 90),
      badge: cleanText(c.badge, status === 'active' ? 'Patrocinador' : def.badge, 24),
      ctaLabel: cleanText(c.ctaLabel, status === 'active' ? 'Acessar' : def.ctaLabel, 24),
      linkUrl: sanitizeSafeHttpUrl(c.linkUrl),
      imageUrl: sanitizeSafeHttpUrl(c.imageUrl),
      accentColor,
      updatedAt: typeof c.updatedAt === 'string' ? c.updatedAt.slice(0, 64) : undefined,
    };
  });
}

export function subscribeToSponsorAds(
  callback: (slots: SponsorAdSlot[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = 'settings/sponsor_ads';
  return onSnapshot(
    doc(db, 'settings', 'sponsor_ads'),
    snapshot => {
      if (!snapshot.exists()) {
        callback(DEFAULT_SPONSOR_ADS);
        return;
      }
      const data = snapshot.data() as Partial<SponsorAdsSettings>;
      callback(sanitizeSponsorSlots(data?.slots));
    },
    error => {
      if (onError) onError(error);
      console.warn(`Sponsor ads subscription error (${path}):`, error);
      callback(DEFAULT_SPONSOR_ADS);
    }
  );
}

export async function saveSponsorAds(
  slots: SponsorAdSlot[],
  updatedBy?: string
): Promise<void> {
  const path = 'settings/sponsor_ads';
  const nowIso = new Date().toISOString();
  const sanitizedSlots = sanitizeSponsorSlots(slots).map(slot =>
    cleanData({
      ...slot,
      updatedAt: slot.updatedAt || nowIso,
    })
  );

  try {
    await setDoc(
      doc(db, 'settings', 'sponsor_ads'),
      cleanData({
        slots: sanitizedSlots,
        updatedBy: (updatedBy || 'admin').trim().slice(0, 120) || 'admin',
        updatedAt: nowIso,
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    throw error;
  }
}

