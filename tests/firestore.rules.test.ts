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

    // Extra FB3b seed fixtures (does not alter existing 01–46 test IDs)
    await setDoc(doc(db, 'companies', 'c-emp1'), {
      owner_id: 'emp1',
      name: 'Emp1 Studio',
      website: 'https://emp1.example.org',
      logo_url: null,
      verified: true,
      created_at: now,
      updated_at: now,
    });
    await setDoc(doc(db, 'companies', 'c-other'), {
      owner_id: 'admin1',
      name: 'Other Co',
      website: 'https://other.example.org',
      logo_url: null,
      verified: false,
      created_at: now,
      updated_at: now,
    });
    await setDoc(doc(db, 'companiesPrivate', 'c-emp1'), {
      company_id: 'c-emp1',
      verification_status: 'verified',
      verification_note: 'Внутренняя заметка проверки',
      updated_at: now,
    });
    await setDoc(doc(db, 'applications', 'u2_v-accepted'), {
      vacancy_id: 'v-pub',
      applicant_id: 'u2',
      owner_id: 'emp1',
      message: 'Принятый отклик',
      status: 'accepted',
      created_at: now,
      updated_at: now,
    });
    await setDoc(doc(db, 'applications', 'u2_v-rejected'), {
      vacancy_id: 'v-pub',
      applicant_id: 'u2',
      owner_id: 'emp1',
      message: 'Отклонённый отклик',
      status: 'rejected',
      created_at: now,
      updated_at: now,
    });
    await setDoc(doc(db, 'deals', 'd-inprog'), {
      application_id: 'u2_v-accepted',
      participant_uids: ['u2', 'emp1'],
      owner_id: 'emp1',
      applicant_id: 'u2',
      status: 'in_progress',
      deadline_at: future,
      deadline_proposed_by: 'emp1',
      deadline_confirmed: true,
      created_at: now,
      updated_at: now,
    });
    await setDoc(doc(db, 'deals', 'd-deliv'), {
      application_id: 'u2_v-deliv',
      participant_uids: ['u2', 'emp1'],
      owner_id: 'emp1',
      applicant_id: 'u2',
      status: 'delivered',
      deadline_at: future,
      deadline_proposed_by: 'emp1',
      deadline_confirmed: true,
      created_at: now,
      updated_at: now,
    });
    await setDoc(doc(db, 'deals', 'd-closed'), {
      application_id: 'u2_v-closed',
      participant_uids: ['u2', 'emp1'],
      owner_id: 'emp1',
      applicant_id: 'u2',
      status: 'closed',
      deadline_at: future,
      deadline_proposed_by: 'emp1',
      deadline_confirmed: true,
      created_at: now,
      updated_at: now,
    });
    await setDoc(doc(db, 'sanctions', 's-admin'), {
      user_id: 'u1',
      kind: 'warning',
      reason: 'Предупреждение от администратора',
      created_by: 'admin1',
      created_by_role: 'admin',
      lifted_at: null,
      lifted_by: null,
      created_at: now,
      updated_at: now,
    });
    await setDoc(doc(db, 'staffInvites', 'downgrade@example.org'), {
      email_normalized: 'downgrade@example.org',
      role: 'editor',
      invited_by: 'super1',
      created_at: now,
      expires_at: future,
      used_at: null,
      used_by: null,
      revoked_at: null,
    });
    await setDoc(doc(db, 'staffInvites', 'newsuper@example.org'), {
      email_normalized: 'newsuper@example.org',
      role: 'superadmin',
      invited_by: 'super1',
      confirm_superadmin: true,
      created_at: now,
      expires_at: future,
      used_at: null,
      used_by: null,
      revoked_at: null,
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
        adult_confirmed_at: serverTimestamp(),
        terms_accepted_at: serverTimestamp(),
        terms_version: '1.0',
        locale: 'ru',
        account_status: 'active',
        deletion_requested_at: null,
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

    const reqId = readReqId('admin1', 'user_email', 'u1');
    const b = writeBatch(db);
    b.set(doc(db, 'readRequests', reqId), {
      staff_uid: 'admin1',
      target_type: 'user_email',
      target_id: 'u1',
      reason: 'Проверка жалобы пользователя №12',
      created_at: serverTimestamp(),
      audit_id: 'aud-17',
    });
    b.set(doc(db, 'auditLog', 'aud-17'), {
      actor_id: 'admin1',
      actor_role: 'admin',
      action: 'user_email_reveal_requested',
      entity: 'readRequests',
      entity_id: reqId,
      created_at: serverTimestamp(),
    });
    await assertSucceeds(b.commit());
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
    batch.update(doc(db, 'users', 'super2'), {
      role: 'admin',
      updated_at: serverTimestamp(),
      audit_id: 'aud-19',
    });
    batch.update(doc(db, 'siteSettings', 'superadminCount'), {
      count: 1,
      target_uid: 'super2',
      updated_at: serverTimestamp(),
    });
    batch.set(doc(db, 'auditLog', 'aud-19'), {
      actor_id: 'super1',
      actor_role: 'superadmin',
      action: 'user_role_changed',
      entity: 'users',
      entity_id: 'super2',
      created_at: serverTimestamp(),
    });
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
    const b = writeBatch(db);
    b.set(doc(db, 'deals', 'd1', 'messages', 'm-clean'), {
      deal_id: 'd1',
      sender_id: 'u1',
      body: 'Уточню детали макета и вернусь вечером.',
      created_at: serverTimestamp(),
    });
    b.set(doc(db, 'rateLimits', 'u1'), { last_message_at: serverTimestamp() }, { merge: true });
    await assertSucceeds(b.commit());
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

    const reqId = readReqId('mod1', 'deal_messages', 'd1');
    const b = writeBatch(modDb);
    b.set(doc(modDb, 'readRequests', reqId), {
      staff_uid: 'mod1',
      target_type: 'deal_messages',
      target_id: 'd1',
      reason: 'Разбор жалобы на контакты в чате',
      created_at: serverTimestamp(),
      audit_id: 'aud-34',
    });
    b.set(doc(modDb, 'auditLog', 'aud-34'), {
      actor_id: 'mod1',
      actor_role: 'moderator',
      action: 'deal_messages_read_requested',
      entity: 'readRequests',
      entity_id: reqId,
      created_at: serverTimestamp(),
    });
    await assertSucceeds(b.commit());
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
    const b = writeBatch(modDb);
    b.set(doc(modDb, 'readRequests', id), {
      staff_uid: 'mod1',
      target_type: 'deal_messages',
      target_id: 'd1',
      reason: 'Обоснование доступа к переписке',
      created_at: serverTimestamp(),
      audit_id: 'aud-37',
    });
    b.set(doc(modDb, 'auditLog', 'aud-37'), {
      actor_id: 'mod1',
      actor_role: 'moderator',
      action: 'read_request_created',
      entity: 'readRequests',
      entity_id: id,
      created_at: serverTimestamp(),
    });
    await assertSucceeds(b.commit());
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
    const b = writeBatch(superDb);
    b.set(doc(superDb, 'siteSettings', 'teen_stage_enabled'), {
      value: false,
      updated_by: 'super1',
      updated_at: serverTimestamp(),
      audit_id: 'aud-46',
    });
    b.set(doc(superDb, 'auditLog', 'aud-46'), {
      actor_id: 'super1',
      actor_role: 'superadmin',
      action: 'site_setting_updated',
      entity: 'siteSettings',
      entity_id: 'teen_stage_enabled',
      created_at: serverTimestamp(),
    });
    await assertSucceeds(b.commit());
  });
});

// =============================================================================
// FB3b HOSTILE ATTACK SCENARIOS (TDD RED -> GREEN)
// =============================================================================
describe('FB3b hostile attack scenarios (34 scenarios)', () => {
  it('47. S1: extra arbitrary field on users create is rejected', async () => {
    const db = testEnv.authenticatedContext('evil1').firestore();
    await assertFails(
      setDoc(doc(db, 'users', 'evil1'), {
        role: 'user',
        display_name: 'Evil',
        banned: false,
        banned_until: null,
        ban_reason: null,
        adult_confirmed_at: serverTimestamp(),
        terms_accepted_at: serverTimestamp(),
        terms_version: '1.0',
        locale: 'ru',
        account_status: 'active',
        deletion_requested_at: null,
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
        is_vip: true,
      })
    );
  });

  it('48. S2: invalid role value on superadmin role update is rejected', async () => {
    const db = testEnv.authenticatedContext('super1').firestore();
    const auditRef = doc(db, 'auditLog', 'aud-48');
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', 'u1'), {
      role: 'godmode',
      updated_at: serverTimestamp(),
      audit_id: 'aud-48',
    });
    batch.set(auditRef, {
      actor_id: 'super1',
      actor_role: 'superadmin',
      action: 'user_role_changed',
      entity: 'users',
      entity_id: 'u1',
      created_at: serverTimestamp(),
    });
    await assertFails(batch.commit());
  });

  it('49. F1: creating deal with outsider uid in participant_uids is rejected', async () => {
    const db = testEnv.authenticatedContext('emp1').firestore();
    const batch = writeBatch(db);
    batch.set(doc(db, 'deals', 'u2_v-accepted'), {
      application_id: 'u2_v-accepted',
      participant_uids: ['u2', 'emp1', 'u1'],
      owner_id: 'emp1',
      applicant_id: 'u2',
      status: 'negotiating',
      deadline_at: null,
      deadline_proposed_by: null,
      deadline_confirmed: false,
      created_at: serverTimestamp(),
      updated_at: serverTimestamp(),
    });
    batch.set(doc(db, 'rateLimits', 'emp1'), { last_deal_at: serverTimestamp() }, { merge: true });
    await assertFails(batch.commit());
  });

  it('50. F1: creating deal from non-accepted application or mismatched deal id is rejected', async () => {
    const db = testEnv.authenticatedContext('emp1').firestore();
    const b1 = writeBatch(db);
    b1.set(doc(db, 'deals', 'u1_v-pub'), {
      application_id: 'u1_v-pub',
      participant_uids: ['u1', 'emp1'],
      owner_id: 'emp1',
      applicant_id: 'u1',
      status: 'negotiating',
      deadline_at: null,
      deadline_proposed_by: null,
      deadline_confirmed: false,
      created_at: serverTimestamp(),
      updated_at: serverTimestamp(),
    });
    b1.set(doc(db, 'rateLimits', 'emp1'), { last_deal_at: serverTimestamp() }, { merge: true });
    await assertFails(b1.commit());

    const b2 = writeBatch(db);
    b2.set(doc(db, 'deals', 'wrong-id'), {
      application_id: 'u2_v-accepted',
      participant_uids: ['u2', 'emp1'],
      owner_id: 'emp1',
      applicant_id: 'u2',
      status: 'negotiating',
      deadline_at: null,
      deadline_proposed_by: null,
      deadline_confirmed: false,
      created_at: serverTimestamp(),
      updated_at: serverTimestamp(),
    });
    b2.set(doc(db, 'rateLimits', 'emp1'), { last_deal_at: serverTimestamp() }, { merge: true });
    await assertFails(b2.commit());
  });

  it('51. F1: backward deal status transition (delivered->in_progress, closed->negotiating) is rejected', async () => {
    const empDb = testEnv.authenticatedContext('emp1').firestore();
    await assertFails(
      updateDoc(doc(empDb, 'deals', 'd-deliv'), {
        status: 'in_progress',
        updated_at: serverTimestamp(),
      })
    );
    await assertFails(
      updateDoc(doc(empDb, 'deals', 'd-closed'), {
        status: 'negotiating',
        updated_at: serverTimestamp(),
      })
    );
  });

  it('52. F1: applicant closing deal or employer marking delivered is rejected', async () => {
    const u2Db = testEnv.authenticatedContext('u2').firestore();
    await assertFails(
      updateDoc(doc(u2Db, 'deals', 'd-deliv'), {
        status: 'closed',
        updated_at: serverTimestamp(),
      })
    );
    const empDb = testEnv.authenticatedContext('emp1').firestore();
    await assertFails(
      updateDoc(doc(empDb, 'deals', 'd-inprog'), {
        status: 'delivered',
        updated_at: serverTimestamp(),
      })
    );
  });

  it('53. F2: applying with forged owner_id is rejected', async () => {
    const db = testEnv.authenticatedContext('u2').firestore();
    const b = writeBatch(db);
    b.set(doc(db, 'applications', 'u2_v-pub'), {
      vacancy_id: 'v-pub',
      applicant_id: 'u2',
      owner_id: 'u1',
      message: 'Fake owner_id',
      status: 'new',
      created_at: serverTimestamp(),
      updated_at: serverTimestamp(),
    });
    b.set(doc(db, 'rateLimits', 'u2'), { last_application_at: serverTimestamp() }, { merge: true });
    await assertFails(b.commit());
  });

  it('54. F2: applying to own vacancy (applicant_id == owner_id) is rejected', async () => {
    const db = testEnv.authenticatedContext('emp1').firestore();
    const b = writeBatch(db);
    b.set(doc(db, 'applications', 'emp1_v-pub'), {
      vacancy_id: 'v-pub',
      applicant_id: 'emp1',
      owner_id: 'emp1',
      message: 'Self apply',
      status: 'new',
      created_at: serverTimestamp(),
      updated_at: serverTimestamp(),
    });
    b.set(doc(db, 'rateLimits', 'emp1'), { last_application_at: serverTimestamp() }, { merge: true });
    await assertFails(b.commit());
  });

  it('55. F2: applying to draft or expired vacancy is rejected', async () => {
    const db = testEnv.authenticatedContext('u2').firestore();
    for (const vid of ['v-draft', 'v-expired']) {
      const b = writeBatch(db);
      b.set(doc(db, 'applications', `u2_${vid}`), {
        vacancy_id: vid,
        applicant_id: 'u2',
        owner_id: 'emp1',
        message: 'Bad target',
        status: 'new',
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      });
      b.set(doc(db, 'rateLimits', 'u2'), { last_application_at: serverTimestamp() }, { merge: true });
      await assertFails(b.commit());
    }
  });

  it('56. F2: editor cannot read applications (only applicant, owner, moderator+)', async () => {
    const db = testEnv.authenticatedContext('editor1').firestore();
    await assertFails(getDoc(doc(db, 'applications', 'u1_v-pub')));
  });

  it('57. F2: invalid application transition (rejected->accepted) is rejected', async () => {
    const empDb = testEnv.authenticatedContext('emp1').firestore();
    await assertFails(
      updateDoc(doc(empDb, 'applications', 'u2_v-rejected'), {
        status: 'accepted',
        updated_at: serverTimestamp(),
      })
    );
  });

  it('58. F3: ordinary user cannot write to auditLog', async () => {
    const db = testEnv.authenticatedContext('u1').firestore();
    await assertFails(
      setDoc(doc(db, 'auditLog', 'u1-log'), {
        actor_id: 'u1',
        actor_role: 'user',
        action: 'spoof',
        entity: 'users',
        entity_id: 'u1',
        created_at: serverTimestamp(),
      })
    );
  });

  it('59. F3: staff cannot forge actor_role in auditLog', async () => {
    const db = testEnv.authenticatedContext('editor1').firestore();
    await assertFails(
      setDoc(doc(db, 'auditLog', 'ed-forged'), {
        actor_id: 'editor1',
        actor_role: 'superadmin',
        action: 'vacancy_updated',
        entity: 'vacancies',
        entity_id: 'v-pub',
        created_at: serverTimestamp(),
      })
    );
  });

  it('60. F3: dangerous action (staffInvite create / ban / role change) without auditLog in batch fails', async () => {
    const adminDb = testEnv.authenticatedContext('admin1').firestore();
    await assertFails(
      setDoc(doc(adminDb, 'staffInvites', 'noaudit@example.org'), {
        email_normalized: 'noaudit@example.org',
        role: 'editor',
        invited_by: 'admin1',
        created_at: serverTimestamp(),
        expires_at: Timestamp.fromMillis(Date.now() + 86_400_000),
        used_at: null,
        used_by: null,
        revoked_at: null,
      })
    );
    const modDb = testEnv.authenticatedContext('mod1').firestore();
    await assertFails(
      updateDoc(doc(modDb, 'users', 'u1'), {
        banned: true,
        banned_until: null,
        ban_reason: 'Попытка без аудита',
        updated_at: serverTimestamp(),
      })
    );
  });

  it('61. F4: message with newline before/after link is blocked', async () => {
    const db = testEnv.authenticatedContext('u1').firestore();
    const b = writeBatch(db);
    b.set(doc(db, 'deals', 'd1', 'messages', 'm-nl-url'), {
      deal_id: 'd1',
      sender_id: 'u1',
      body: 'Привет\nhttps://evil.test\nподробнее',
      created_at: serverTimestamp(),
    });
    b.set(doc(db, 'rateLimits', 'u1'), { last_message_at: serverTimestamp() }, { merge: true });
    await assertFails(b.commit());
  });

  it('62. F4: message with CRLF + Cyrillic/Uzbek messengers or wa.me is blocked', async () => {
    const db = testEnv.authenticatedContext('u1').firestore();
    for (const [id, text] of [
      ['m-cyrtg', 'Ок\r\nПиши в ТЕЛЕГРАМ сейчас'],
      ['m-wa', 'Давай\r\nВАТСАП обсудим'],
      ['m-wame', 'Ссылка\r\nwa.me/998901234567'],
      ['m-uz', 'Менга\nвацап ёки тг да ёз'],
    ]) {
      const b = writeBatch(db);
      b.set(doc(db, 'deals', 'd1', 'messages', id), {
        deal_id: 'd1',
        sender_id: 'u1',
        body: text,
        created_at: serverTimestamp(),
      });
      b.set(doc(db, 'rateLimits', 'u1'), { last_message_at: serverTimestamp() }, { merge: true });
      await assertFails(b.commit());
    }
  });

  it('63. F4: message with tab/newline inside phone number is blocked', async () => {
    const db = testEnv.authenticatedContext('u1').firestore();
    const b = writeBatch(db);
    b.set(doc(db, 'deals', 'd1', 'messages', 'm-tab-phone'), {
      deal_id: 'd1',
      sender_id: 'u1',
      body: 'Звони +998\t90\n123 45 67',
      created_at: serverTimestamp(),
    });
    b.set(doc(db, 'rateLimits', 'u1'), { last_message_at: serverTimestamp() }, { merge: true });
    await assertFails(b.commit());
  });

  it('64. F5: claiming invite that downgrades role (admin -> editor) is rejected', async () => {
    const db = testEnv
      .authenticatedContext('admin1', { email: 'downgrade@example.org', email_verified: true })
      .firestore();
    const b = writeBatch(db);
    b.update(doc(db, 'users', 'admin1'), { role: 'editor', updated_at: serverTimestamp() });
    b.update(doc(db, 'staffInvites', 'downgrade@example.org'), {
      used_at: serverTimestamp(),
      used_by: 'admin1',
    });
    await assertFails(b.commit());
  });

  it('65. F5: claiming superadmin invite without incrementing superadminCount is rejected', async () => {
    const db = testEnv
      .authenticatedContext('u1', { email: 'newsuper@example.org', email_verified: true })
      .firestore();
    const b = writeBatch(db);
    b.update(doc(db, 'users', 'u1'), { role: 'superadmin', updated_at: serverTimestamp() });
    b.update(doc(db, 'staffInvites', 'newsuper@example.org'), {
      used_at: serverTimestamp(),
      used_by: 'u1',
    });
    await assertFails(b.commit());
  });

  it('66. F5: creating staffInvite with uppercase id is rejected', async () => {
    const db = testEnv.authenticatedContext('admin1').firestore();
    const b = writeBatch(db);
    b.set(doc(db, 'staffInvites', 'Upper@Example.org'), {
      email_normalized: 'Upper@Example.org',
      role: 'editor',
      invited_by: 'admin1',
      created_at: serverTimestamp(),
      expires_at: Timestamp.fromMillis(Date.now() + 86_400_000),
      used_at: null,
      used_by: null,
      revoked_at: null,
      audit_id: 'aud-66',
    });
    b.set(doc(db, 'auditLog', 'aud-66'), {
      actor_id: 'admin1',
      actor_role: 'admin',
      action: 'staff_invite_created',
      entity: 'staffInvites',
      entity_id: 'Upper@Example.org',
      created_at: serverTimestamp(),
    });
    await assertFails(b.commit());
  });

  it('67. F6: moderator cannot edit sanction reason', async () => {
    const db = testEnv.authenticatedContext('mod1').firestore();
    const b = writeBatch(db);
    b.update(doc(db, 'sanctions', 's-admin'), {
      reason: 'Подменённая причина',
      lifted_by: 'mod1',
      lifted_at: serverTimestamp(),
      updated_at: serverTimestamp(),
      audit_id: 'aud-67',
    });
    b.set(doc(db, 'auditLog', 'aud-67'), {
      actor_id: 'mod1',
      actor_role: 'moderator',
      action: 'sanction_lifted',
      entity: 'sanctions',
      entity_id: 's-admin',
      created_at: serverTimestamp(),
    });
    await assertFails(b.commit());
  });

  it('68. F6: moderator cannot lift sanction created by higher role (admin)', async () => {
    const db = testEnv.authenticatedContext('mod1').firestore();
    const b = writeBatch(db);
    b.update(doc(db, 'sanctions', 's-admin'), {
      lifted_by: 'mod1',
      lifted_at: serverTimestamp(),
      updated_at: serverTimestamp(),
      audit_id: 'aud-68',
    });
    b.set(doc(db, 'auditLog', 'aud-68'), {
      actor_id: 'mod1',
      actor_role: 'moderator',
      action: 'sanction_lifted',
      entity: 'sanctions',
      entity_id: 's-admin',
      created_at: serverTimestamp(),
    });
    await assertFails(b.commit());
  });

  it('69. F7: spoofing email or adding extra fields in usersPrivate is rejected', async () => {
    const db = testEnv.authenticatedContext('u1', { email: 'u1@example.org' }).firestore();
    await assertFails(
      setDoc(doc(db, 'usersPrivate', 'u1'), {
        uid: 'u1',
        email: 'victim@example.org',
        email_normalized: 'victim@example.org',
        updated_at: serverTimestamp(),
      })
    );
    await assertFails(
      setDoc(doc(db, 'usersPrivate', 'u1'), {
        uid: 'u1',
        email: 'u1@example.org',
        email_normalized: 'u1@example.org',
        updated_at: serverTimestamp(),
        secret_note: 'oops',
      })
    );
  });

  it('70. F8: anon cannot read companiesPrivate; verification_note rejected in public companies', async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(anonDb, 'companiesPrivate', 'c-emp1')));

    const adminDb = testEnv.authenticatedContext('admin1').firestore();
    await assertFails(
      setDoc(doc(adminDb, 'companies', 'c-bad'), {
        owner_id: 'emp1',
        name: 'Bad Co',
        website: null,
        logo_url: null,
        verified: false,
        verification_note: 'Private note leaked',
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      })
    );
  });

  it('71. F9: employer cannot create vacancy referencing another owner company', async () => {
    const db = testEnv.authenticatedContext('emp1').firestore();
    const b = writeBatch(db);
    b.set(doc(db, 'slugs', 'emp1-steal-co'), {
      vacancy_id: 'v-steal-co',
      created_at: serverTimestamp(),
    });
    b.set(doc(db, 'vacancies', 'v-steal-co'), {
      slug: 'emp1-steal-co',
      company_id: 'c-other',
      owner_id: 'emp1',
      title_ru: 'Чужая компания',
      status: 'draft',
      deleted_at: null,
      created_at: serverTimestamp(),
      updated_at: serverTimestamp(),
    });
    await assertFails(b.commit());
  });

  it('72. F9: employer cannot create vacancy without reserving slug or with invalid slug', async () => {
    const db = testEnv.authenticatedContext('emp1').firestore();
    await assertFails(
      setDoc(doc(db, 'vacancies', 'v-noslug'), {
        slug: 'valid-slug-no-reserve',
        company_id: 'c-emp1',
        owner_id: 'emp1',
        title_ru: 'Без слага',
        status: 'draft',
        deleted_at: null,
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      })
    );
    const b = writeBatch(db);
    b.set(doc(db, 'slugs', 'Bad Slug!'), { vacancy_id: 'v-badslug', created_at: serverTimestamp() });
    b.set(doc(db, 'vacancies', 'v-badslug'), {
      slug: 'Bad Slug!',
      company_id: 'c-emp1',
      owner_id: 'emp1',
      title_ru: 'Плохой слаг',
      status: 'draft',
      deleted_at: null,
      created_at: serverTimestamp(),
      updated_at: serverTimestamp(),
    });
    await assertFails(b.commit());
  });

  it('73. F9: employer cannot add revision to another employer vacancy', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'vacancies', 'v-other-owner'), {
        slug: 'other-owner-job',
        owner_id: 'admin1',
        title_ru: 'Чужая вакансия',
        status: 'draft',
        deleted_at: null,
        created_at: Timestamp.now(),
        updated_at: Timestamp.now(),
      });
    });
    const db = testEnv.authenticatedContext('emp1').firestore();
    await assertFails(
      setDoc(doc(db, 'vacancies', 'v-other-owner', 'revisions', 'rev-evil'), {
        vacancy_id: 'v-other-owner',
        version: 2,
        snapshot: { title_ru: 'hack' },
        changed_by: 'emp1',
        created_at: serverTimestamp(),
      })
    );
  });

  it('74. F9: employer cannot squat arbitrary slug without creating vacancy in batch', async () => {
    const db = testEnv.authenticatedContext('emp1').firestore();
    await assertFails(
      setDoc(doc(db, 'slugs', 'squatted-slug'), {
        vacancy_id: 'non-existent-vacancy',
        created_at: serverTimestamp(),
      })
    );
  });

  it('75. F10: editor cannot write arbitrary siteSettings or siteSettingsHistory', async () => {
    const db = testEnv.authenticatedContext('editor1').firestore();
    await assertFails(
      setDoc(doc(db, 'siteSettings', 'beta_status_ru'), { value: 'hacked' })
    );
    await assertFails(
      setDoc(doc(db, 'siteSettingsHistory', 'h1'), {
        key: 'beta_status_ru',
        before_value: null,
        after_value: 'hacked',
        updated_by: 'editor1',
        created_at: serverTimestamp(),
      })
    );
  });

  it('76. F10: superadmin cannot modify superadminCount without role change in same batch', async () => {
    const db = testEnv.authenticatedContext('super1').firestore();
    await assertFails(
      setDoc(doc(db, 'siteSettings', 'superadminCount'), { count: 5 })
    );
  });

  it('77. F11: creating users/{uid} without adult_confirmed_at/terms_accepted_at or bad display_name fails', async () => {
    const db = testEnv.authenticatedContext('noadult1').firestore();
    await assertFails(
      setDoc(doc(db, 'users', 'noadult1'), {
        role: 'user',
        display_name: 'Valid',
        banned: false,
        banned_until: null,
        ban_reason: null,
        account_status: 'active',
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      })
    );
    await assertFails(
      setDoc(doc(db, 'users', 'noadult1'), {
        role: 'user',
        display_name: 'A'.repeat(61),
        banned: false,
        banned_until: null,
        ban_reason: null,
        adult_confirmed_at: serverTimestamp(),
        terms_accepted_at: serverTimestamp(),
        terms_version: '1.0',
        locale: 'ru',
        account_status: 'active',
        deletion_requested_at: null,
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      })
    );
  });

  it('78. F12: report with spoofed severity/resolution or invalid reason is rejected', async () => {
    const db = testEnv.authenticatedContext('u1').firestore();
    const b = writeBatch(db);
    b.set(doc(db, 'reports', 'r-sev'), {
      reporter_id: 'u1',
      target_type: 'vacancy',
      target_id: 'v-pub',
      reason: 'scam',
      details: 'Spoof severity',
      status: 'open',
      severity: 'high',
      created_at: serverTimestamp(),
      updated_at: serverTimestamp(),
    });
    b.set(doc(db, 'rateLimits', 'u1'), { last_report_at: serverTimestamp() }, { merge: true });
    await assertFails(b.commit());
  });

  it('79. F13: readRequests with wrong uid in id or future bucket is rejected', async () => {
    const modDb = testEnv.authenticatedContext('mod1').firestore();
    const b1 = writeBatch(modDb);
    b1.set(doc(modDb, 'readRequests', readReqId('admin1', 'deal_messages', 'd1')), {
      staff_uid: 'mod1',
      target_type: 'deal_messages',
      target_id: 'd1',
      reason: 'Попытка подмены uid в id',
      created_at: serverTimestamp(),
      audit_id: 'aud-79a',
    });
    b1.set(doc(modDb, 'auditLog', 'aud-79a'), {
      actor_id: 'mod1',
      actor_role: 'moderator',
      action: 'read_request_created',
      entity: 'readRequests',
      entity_id: readReqId('admin1', 'deal_messages', 'd1'),
      created_at: serverTimestamp(),
    });
    await assertFails(b1.commit());

    const futureId = readReqId('mod1', 'deal_messages', 'd1', currentBucket() + 5);
    const b2 = writeBatch(modDb);
    b2.set(doc(modDb, 'readRequests', futureId), {
      staff_uid: 'mod1',
      target_type: 'deal_messages',
      target_id: 'd1',
      reason: 'Попытка будущего бакета',
      created_at: serverTimestamp(),
      audit_id: 'aud-79b',
    });
    b2.set(doc(modDb, 'auditLog', 'aud-79b'), {
      actor_id: 'mod1',
      actor_role: 'moderator',
      action: 'read_request_created',
      entity: 'readRequests',
      entity_id: futureId,
      created_at: serverTimestamp(),
    });
    await assertFails(b2.commit());
  });

  it('80. F14: rapid deal messages inside 3s window and rapid applications inside 120s fail', async () => {
    const db = testEnv.authenticatedContext('u1').firestore();
    const m1 = writeBatch(db);
    m1.set(doc(db, 'deals', 'd1', 'messages', 'm-rate-1'), {
      deal_id: 'd1',
      sender_id: 'u1',
      body: 'Первое сообщение',
      created_at: serverTimestamp(),
    });
    m1.set(doc(db, 'rateLimits', 'u1'), { last_message_at: serverTimestamp() }, { merge: true });
    await assertSucceeds(m1.commit());

    const m2 = writeBatch(db);
    m2.set(doc(db, 'deals', 'd1', 'messages', 'm-rate-2'), {
      deal_id: 'd1',
      sender_id: 'u1',
      body: 'Второе сообщение сразу',
      created_at: serverTimestamp(),
    });
    m2.set(doc(db, 'rateLimits', 'u1'), { last_message_at: serverTimestamp() }, { merge: true });
    await assertFails(m2.commit());

    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'rateLimits', 'u2'), {
        last_application_at: Timestamp.fromMillis(Date.now() - 60_000),
      });
    });
    const u2Db = testEnv.authenticatedContext('u2').firestore();
    const a = writeBatch(u2Db);
    a.set(doc(u2Db, 'applications', 'u2_v-pub'), {
      vacancy_id: 'v-pub',
      applicant_id: 'u2',
      owner_id: 'emp1',
      message: 'Слишком быстрый отклик',
      status: 'new',
      created_at: serverTimestamp(),
      updated_at: serverTimestamp(),
    });
    a.set(doc(u2Db, 'rateLimits', 'u2'), { last_application_at: serverTimestamp() }, { merge: true });
    await assertFails(a.commit());
  });
});
