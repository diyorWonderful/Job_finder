import fs from 'node:fs';
import path from 'node:path';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

const PROJECT_ID = 'jobfinder-rules-test';
const BUCKET_MS = 600_000;

let testEnv: RulesTestEnvironment;

function currentBucket(): number {
  return Math.floor(Date.now() / BUCKET_MS);
}

function readReqId(staffUid: string, targetType: string, targetId: string, bucket = currentBucket()) {
  return `${staffUid}_${targetType}_${targetId}_${bucket}`;
}

async function seedBaseData() {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    const now = Timestamp.now();
    const future = Timestamp.fromMillis(Date.now() + 7 * 86_400_000);
    const past = Timestamp.fromMillis(Date.now() - 86_400_000);

    await setDoc(doc(db, 'siteSettings', 'public'), { ok: true, teen_stage_enabled: false });
    await setDoc(doc(db, 'siteSettings', 'superadminCount'), { count: 2 });

    const users: Array<[string, string, boolean?]> = [
      ['u1', 'user', false],
      ['u2', 'user', false],
      ['banned1', 'user', true],
      ['emp1', 'employer', false],
      ['editor1', 'editor', false],
      ['mod1', 'moderator', false],
      ['admin1', 'admin', false],
      ['super1', 'superadmin', false],
      ['super2', 'superadmin', false],
    ];
    for (const [uid, role, banned] of users) {
      await setDoc(doc(db, 'users', uid), {
        role,
        display_name: uid,
        banned: Boolean(banned),
        banned_until: null,
        ban_reason: banned ? 'test ban' : null,
        account_status: 'active',
        created_at: now,
        updated_at: now,
      });
      await setDoc(doc(db, 'usersPrivate', uid), {
        uid,
        email: `${uid}@example.org`,
        email_normalized: `${uid}@example.org`,
        updated_at: now,
      });
    }

    await setDoc(doc(db, 'vacancies', 'v-pub'), {
      slug: 'pub-job',
      owner_id: 'emp1',
      title_ru: 'Опубликованная вакансия',
      status: 'published',
      deleted_at: null,
      valid_through: future,
      min_age: 18,
      created_at: now,
      updated_at: now,
    });
    await setDoc(doc(db, 'vacancies', 'v-draft'), {
      slug: 'draft-job',
      owner_id: 'emp1',
      title_ru: 'Черновик',
      status: 'draft',
      deleted_at: null,
      valid_through: future,
      min_age: 18,
      created_at: now,
      updated_at: now,
    });
    await setDoc(doc(db, 'vacancies', 'v-expired'), {
      slug: 'exp-job',
      owner_id: 'emp1',
      title_ru: 'Просрочена',
      status: 'published',
      deleted_at: null,
      valid_through: past,
      min_age: 18,
      created_at: now,
      updated_at: now,
    });
    await setDoc(doc(db, 'vacancies', 'v-deleted'), {
      slug: 'del-job',
      owner_id: 'emp1',
      title_ru: 'Удалена',
      status: 'published',
      deleted_at: now,
      valid_through: future,
      min_age: 18,
      created_at: now,
      updated_at: now,
    });
    await setDoc(doc(db, 'vacancies', 'v-teen'), {
      slug: 'teen-job',
      owner_id: 'emp1',
      title_ru: '16+',
      status: 'published',
      deleted_at: null,
      valid_through: future,
      min_age: 16,
      created_at: now,
      updated_at: now,
    });

    await setDoc(doc(db, 'applications', 'u1_v-pub'), {
      vacancy_id: 'v-pub',
      applicant_id: 'u1',
      owner_id: 'emp1',
      message: 'Хочу откликнуться',
      status: 'new',
      created_at: now,
      updated_at: now,
    });

    await setDoc(doc(db, 'deals', 'd1'), {
      application_id: 'u1_v-pub',
      participant_uids: ['u1', 'emp1'],
      owner_id: 'emp1',
      applicant_id: 'u1',
      status: 'negotiating',
      deadline_at: future,
      deadline_proposed_by: 'emp1',
      deadline_confirmed: false,
      created_at: now,
      updated_at: now,
    });
    await setDoc(doc(db, 'deals', 'd1', 'messages', 'm1'), {
      deal_id: 'd1',
      sender_id: 'u1',
      body: 'Здравствуйте, обсудим задачу внутри платформы.',
      created_at: now,
    });

    await setDoc(doc(db, 'auditLog', 'a1'), {
      actor_id: 'admin1',
      actor_role: 'admin',
      action: 'seed',
      entity: 'system',
      created_at: now,
    });

    await setDoc(doc(db, 'staffInvites', 'newstaff@example.org'), {
      email_normalized: 'newstaff@example.org',
      role: 'editor',
      invited_by: 'admin1',
      created_at: now,
      expires_at: future,
      used_at: null,
      used_by: null,
      revoked_at: null,
    });
    await setDoc(doc(db, 'staffInvites', 'expired@example.org'), {
      email_normalized: 'expired@example.org',
      role: 'editor',
      invited_by: 'admin1',
      created_at: now,
      expires_at: past,
      used_at: null,
      used_by: null,
      revoked_at: null,
    });
    await setDoc(doc(db, 'staffInvites', 'used@example.org'), {
      email_normalized: 'used@example.org',
      role: 'editor',
      invited_by: 'admin1',
      created_at: now,
      expires_at: future,
      used_at: now,
      used_by: 'editor1',
      revoked_at: null,
    });
    await setDoc(doc(db, 'staffInvites', 'revoked@example.org'), {
      email_normalized: 'revoked@example.org',
      role: 'editor',
      invited_by: 'admin1',
      created_at: now,
      expires_at: future,
      used_at: null,
      used_by: null,
      revoked_at: now,
    });
  });
}

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules: fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8'),
      host: '127.0.0.1',
      port: 8080,
    },
  });
});

beforeEach(async () => {
  await testEnv.clearFirestore();
  await seedBaseData();
});

afterAll(async () => {
  await testEnv.cleanup();
});

describe('Firestore Security Rules (46 scenarios)', () => {
  // --- Vacancies & public access (1–7) ---
  it('01. anon can read published active 18+ vacancy', async () => {
    const db = testEnv.unauthenticatedContext().firestore();
    await assertSucceeds(getDoc(doc(db, 'vacancies', 'v-pub')));
  });

  it('02. anon cannot read draft vacancy', async () => {
    const db = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(db, 'vacancies', 'v-draft')));
  });

  it('03. anon cannot read expired vacancy', async () => {
    const db = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(db, 'vacancies', 'v-expired')));
  });

  it('04. anon cannot read soft-deleted vacancy', async () => {
    const db = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(db, 'vacancies', 'v-deleted')));
  });

  it('05. anon cannot read min_age < 18 vacancy when teen_stage_enabled is false', async () => {
    const db = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(db, 'vacancies', 'v-teen')));
  });

  it('06. anon unfiltered list of vacancies fails (rules do not filter)', async () => {
    const db = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDocs(collection(db, 'vacancies')));
  });

  it('07. anon filtered query matching rule predicates succeeds', async () => {
    const db = testEnv.unauthenticatedContext().firestore();
    const q = query(
      collection(db, 'vacancies'),
      where('status', '==', 'published'),
      where('deleted_at', '==', null),
      where('min_age', '>=', 18)
    );
    await assertSucceeds(getDocs(q));
  });

  // --- Users & usersPrivate (8–17) ---
  it('08. user cannot create profile with role != user (self-escalation on create)', async () => {
    const db = testEnv.authenticatedContext('new1').firestore();
    await assertFails(
      setDoc(doc(db, 'users', 'new1'), {
        role: 'admin',
        display_name: 'Hacker',
        banned: false,
        banned_until: null,
        ban_reason: null,
        account_status: 'active',
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      })
    );
  });

  it('09. user cannot create profile for another uid', async () => {
    const db = testEnv.authenticatedContext('u1').firestore();
    await assertFails(
      setDoc(doc(db, 'users', 'victim'), {
        role: 'user',
        banned: false,
        banned_until: null,
        ban_reason: null,
        account_status: 'active',
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      })
    );
  });

  it('10. user can create own profile as unbanned active user with serverTimestamp', async () => {
    const db = testEnv.authenticatedContext('fresh1').firestore();
    await assertSucceeds(
      setDoc(doc(db, 'users', 'fresh1'), {
        role: 'user',
        display_name: 'Fresh',
        banned: false,
        banned_until: null,
        ban_reason: null,
        account_status: 'active',
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      })
    );
  });

  it('11. user cannot self-update role', async () => {
    const db = testEnv.authenticatedContext('u1').firestore();
    await assertFails(
      updateDoc(doc(db, 'users', 'u1'), { role: 'superadmin', updated_at: serverTimestamp() })
    );
  });

  it('12. banned user cannot unban self', async () => {
    const db = testEnv.authenticatedContext('banned1').firestore();
    await assertFails(
      updateDoc(doc(db, 'users', 'banned1'), { banned: false, updated_at: serverTimestamp() })
    );
  });

  it('13. user can update own display_name', async () => {
    const db = testEnv.authenticatedContext('u1').firestore();
    await assertSucceeds(
      updateDoc(doc(db, 'users', 'u1'), { display_name: 'New Name', updated_at: serverTimestamp() })
    );
  });

  it('14. editor cannot change another user role', async () => {
    const db = testEnv.authenticatedContext('editor1').firestore();
    await assertFails(
      updateDoc(doc(db, 'users', 'u1'), { role: 'moderator', updated_at: serverTimestamp() })
    );
  });

  it('15. anon cannot read usersPrivate', async () => {
    const db = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(db, 'usersPrivate', 'u1')));
  });

  it('16. user cannot read or write another user usersPrivate', async () => {
    const db = testEnv.authenticatedContext('u1').firestore();
    await assertFails(getDoc(doc(db, 'usersPrivate', 'u2')));
    await assertFails(
      setDoc(doc(db, 'usersPrivate', 'u2'), {
        uid: 'u2',
        email: 'x@example.org',
        updated_at: serverTimestamp(),
      })
    );
  });

  it('17. admin cannot read usersPrivate without readRequest, succeeds with fresh readRequest', async () => {
    const db = testEnv.authenticatedContext('admin1').firestore();
    await assertFails(getDoc(doc(db, 'usersPrivate', 'u1')));

    await setDoc(doc(db, 'readRequests', readReqId('admin1', 'user_email', 'u1')), {
      staff_uid: 'admin1',
      target_type: 'user_email',
      target_id: 'u1',
      reason: 'Проверка жалобы пользователя №12',
      created_at: serverTimestamp(),
    });
    await assertSucceeds(getDoc(doc(db, 'usersPrivate', 'u1')));
  });

  // --- Superadmin counter & role changes (18–20) ---
  it('18. superadmin cannot change own role', async () => {
    const db = testEnv.authenticatedContext('super1').firestore();
    await assertFails(
      updateDoc(doc(db, 'users', 'super1'), { role: 'admin', updated_at: serverTimestamp() })
    );
  });

  it('19. superadmin can demote second superadmin when updating superadminCount atomically', async () => {
    const db = testEnv.authenticatedContext('super1').firestore();
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', 'super2'), { role: 'admin', updated_at: serverTimestamp() });
    batch.update(doc(db, 'siteSettings', 'superadminCount'), { count: 1 });
    await assertSucceeds(batch.commit());
  });

  it('20. superadmin cannot demote last remaining superadmin (count would drop to 0)', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'siteSettings', 'superadminCount'), { count: 1 });
    });
    const db = testEnv.authenticatedContext('super1').firestore();
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', 'super2'), { role: 'admin', updated_at: serverTimestamp() });
    batch.update(doc(db, 'siteSettings', 'superadminCount'), { count: 0 });
    await assertFails(batch.commit());
  });

  // --- Applications & banned checks (21–24) ---
  it('21. user cannot read another user application', async () => {
    const db = testEnv.authenticatedContext('u2').firestore();
    await assertFails(getDoc(doc(db, 'applications', 'u1_v-pub')));
  });

  it('22. banned user cannot apply to vacancy', async () => {
    const db = testEnv.authenticatedContext('banned1').firestore();
    const batch = writeBatch(db);
    batch.set(doc(db, 'applications', 'banned1_v-pub'), {
      vacancy_id: 'v-pub',
      applicant_id: 'banned1',
      owner_id: 'emp1',
      message: 'Попытка отклика',
      status: 'new',
      created_at: serverTimestamp(),
      updated_at: serverTimestamp(),
    });
    batch.set(doc(db, 'rateLimits', 'banned1'), { last_application_at: serverTimestamp() }, { merge: true });
    await assertFails(batch.commit());
  });

  it('23. user can apply with composite id and rateLimits update in batch', async () => {
    const db = testEnv.authenticatedContext('u2').firestore();
    const batch = writeBatch(db);
    batch.set(doc(db, 'applications', 'u2_v-pub'), {
      vacancy_id: 'v-pub',
      applicant_id: 'u2',
      owner_id: 'emp1',
      message: 'Готов выполнить задачу!',
      status: 'new',
      created_at: serverTimestamp(),
      updated_at: serverTimestamp(),
    });
    batch.set(doc(db, 'rateLimits', 'u2'), { last_application_at: serverTimestamp() }, { merge: true });
    await assertSucceeds(batch.commit());
  });

  it('24. application with forged created_at fails', async () => {
    const db = testEnv.authenticatedContext('u2').firestore();
    const batch = writeBatch(db);
    batch.set(doc(db, 'applications', 'u2_v-pub'), {
      vacancy_id: 'v-pub',
      applicant_id: 'u2',
      owner_id: 'emp1',
      message: 'Тест',
      status: 'new',
      created_at: Timestamp.fromMillis(Date.now() - 86_400_000),
      updated_at: serverTimestamp(),
    });
    batch.set(doc(db, 'rateLimits', 'u2'), { last_application_at: serverTimestamp() }, { merge: true });
    await assertFails(batch.commit());
  });

  // --- Deals, messages & RE2 contact filter (25–34) ---
  it('25. outsider cannot read another user deal or messages', async () => {
    const db = testEnv.authenticatedContext('u2').firestore();
    await assertFails(getDoc(doc(db, 'deals', 'd1')));
    await assertFails(getDoc(doc(db, 'deals', 'd1', 'messages', 'm1')));
  });

  it('26. participant can send clean message', async () => {
    const db = testEnv.authenticatedContext('u1').firestore();
    await assertSucceeds(
      setDoc(doc(db, 'deals', 'd1', 'messages', 'm-clean'), {
        deal_id: 'd1',
        sender_id: 'u1',
        body: 'Уточню детали макета и вернусь вечером.',
        created_at: serverTimestamp(),
      })
    );
  });

  it('27. message with https link is blocked', async () => {
    const db = testEnv.authenticatedContext('u1').firestore();
    await assertFails(
      setDoc(doc(db, 'deals', 'd1', 'messages', 'm-url'), {
        deal_id: 'd1',
        sender_id: 'u1',
        body: 'Смотри тут https://evil.test/offer',
        created_at: serverTimestamp(),
      })
    );
  });

  it('28. message with Telegram / @handle is blocked', async () => {
    const db = testEnv.authenticatedContext('u1').firestore();
    await assertFails(
      setDoc(doc(db, 'deals', 'd1', 'messages', 'm-tg'), {
        deal_id: 'd1',
        sender_id: 'u1',
        body: 'Пиши мне @some_username',
        created_at: serverTimestamp(),
      })
    );
  });

  it('29. message with phone number is blocked', async () => {
    const db = testEnv.authenticatedContext('u1').firestore();
    await assertFails(
      setDoc(doc(db, 'deals', 'd1', 'messages', 'm-phone'), {
        deal_id: 'd1',
        sender_id: 'u1',
        body: 'Мой номер +998 90 123 45 67',
        created_at: serverTimestamp(),
      })
    );
  });

  it('30. message asking for password / SMS code is blocked', async () => {
    const db = testEnv.authenticatedContext('u1').firestore();
    await assertFails(
      setDoc(doc(db, 'deals', 'd1', 'messages', 'm-pwd'), {
        deal_id: 'd1',
        sender_id: 'u1',
        body: 'Пришли пароль или смс-код',
        created_at: serverTimestamp(),
      })
    );
  });

  it('31. deal messages cannot be updated or deleted', async () => {
    const db = testEnv.authenticatedContext('u1').firestore();
    await assertFails(updateDoc(doc(db, 'deals', 'd1', 'messages', 'm1'), { body: 'Edited' }));
    await assertFails(deleteDoc(doc(db, 'deals', 'd1', 'messages', 'm1')));
  });

  it('32. deadline proposer cannot confirm own deadline, other participant can', async () => {
    const empDb = testEnv.authenticatedContext('emp1').firestore();
    await assertFails(
      updateDoc(doc(empDb, 'deals', 'd1'), {
        deadline_confirmed: true,
        updated_at: serverTimestamp(),
      })
    );

    const u1Db = testEnv.authenticatedContext('u1').firestore();
    await assertSucceeds(
      updateDoc(doc(u1Db, 'deals', 'd1'), {
        deadline_confirmed: true,
        updated_at: serverTimestamp(),
      })
    );
  });

  it('33. proposing deadline in the past fails', async () => {
    const u1Db = testEnv.authenticatedContext('u1').firestore();
    await assertFails(
      updateDoc(doc(u1Db, 'deals', 'd1'), {
        deadline_at: Timestamp.fromMillis(Date.now() - 3600_000),
        deadline_proposed_by: 'u1',
        deadline_confirmed: false,
        updated_at: serverTimestamp(),
      })
    );
  });

  it('34. moderator cannot read deal messages without readRequest; succeeds with valid readRequest', async () => {
    const modDb = testEnv.authenticatedContext('mod1').firestore();
    await assertFails(getDoc(doc(modDb, 'deals', 'd1', 'messages', 'm1')));

    await assertFails(
      setDoc(doc(modDb, 'readRequests', readReqId('mod1', 'deal_messages', 'd1')), {
        staff_uid: 'mod1',
        target_type: 'deal_messages',
        target_id: 'd1',
        reason: 'short',
        created_at: serverTimestamp(),
      })
    );

    await assertSucceeds(
      setDoc(doc(modDb, 'readRequests', readReqId('mod1', 'deal_messages', 'd1')), {
        staff_uid: 'mod1',
        target_type: 'deal_messages',
        target_id: 'd1',
        reason: 'Разбор жалобы на контакты в чате',
        created_at: serverTimestamp(),
      })
    );
    await assertSucceeds(getDoc(doc(modDb, 'deals', 'd1', 'messages', 'm1')));
  });

  // --- AuditLog & readRequests immutability (35–37) ---
  it('35. auditLog cannot be updated or deleted even by superadmin', async () => {
    const db = testEnv.authenticatedContext('super1').firestore();
    await assertFails(updateDoc(doc(db, 'auditLog', 'a1'), { action: 'tampered' }));
    await assertFails(deleteDoc(doc(db, 'auditLog', 'a1')));
  });

  it('36. auditLog create with forged actor_id or created_at fails', async () => {
    const db = testEnv.authenticatedContext('u1').firestore();
    await assertFails(
      setDoc(doc(db, 'auditLog', 'a-fake-actor'), {
        actor_id: 'admin1',
        actor_role: 'admin',
        action: 'spoof',
        entity: 'users',
        created_at: serverTimestamp(),
      })
    );
    await assertFails(
      setDoc(doc(db, 'auditLog', 'a-fake-time'), {
        actor_id: 'u1',
        actor_role: 'user',
        action: 'spoof',
        entity: 'users',
        created_at: Timestamp.fromMillis(Date.now() - 86_400_000),
      })
    );
  });

  it('37. readRequests are immutable once created', async () => {
    const modDb = testEnv.authenticatedContext('mod1').firestore();
    const id = readReqId('mod1', 'deal_messages', 'd1');
    await assertSucceeds(
      setDoc(doc(modDb, 'readRequests', id), {
        staff_uid: 'mod1',
        target_type: 'deal_messages',
        target_id: 'd1',
        reason: 'Обоснование доступа к переписке',
        created_at: serverTimestamp(),
      })
    );
    await assertFails(updateDoc(doc(modDb, 'readRequests', id), { reason: 'changed reason text' }));
    await assertFails(deleteDoc(doc(modDb, 'readRequests', id)));
  });

  // --- Staff invites (38–43) ---
  it('38. invite cannot be claimed with wrong email', async () => {
    const db = testEnv
      .authenticatedContext('u1', { email: 'other@example.org', email_verified: true })
      .firestore();
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', 'u1'), { role: 'editor', updated_at: serverTimestamp() });
    batch.update(doc(db, 'staffInvites', 'newstaff@example.org'), {
      used_at: serverTimestamp(),
      used_by: 'u1',
    });
    await assertFails(batch.commit());
  });

  it('39. invite cannot be claimed with unverified email', async () => {
    const db = testEnv
      .authenticatedContext('u1', { email: 'newstaff@example.org', email_verified: false })
      .firestore();
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', 'u1'), { role: 'editor', updated_at: serverTimestamp() });
    batch.update(doc(db, 'staffInvites', 'newstaff@example.org'), {
      used_at: serverTimestamp(),
      used_by: 'u1',
    });
    await assertFails(batch.commit());
  });

  it('40. expired, used, and revoked invites cannot be claimed', async () => {
    for (const email of ['expired@example.org', 'used@example.org', 'revoked@example.org']) {
      const db = testEnv
        .authenticatedContext('u1', { email, email_verified: true })
        .firestore();
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', 'u1'), { role: 'editor', updated_at: serverTimestamp() });
      batch.update(doc(db, 'staffInvites', email), {
        used_at: serverTimestamp(),
        used_by: 'u1',
      });
      await assertFails(batch.commit());
    }
  });

  it('41. valid verified invite claim batch succeeds atomically', async () => {
    const db = testEnv
      .authenticatedContext('u1', { email: 'newstaff@example.org', email_verified: true })
      .firestore();
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', 'u1'), { role: 'editor', updated_at: serverTimestamp() });
    batch.update(doc(db, 'staffInvites', 'newstaff@example.org'), {
      used_at: serverTimestamp(),
      used_by: 'u1',
    });
    await assertSucceeds(batch.commit());
  });

  it('42. editor cannot create staff invite', async () => {
    const db = testEnv.authenticatedContext('editor1').firestore();
    await assertFails(
      setDoc(doc(db, 'staffInvites', 'someone@example.org'), {
        email_normalized: 'someone@example.org',
        role: 'editor',
        invited_by: 'editor1',
        created_at: serverTimestamp(),
        expires_at: Timestamp.fromMillis(Date.now() + 86_400_000),
        used_at: null,
        used_by: null,
        revoked_at: null,
      })
    );
  });

  it('43. admin cannot invite equal role (admin) or higher (superadmin)', async () => {
    const db = testEnv.authenticatedContext('admin1').firestore();
    await assertFails(
      setDoc(doc(db, 'staffInvites', 'peer@example.org'), {
        email_normalized: 'peer@example.org',
        role: 'admin',
        invited_by: 'admin1',
        created_at: serverTimestamp(),
        expires_at: Timestamp.fromMillis(Date.now() + 86_400_000),
        used_at: null,
        used_by: null,
        revoked_at: null,
      })
    );
  });

  // --- Reports rate limit, banned user & siteSettings (44–46) ---
  it('44. report rate limit blocks second report inside 60s window', async () => {
    const db = testEnv.authenticatedContext('u1').firestore();
    const b1 = writeBatch(db);
    b1.set(doc(db, 'reports', 'r1'), {
      reporter_id: 'u1',
      target_type: 'vacancy',
      target_id: 'v-pub',
      reason: 'scam',
      details: 'Первая жалоба',
      status: 'open',
      created_at: serverTimestamp(),
      updated_at: serverTimestamp(),
    });
    b1.set(doc(db, 'rateLimits', 'u1'), { last_report_at: serverTimestamp() }, { merge: true });
    await assertSucceeds(b1.commit());

    const b2 = writeBatch(db);
    b2.set(doc(db, 'reports', 'r2'), {
      reporter_id: 'u1',
      target_type: 'vacancy',
      target_id: 'v-pub',
      reason: 'scam',
      details: 'Вторая жалоба сразу',
      status: 'open',
      created_at: serverTimestamp(),
      updated_at: serverTimestamp(),
    });
    b2.set(doc(db, 'rateLimits', 'u1'), { last_report_at: serverTimestamp() }, { merge: true });
    await assertFails(b2.commit());
  });

  it('45. banned user cannot send deal message or create report', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await updateDoc(doc(ctx.firestore(), 'deals', 'd1'), {
        participant_uids: ['u1', 'emp1', 'banned1'],
      });
    });
    const db = testEnv.authenticatedContext('banned1').firestore();
    await assertFails(
      setDoc(doc(db, 'deals', 'd1', 'messages', 'mb'), {
        deal_id: 'd1',
        sender_id: 'banned1',
        body: 'Сообщение от забаненного',
        created_at: serverTimestamp(),
      })
    );
    const b = writeBatch(db);
    b.set(doc(db, 'reports', 'rb'), {
      reporter_id: 'banned1',
      target_type: 'vacancy',
      target_id: 'v-pub',
      reason: 'other',
      details: 'Жалоба от забаненного',
      status: 'open',
      created_at: serverTimestamp(),
      updated_at: serverTimestamp(),
    });
    b.set(doc(db, 'rateLimits', 'banned1'), { last_report_at: serverTimestamp() }, { merge: true });
    await assertFails(b.commit());
  });

  it('46. siteSettings/public is readable by anon; protected flags writable only by superadmin', async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();
    await assertSucceeds(getDoc(doc(anonDb, 'siteSettings', 'public')));
    await assertFails(getDoc(doc(anonDb, 'siteSettings', 'superadminCount')));

    const editorDb = testEnv.authenticatedContext('editor1').firestore();
    await assertFails(
      setDoc(doc(editorDb, 'siteSettings', 'teen_stage_enabled'), { value: true })
    );
    const superDb = testEnv.authenticatedContext('super1').firestore();
    await assertSucceeds(
      setDoc(doc(superDb, 'siteSettings', 'teen_stage_enabled'), { value: false })
    );
  });
});
