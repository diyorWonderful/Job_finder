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
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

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

    const users: Array<[string, string, string, boolean?]> = [
      ['u1', 'user', 'Alice', false],
      ['u2', 'user', 'Bob', false],
      ['banned1', 'user', 'Carol', true],
      ['emp1', 'employer', 'Dave', false],
      ['editor1', 'editor', 'Eve', false],
      ['mod1', 'moderator', 'Frank', false],
      ['admin1', 'admin', 'Grace', false],
      ['super1', 'superadmin', 'Heidi', false],
      ['super2', 'superadmin', 'Ivan', false],
    ];
    for (const [uid, role, displayName, banned] of users) {
      await setDoc(doc(db, 'users', uid), {
        role,
        display_name: displayName,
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

    // Extra FB3c seed fixtures (non-conflicting with tests 01–80)
    await setDoc(doc(db, 'reports', 'rep-open-d1'), {
      reporter_id: 'u1',
      target_type: 'deal',
      target_id: 'd1',
      reason: 'contacts',
      details: 'Попытка передачи контактов в сделке d1',
      status: 'open',
      created_at: now,
      updated_at: now,
    });
    await setDoc(doc(db, 'reports', 'rep-closed-d1'), {
      reporter_id: 'u1',
      target_type: 'deal',
      target_id: 'd1',
      reason: 'other',
      details: 'Уже закрытая жалоба по сделке d1',
      status: 'resolved',
      created_at: now,
      updated_at: now,
    });
    await setDoc(doc(db, 'deals', 'd-cancelled'), {
      application_id: 'u2_v-cancelled',
      participant_uids: ['u2', 'emp1'],
      owner_id: 'emp1',
      applicant_id: 'u2',
      status: 'cancelled',
      deadline_at: future,
      deadline_proposed_by: 'emp1',
      deadline_confirmed: false,
      created_at: now,
      updated_at: now,
    });
    await setDoc(doc(db, 'publicProfiles', 'u1'), {
      display_name: 'Alice',
      updated_at: now,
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
    const db = testEnv.authenticatedContext('admin1', { auth_time: nowSec() }).firestore();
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
    const db = testEnv.authenticatedContext('super1', { auth_time: nowSec() }).firestore();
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
    const modDb = testEnv.authenticatedContext('mod1', { auth_time: nowSec() }).firestore();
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
      report_id: 'rep-open-d1',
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
    const modDb = testEnv.authenticatedContext('mod1', { auth_time: nowSec() }).firestore();
    const id = readReqId('mod1', 'deal_messages', 'd1');
    const b = writeBatch(modDb);
    b.set(doc(modDb, 'readRequests', id), {
      staff_uid: 'mod1',
      target_type: 'deal_messages',
      target_id: 'd1',
      report_id: 'rep-open-d1',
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
    const superDb = testEnv.authenticatedContext('super1', { auth_time: nowSec() }).firestore();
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

// =============================================================================
// FB3c SECOND-PASS HARDENING SCENARIOS (TDD RED -> GREEN, 40 scenarios: 81–120)
// =============================================================================
function nowSec(): number {
  return Math.floor(Date.now() / 1000);
}

async function resetRateLimit(uid: string) {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await deleteDoc(doc(ctx.firestore(), 'rateLimits', uid));
  });
}

async function checkCorpus(
  phrases: string[],
  prefix: string,
  expected: 'allow' | 'block'
): Promise<string[]> {
  const mismatches: string[] = [];
  for (let i = 0; i < phrases.length; i++) {
    const phrase = phrases[i];
    await resetRateLimit('u1');
    const db = testEnv.authenticatedContext('u1').firestore();
    const b = writeBatch(db);
    b.set(doc(db, 'deals', 'd1', 'messages', `${prefix}-${i}`), {
      deal_id: 'd1',
      sender_id: 'u1',
      body: phrase,
      created_at: serverTimestamp(),
    });
    b.set(doc(db, 'rateLimits', 'u1'), { last_message_at: serverTimestamp() }, { merge: true });
    let ok = true;
    try {
      await b.commit();
    } catch {
      ok = false;
    }
    if (expected === 'allow' && !ok) mismatches.push(phrase);
    if (expected === 'block' && ok) mismatches.push(phrase);
  }
  return mismatches;
}

describe('FB3c second-pass hardening scenarios (40 scenarios: 81–120)', () => {
  // --- Contact filter ALLOW corpus (81–84: 42 distinct benign RU/UZ phrases) ---
  it('81. C1 allow corpus: money & budgets (11 phrases pass)', async () => {
    const phrases = [
      '10 000 000 сум',
      '1 500 000',
      'бюджет 2 500 000 UZS',
      "500 000 so'm",
      'от 3 000 000 до 5 000 000 сум',
      '12 500 000',
      'оплата 850 000 сум',
      '450 000 - 600 000 UZS',
      'премия 1 200 000 сум',
      'ставка 100 000 в час',
      'итого 15 000 000 so‘m',
    ];
    const failed = await checkCorpus(phrases, 'ok-money', 'allow');
    expect(failed, `False positives: ${JSON.stringify(failed)}`).toEqual([]);
  });

  it('82. C1 allow corpus: dates, deadlines & times (11 phrases pass)', async () => {
    const phrases = [
      '25.12.2026',
      'до 18:00 25.12.2026',
      'срок 14 дней',
      '01.01.2027',
      '2026-12-25',
      'срок до 31.12.2026 23:59',
      '25/12/2026',
      'muddat 20.01.2027 soat 18:00 gacha',
      '14 kun ichida tayyor',
      'с 09:00 до 18:00 по Ташкенту',
      '10.02.2026 - 24.02.2026',
    ];
    const failed = await checkCorpus(phrases, 'ok-date', 'allow');
    expect(failed, `False positives: ${JSON.stringify(failed)}`).toEqual([]);
  });

  it('83. C1 allow corpus: versions, SKUs & sizes (10 phrases pass)', async () => {
    const phrases = [
      'версия 2.4.1',
      'артикул 12345678',
      'ID заказа 98765432',
      'размер 1920x1080 и 1200x630',
      '100 000 просмотров',
      'шаг 1 из 5',
      'код задачи 40402026',
      'формат 1080x1080 px',
      'версия 10.12.2026',
      'номер макета 20261225',
    ];
    const failed = await checkCorpus(phrases, 'ok-sku', 'allow');
    expect(failed, `False positives: ${JSON.stringify(failed)}`).toEqual([]);
  });

  it('84. C1 allow corpus: benign work chat RU/UZ (10 phrases pass)', async () => {
    const phrases = [
      'Добрый день, готов обсудить детали задачи.',
      'Отгрузить 20 файлов в Figma до пятницы.',
      'Пожалуйста, уточните количество баннеров и формат.',
      'Первую версию дизайна покажу через 3 дня.',
      'Ish hajmini va muddatni kelishib olamiz.',
      'Maketlarni ertaga kechqurun topshiraman.',
      'Нужно 5 слайдов для презентации и обложка.',
      'Шрифт Manrope, основной цвет тёмно-синий.',
      'Будет 2 раунда правок в рамках этой сделки.',
      'Спасибо, подтверждаю новый дедлайн на 30 число.',
    ];
    const failed = await checkCorpus(phrases, 'ok-chat', 'allow');
    expect(failed, `False positives: ${JSON.stringify(failed)}`).toEqual([]);
  });

  // --- Contact filter BLOCK corpus (85–88: 26 hostile phrases) ---
  it('85. C1 block corpus: phone numbers (8 phrases blocked)', async () => {
    const phrases = [
      '+998 90 123 45 67',
      '998901234567',
      '90 123 45 67',
      '91-234-56-78',
      '(90) 123-45-67',
      '8 (916) 123-45-67',
      '+7 (999) 111-22-33',
      'Номер:\n+998\n90-123-45-67',
    ];
    const leaked = await checkCorpus(phrases, 'blk-phone', 'block');
    expect(leaked, `Bypassed phones: ${JSON.stringify(leaked)}`).toEqual([]);
  });

  it('86. C1 block corpus: messengers & links (7 phrases blocked)', async () => {
    const phrases = [
      't.me/my_channel',
      'wa.me/998901234567',
      'https://example.org/pay',
      'www.my-site.uz',
      'пиши @my_handle',
      'переходи в телеграм',
      'напиши в тг',
    ];
    const leaked = await checkCorpus(phrases, 'blk-link', 'block');
    expect(leaked, `Bypassed links: ${JSON.stringify(leaked)}`).toEqual([]);
  });

  it('87. C1 block corpus: Cyrillic/UZ messengers & CRLF/case (6 phrases blocked)', async () => {
    const phrases = [
      'Напиши в\r\nВАТСАП',
      'Вайбер мой',
      'Мой ИНСТАГРАМ',
      'вацап орқали ёз',
      'TELEGRAM da yozing',
      "WhatsApp orqali bog'lan",
    ];
    const leaked = await checkCorpus(phrases, 'blk-msg', 'block');
    expect(leaked, `Bypassed messengers: ${JSON.stringify(leaked)}`).toEqual([]);
  });

  it('88. C1 block corpus: secrets & OTP RU/UZ (5 phrases blocked)', async () => {
    const phrases = [
      'пришли код из смс',
      'скажи свой parol',
      'отправь смс-код',
      'дай пин-код и cvv',
      'sms-kodni yuboring',
    ];
    const leaked = await checkCorpus(phrases, 'blk-sec', 'block');
    expect(leaked, `Bypassed secrets: ${JSON.stringify(leaked)}`).toEqual([]);
  });

  // --- C2: employerRequests.create ---
  it('89. C2: employerRequests create with pre-filled reviewed_* fields fails', async () => {
    const db = testEnv.authenticatedContext('u1').firestore();
    for (const [id, extra] of [
      ['er-1', { reviewed_by: 'admin1' }],
      ['er-2', { reviewed_at: serverTimestamp() }],
      ['er-3', { review_note: 'auto-approved' }],
    ] as const) {
      await resetRateLimit('u1');
      const b = writeBatch(db);
      b.set(doc(db, 'employerRequests', id), {
        user_id: 'u1',
        company_name: 'Legit Studio',
        website: 'https://legit.example.org',
        details: 'Мы хотим публиковать проверенные вакансии на платформе.',
        status: 'pending',
        created_at: serverTimestamp(),
        ...extra,
      });
      b.set(
        doc(db, 'rateLimits', 'u1'),
        { last_employer_request_at: serverTimestamp() },
        { merge: true }
      );
      await assertFails(b.commit());
    }
  });

  // --- C3: Denormalized fields & publicProfiles ---
  it('90. C3: applications create with forged denormalized fields fails', async () => {
    const db = testEnv.authenticatedContext('u2').firestore();
    for (const extra of [
      { applicant_name: 'Fake Boss' },
      { vacancy_title_ru: 'Поддельное название' },
      { company_id: 'c-other' },
      { vacancy_slug: 'forged-slug' },
    ]) {
      await resetRateLimit('u2');
      const b = writeBatch(db);
      b.set(doc(db, 'applications', 'u2_v-pub'), {
        vacancy_id: 'v-pub',
        applicant_id: 'u2',
        owner_id: 'emp1',
        message: 'Отклик с поддельным полем',
        status: 'new',
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
        ...extra,
      });
      b.set(
        doc(db, 'rateLimits', 'u2'),
        { last_application_at: serverTimestamp() },
        { merge: true }
      );
      await assertFails(b.commit());
    }
  });

  it('91. C3: deals create with forged denormalized fields or mismatched vacancy_id fails', async () => {
    const db = testEnv.authenticatedContext('emp1').firestore();
    for (const extra of [
      { applicant_name: 'Fake Name' },
      { vacancy_title_ru: 'Поддельный заголовок' },
      { company_id: 'c-other' },
      { vacancy_slug: 'wrong-slug' },
      { vacancy_id: 'v-draft' },
    ]) {
      await resetRateLimit('emp1');
      const b = writeBatch(db);
      b.set(doc(db, 'deals', 'u2_v-accepted'), {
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
        ...extra,
      });
      b.set(doc(db, 'rateLimits', 'emp1'), { last_deal_at: serverTimestamp() }, { merge: true });
      await assertFails(b.commit());
    }
  });

  it('92. C3: publicProfiles owner creates/updates valid display_name, signed-in reads, anon denied', async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(anonDb, 'publicProfiles', 'u1')));

    const u2Db = testEnv.authenticatedContext('u2').firestore();
    await assertSucceeds(getDoc(doc(u2Db, 'publicProfiles', 'u1')));
    await assertSucceeds(
      setDoc(doc(u2Db, 'publicProfiles', 'u2'), {
        display_name: 'Bob',
        updated_at: serverTimestamp(),
      })
    );
    await assertSucceeds(
      updateDoc(doc(u2Db, 'publicProfiles', 'u2'), {
        display_name: 'Bobby',
        updated_at: serverTimestamp(),
      })
    );
  });

  it('93. C3: publicProfiles overwrite by another user or extra fields denied', async () => {
    const u2Db = testEnv.authenticatedContext('u2').firestore();
    await assertFails(
      setDoc(doc(u2Db, 'publicProfiles', 'u1'), {
        display_name: 'Hijacked',
        updated_at: serverTimestamp(),
      })
    );
    await assertFails(
      setDoc(doc(u2Db, 'publicProfiles', 'u2'), {
        display_name: 'Bob',
        role: 'admin',
        updated_at: serverTimestamp(),
      })
    );
  });

  // --- C4: Strict whitelists & size/range limits ---
  it('94. C4: vacancies update with unknown arbitrary field is rejected', async () => {
    const db = testEnv.authenticatedContext('editor1').firestore();
    await assertFails(
      updateDoc(doc(db, 'vacancies', 'v-draft'), {
        evil_flag: true,
        updated_at: serverTimestamp(),
      })
    );
  });

  it('95. C4: vacancies oversize text fields (summary, description, requirements, conditions, city) rejected', async () => {
    const db = testEnv.authenticatedContext('editor1').firestore();
    for (const patch of [
      { summary_ru: 's'.repeat(501) },
      { description_ru: 'd'.repeat(20_001) },
      { requirements_ru: 'r'.repeat(5001) },
      { conditions_ru: 'c'.repeat(5001) },
      { city: 'g'.repeat(81) },
    ]) {
      await assertFails(
        updateDoc(doc(db, 'vacancies', 'v-draft'), { ...patch, updated_at: serverTimestamp() })
      );
    }
  });

  it('96. C4: vacancies invalid tags (>20 or elem >40) or search_tokens (>60 or elem >40) rejected', async () => {
    const db = testEnv.authenticatedContext('editor1').firestore();
    for (const patch of [
      { tags: Array.from({ length: 21 }, (_, i) => `t${i}`) },
      { tags: ['x'.repeat(41)] },
      { search_tokens: Array.from({ length: 61 }, (_, i) => `tok${i}`) },
      { search_tokens: ['y'.repeat(41)] },
    ]) {
      await assertFails(
        updateDoc(doc(db, 'vacancies', 'v-draft'), { ...patch, updated_at: serverTimestamp() })
      );
    }
  });

  it('97. C4: vacancies negative salary, salary_min > salary_max, min_age outside 14..99 rejected', async () => {
    const db = testEnv.authenticatedContext('editor1').firestore();
    for (const patch of [
      { salary_min: -100, salary_max: 500 },
      { salary_min: 1000, salary_max: 500 },
      { min_age: 13 },
      { min_age: 100 },
      { min_age: 18.5 },
    ]) {
      await assertFails(
        updateDoc(doc(db, 'vacancies', 'v-draft'), { ...patch, updated_at: serverTimestamp() })
      );
    }
  });

  it('98. C4: faq oversize answer/question & announcements oversize text rejected', async () => {
    const modDb = testEnv.authenticatedContext('mod1').firestore();
    await assertFails(
      setDoc(doc(modDb, 'faq', 'faq-big'), {
        question_ru: 'q'.repeat(301),
        answer_ru: 'Ответ',
        published: false,
        updated_at: serverTimestamp(),
      })
    );
    await assertFails(
      setDoc(doc(modDb, 'faq', 'faq-big2'), {
        question_ru: 'Вопрос',
        answer_ru: 'a'.repeat(2001),
        published: false,
        updated_at: serverTimestamp(),
      })
    );
    const adminDb = testEnv.authenticatedContext('admin1').firestore();
    await assertFails(
      setDoc(doc(adminDb, 'announcements', 'ann-big'), {
        text_ru: 't'.repeat(501),
        level: 'info',
        active: false,
        updated_at: serverTimestamp(),
      })
    );
  });

  it('99. C4: catalog items.size() > 200 or oversized item fields rejected', async () => {
    const modDb = testEnv.authenticatedContext('mod1').firestore();
    await assertFails(
      setDoc(doc(modDb, 'catalog', 'categories'), {
        items: Array.from({ length: 201 }, (_, i) => ({ slug: `cat-${i}`, label_ru: `Cat ${i}` })),
        updated_by: 'mod1',
        updated_at: serverTimestamp(),
      })
    );
    await assertFails(
      setDoc(doc(modDb, 'catalog', 'tags'), {
        items: ['x'.repeat(81)],
        updated_by: 'mod1',
        updated_at: serverTimestamp(),
      })
    );
  });

  // --- C5: users self-update immutable adult_confirmed_at / terms_* ---
  it('100. C5: users self-update altering/nulling adult_confirmed_at or nulling terms_* fails', async () => {
    const now = Timestamp.now();
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await updateDoc(doc(ctx.firestore(), 'users', 'u1'), {
        adult_confirmed_at: now,
        terms_accepted_at: now,
        terms_version: '1.0',
      });
    });
    const db = testEnv.authenticatedContext('u1').firestore();
    await assertFails(
      updateDoc(doc(db, 'users', 'u1'), {
        adult_confirmed_at: null,
        updated_at: serverTimestamp(),
      })
    );
    await assertFails(
      updateDoc(doc(db, 'users', 'u1'), {
        adult_confirmed_at: Timestamp.fromMillis(Date.now() - 86_400_000),
        updated_at: serverTimestamp(),
      })
    );
    await assertFails(
      updateDoc(doc(db, 'users', 'u1'), {
        terms_accepted_at: null,
        updated_at: serverTimestamp(),
      })
    );
    await assertFails(
      updateDoc(doc(db, 'users', 'u1'), {
        terms_version: null,
        updated_at: serverTimestamp(),
      })
    );
  });

  it('101. C5: changing terms_version without terms_accepted_at == request.time fails; together succeeds', async () => {
    const now = Timestamp.now();
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await updateDoc(doc(ctx.firestore(), 'users', 'u1'), {
        adult_confirmed_at: now,
        terms_accepted_at: now,
        terms_version: '1.0',
      });
    });
    const db = testEnv.authenticatedContext('u1').firestore();
    await assertFails(
      updateDoc(doc(db, 'users', 'u1'), {
        terms_version: '2.0',
        updated_at: serverTimestamp(),
      })
    );
    await assertSucceeds(
      updateDoc(doc(db, 'users', 'u1'), {
        terms_version: '2.0',
        terms_accepted_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      })
    );
  });

  // --- C6: recentAuth() (auth_time <= 300s) ---
  it('102. C6: stale auth_time (>300s) rejected for role change & siteSettings write', async () => {
    const staleSuper = testEnv
      .authenticatedContext('super1', { auth_time: nowSec() - 600 })
      .firestore();
    const b1 = writeBatch(staleSuper);
    b1.update(doc(staleSuper, 'users', 'super2'), {
      role: 'admin',
      updated_at: serverTimestamp(),
      audit_id: 'aud-102a',
    });
    b1.update(doc(staleSuper, 'siteSettings', 'superadminCount'), {
      count: 1,
      target_uid: 'super2',
      updated_at: serverTimestamp(),
    });
    b1.set(doc(staleSuper, 'auditLog', 'aud-102a'), {
      actor_id: 'super1',
      actor_role: 'superadmin',
      action: 'user_role_changed',
      entity: 'users',
      entity_id: 'super2',
      created_at: serverTimestamp(),
    });
    await assertFails(b1.commit());

    const staleAdmin = testEnv
      .authenticatedContext('admin1', { auth_time: nowSec() - 600 })
      .firestore();
    const b2 = writeBatch(staleAdmin);
    b2.set(doc(staleAdmin, 'siteSettings', 'beta_status_ru'), {
      value: 'v2',
      updated_by: 'admin1',
      updated_at: serverTimestamp(),
      audit_id: 'aud-102b',
    });
    b2.set(doc(staleAdmin, 'auditLog', 'aud-102b'), {
      actor_id: 'admin1',
      actor_role: 'admin',
      action: 'site_setting_updated',
      entity: 'siteSettings',
      entity_id: 'beta_status_ru',
      created_at: serverTimestamp(),
    });
    await assertFails(b2.commit());
  });

  it('103. C6: stale auth_time rejected for staffInvites create/revoke & superadmin invite claim', async () => {
    const staleAdmin = testEnv
      .authenticatedContext('admin1', { auth_time: nowSec() - 600 })
      .firestore();
    const b1 = writeBatch(staleAdmin);
    b1.set(doc(staleAdmin, 'staffInvites', 'stale@example.org'), {
      email_normalized: 'stale@example.org',
      role: 'editor',
      invited_by: 'admin1',
      created_at: serverTimestamp(),
      expires_at: Timestamp.fromMillis(Date.now() + 86_400_000),
      used_at: null,
      used_by: null,
      revoked_at: null,
      audit_id: 'aud-103a',
    });
    b1.set(doc(staleAdmin, 'auditLog', 'aud-103a'), {
      actor_id: 'admin1',
      actor_role: 'admin',
      action: 'staff_invite_created',
      entity: 'staffInvites',
      entity_id: 'stale@example.org',
      created_at: serverTimestamp(),
    });
    await assertFails(b1.commit());

    const b2 = writeBatch(staleAdmin);
    b2.update(doc(staleAdmin, 'staffInvites', 'newstaff@example.org'), {
      revoked_at: serverTimestamp(),
      audit_id: 'aud-103b',
    });
    b2.set(doc(staleAdmin, 'auditLog', 'aud-103b'), {
      actor_id: 'admin1',
      actor_role: 'admin',
      action: 'staff_invite_revoked',
      entity: 'staffInvites',
      entity_id: 'newstaff@example.org',
      created_at: serverTimestamp(),
    });
    await assertFails(b2.commit());

    const staleClaim = testEnv
      .authenticatedContext('u1', {
        email: 'newsuper@example.org',
        email_verified: true,
        auth_time: nowSec() - 600,
      })
      .firestore();
    const b3 = writeBatch(staleClaim);
    b3.update(doc(staleClaim, 'users', 'u1'), { role: 'superadmin', updated_at: serverTimestamp() });
    b3.update(doc(staleClaim, 'staffInvites', 'newsuper@example.org'), {
      used_at: serverTimestamp(),
      used_by: 'u1',
    });
    b3.update(doc(staleClaim, 'siteSettings', 'superadminCount'), {
      count: 3,
      target_uid: 'u1',
      updated_at: serverTimestamp(),
    });
    await assertFails(b3.commit());
  });

  it('104. C6: stale auth_time rejected for readRequests create (deal_messages & user_email)', async () => {
    const staleMod = testEnv
      .authenticatedContext('mod1', { auth_time: nowSec() - 600 })
      .firestore();
    const id1 = readReqId('mod1', 'deal_messages', 'd1');
    const b1 = writeBatch(staleMod);
    b1.set(doc(staleMod, 'readRequests', id1), {
      staff_uid: 'mod1',
      target_type: 'deal_messages',
      target_id: 'd1',
      report_id: 'rep-open-d1',
      reason: 'Проверка открытой жалобы с просроченным входом',
      created_at: serverTimestamp(),
      audit_id: 'aud-104a',
    });
    b1.set(doc(staleMod, 'auditLog', 'aud-104a'), {
      actor_id: 'mod1',
      actor_role: 'moderator',
      action: 'deal_messages_read_requested',
      entity: 'readRequests',
      entity_id: id1,
      created_at: serverTimestamp(),
    });
    await assertFails(b1.commit());

    const staleAdmin = testEnv
      .authenticatedContext('admin1', { auth_time: nowSec() - 600 })
      .firestore();
    const id2 = readReqId('admin1', 'user_email', 'u1');
    const b2 = writeBatch(staleAdmin);
    b2.set(doc(staleAdmin, 'readRequests', id2), {
      staff_uid: 'admin1',
      target_type: 'user_email',
      target_id: 'u1',
      reason: 'Проверка e-mail с просроченным входом',
      created_at: serverTimestamp(),
      audit_id: 'aud-104b',
    });
    b2.set(doc(staleAdmin, 'auditLog', 'aud-104b'), {
      actor_id: 'admin1',
      actor_role: 'admin',
      action: 'user_email_reveal_requested',
      entity: 'readRequests',
      entity_id: id2,
      created_at: serverTimestamp(),
    });
    await assertFails(b2.commit());
  });

  it('105. C6: stale auth_time rejected for ban & sanctions create/lift', async () => {
    const staleMod = testEnv
      .authenticatedContext('mod1', { auth_time: nowSec() - 600 })
      .firestore();
    const b1 = writeBatch(staleMod);
    b1.update(doc(staleMod, 'users', 'u1'), {
      banned: true,
      banned_until: null,
      ban_reason: 'Нарушение правил',
      updated_at: serverTimestamp(),
      audit_id: 'aud-105a',
    });
    b1.set(doc(staleMod, 'auditLog', 'aud-105a'), {
      actor_id: 'mod1',
      actor_role: 'moderator',
      action: 'user_banned',
      entity: 'users',
      entity_id: 'u1',
      created_at: serverTimestamp(),
    });
    await assertFails(b1.commit());

    const b2 = writeBatch(staleMod);
    b2.set(doc(staleMod, 'sanctions', 's-stale'), {
      user_id: 'u1',
      kind: 'warning',
      reason: 'Предупреждение со старым входом',
      created_by: 'mod1',
      created_by_role: 'moderator',
      lifted_at: null,
      lifted_by: null,
      created_at: serverTimestamp(),
      updated_at: serverTimestamp(),
      audit_id: 'aud-105b',
    });
    b2.set(doc(staleMod, 'auditLog', 'aud-105b'), {
      actor_id: 'mod1',
      actor_role: 'moderator',
      action: 'sanction_applied',
      entity: 'sanctions',
      entity_id: 's-stale',
      created_at: serverTimestamp(),
    });
    await assertFails(b2.commit());

    const staleAdmin = testEnv
      .authenticatedContext('admin1', { auth_time: nowSec() - 600 })
      .firestore();
    const b3 = writeBatch(staleAdmin);
    b3.update(doc(staleAdmin, 'sanctions', 's-admin'), {
      lifted_by: 'admin1',
      lifted_at: serverTimestamp(),
      updated_at: serverTimestamp(),
      audit_id: 'aud-105c',
    });
    b3.set(doc(staleAdmin, 'auditLog', 'aud-105c'), {
      actor_id: 'admin1',
      actor_role: 'admin',
      action: 'sanction_lifted',
      entity: 'sanctions',
      entity_id: 's-admin',
      created_at: serverTimestamp(),
    });
    await assertFails(b3.commit());
  });

  // --- C7: Narrowed RBAC without MFA ---
  it('106. C7: editor cannot get/list users/{uid} (own & publicProfiles ok); moderator can', async () => {
    const edDb = testEnv.authenticatedContext('editor1').firestore();
    await assertFails(getDoc(doc(edDb, 'users', 'u1')));
    await assertFails(getDocs(collection(edDb, 'users')));
    await assertSucceeds(getDoc(doc(edDb, 'users', 'editor1')));
    await assertSucceeds(getDoc(doc(edDb, 'publicProfiles', 'u1')));

    const modDb = testEnv.authenticatedContext('mod1').firestore();
    await assertSucceeds(getDoc(doc(modDb, 'users', 'u1')));
    await assertSucceeds(getDocs(collection(modDb, 'users')));
  });

  it('107. C7: editor cannot write faq or catalog; moderator can', async () => {
    const edDb = testEnv.authenticatedContext('editor1').firestore();
    await assertFails(
      setDoc(doc(edDb, 'faq', 'faq-ed'), {
        question_ru: 'Вопрос',
        answer_ru: 'Ответ',
        published: true,
        updated_at: serverTimestamp(),
      })
    );
    await assertFails(
      setDoc(doc(edDb, 'catalog', 'categories'), {
        items: ['design'],
        updated_by: 'editor1',
        updated_at: serverTimestamp(),
      })
    );

    const modDb = testEnv.authenticatedContext('mod1').firestore();
    await assertSucceeds(
      setDoc(doc(modDb, 'faq', 'faq-mod'), {
        question_ru: 'Вопрос',
        answer_ru: 'Ответ',
        published: true,
        updated_at: serverTimestamp(),
      })
    );
    await assertSucceeds(
      setDoc(doc(modDb, 'catalog', 'categories'), {
        items: ['design'],
        updated_by: 'mod1',
        updated_at: serverTimestamp(),
      })
    );
  });

  it('108. C7: editor & moderator cannot create announcements (admin+ only); moderator can update', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'announcements', 'ann-existing'), {
        text_ru: 'Плановые работы',
        level: 'info',
        active: true,
        updated_at: Timestamp.now(),
      });
    });
    const edDb = testEnv.authenticatedContext('editor1').firestore();
    await assertFails(
      setDoc(doc(edDb, 'announcements', 'ann-ed'), {
        text_ru: 'Привет',
        level: 'info',
        active: true,
        updated_at: serverTimestamp(),
      })
    );
    const modDb = testEnv.authenticatedContext('mod1').firestore();
    await assertFails(
      setDoc(doc(modDb, 'announcements', 'ann-mod'), {
        text_ru: 'Привет',
        level: 'info',
        active: true,
        updated_at: serverTimestamp(),
      })
    );
    await assertSucceeds(
      updateDoc(doc(modDb, 'announcements', 'ann-existing'), {
        text_ru: 'Обновлённый текст',
        level: 'info',
        active: false,
        updated_at: serverTimestamp(),
      })
    );
    const adminDb = testEnv.authenticatedContext('admin1').firestore();
    await assertSucceeds(
      setDoc(doc(adminDb, 'announcements', 'ann-admin'), {
        text_ru: 'Новое объявление',
        level: 'info',
        active: true,
        updated_at: serverTimestamp(),
      })
    );
  });

  it('109. C7: editor cannot set/change companies.verified; moderator can', async () => {
    const edDb = testEnv.authenticatedContext('editor1').firestore();
    await assertFails(
      setDoc(doc(edDb, 'companies', 'c-ed-ver'), {
        name: 'Editor Verified Co',
        verified: true,
        logo_url: null,
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      })
    );
    await assertFails(
      updateDoc(doc(edDb, 'companies', 'c-other'), {
        verified: true,
        updated_at: serverTimestamp(),
      })
    );
    const modDb = testEnv.authenticatedContext('mod1').firestore();
    await assertSucceeds(
      updateDoc(doc(modDb, 'companies', 'c-other'), {
        verified: true,
        updated_at: serverTimestamp(),
      })
    );
  });

  // --- C8: moderator readRequests must reference open/in_review report ---
  it('110. C8: moderator readRequests for deal_messages without report_id fails', async () => {
    const modDb = testEnv.authenticatedContext('mod1', { auth_time: nowSec() }).firestore();
    const id = readReqId('mod1', 'deal_messages', 'd1');
    const b = writeBatch(modDb);
    b.set(doc(modDb, 'readRequests', id), {
      staff_uid: 'mod1',
      target_type: 'deal_messages',
      target_id: 'd1',
      reason: 'Чтение без ссылки на жалобу запрещено',
      created_at: serverTimestamp(),
      audit_id: 'aud-110',
    });
    b.set(doc(modDb, 'auditLog', 'aud-110'), {
      actor_id: 'mod1',
      actor_role: 'moderator',
      action: 'deal_messages_read_requested',
      entity: 'readRequests',
      entity_id: id,
      created_at: serverTimestamp(),
    });
    await assertFails(b.commit());
  });

  it('111. C8: moderator readRequests with resolved report or mismatched target_id fails', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'reports', 'rep-other-deal'), {
        reporter_id: 'u2',
        target_type: 'deal',
        target_id: 'd-inprog',
        reason: 'scam',
        details: 'Жалоба на другую сделку',
        status: 'open',
        created_at: Timestamp.now(),
        updated_at: Timestamp.now(),
      });
    });
    const modDb = testEnv.authenticatedContext('mod1', { auth_time: nowSec() }).firestore();
    for (const [suffix, reportId] of [
      ['closed', 'rep-closed-d1'],
      ['mismatch', 'rep-other-deal'],
    ]) {
      const id = readReqId('mod1', 'deal_messages', 'd1');
      const b = writeBatch(modDb);
      b.set(doc(modDb, 'readRequests', id), {
        staff_uid: 'mod1',
        target_type: 'deal_messages',
        target_id: 'd1',
        report_id: reportId,
        reason: `Проверка с неверной жалобой ${suffix}`,
        created_at: serverTimestamp(),
        audit_id: `aud-111-${suffix}`,
      });
      b.set(doc(modDb, 'auditLog', `aud-111-${suffix}`), {
        actor_id: 'mod1',
        actor_role: 'moderator',
        action: 'deal_messages_read_requested',
        entity: 'readRequests',
        entity_id: id,
        created_at: serverTimestamp(),
      });
      await assertFails(b.commit());
    }
  });

  it('112. C8: moderator readRequests with open matching report_id succeeds; admin without report_id succeeds', async () => {
    const modDb = testEnv.authenticatedContext('mod1', { auth_time: nowSec() }).firestore();
    const modId = readReqId('mod1', 'deal_messages', 'd1');
    const b1 = writeBatch(modDb);
    b1.set(doc(modDb, 'readRequests', modId), {
      staff_uid: 'mod1',
      target_type: 'deal_messages',
      target_id: 'd1',
      report_id: 'rep-open-d1',
      reason: 'Разбор открытой жалобы по сделке d1',
      created_at: serverTimestamp(),
      audit_id: 'aud-112a',
    });
    b1.set(doc(modDb, 'auditLog', 'aud-112a'), {
      actor_id: 'mod1',
      actor_role: 'moderator',
      action: 'deal_messages_read_requested',
      entity: 'readRequests',
      entity_id: modId,
      created_at: serverTimestamp(),
    });
    await assertSucceeds(b1.commit());

    const adminDb = testEnv.authenticatedContext('admin1', { auth_time: nowSec() }).firestore();
    const admId = readReqId('admin1', 'deal_messages', 'd1');
    const b2 = writeBatch(adminDb);
    b2.set(doc(adminDb, 'readRequests', admId), {
      staff_uid: 'admin1',
      target_type: 'deal_messages',
      target_id: 'd1',
      reason: 'Административная проверка по эскалации',
      created_at: serverTimestamp(),
      audit_id: 'aud-112b',
    });
    b2.set(doc(adminDb, 'auditLog', 'aud-112b'), {
      actor_id: 'admin1',
      actor_role: 'admin',
      action: 'deal_messages_read_requested',
      entity: 'readRequests',
      entity_id: admId,
      created_at: serverTimestamp(),
    });
    await assertSucceeds(b2.commit());
  });

  // --- C9: deal messages only in active statuses; sanctions target & null lifted_* ---
  it('113. C9: deal message in closed or cancelled deal fails', async () => {
    const db = testEnv.authenticatedContext('u2').firestore();
    for (const dealId of ['d-closed', 'd-cancelled']) {
      await resetRateLimit('u2');
      const b = writeBatch(db);
      b.set(doc(db, 'deals', dealId, 'messages', 'm-bad-status'), {
        deal_id: dealId,
        sender_id: 'u2',
        body: 'Попытка написать в завершённую сделку',
        created_at: serverTimestamp(),
      });
      b.set(doc(db, 'rateLimits', 'u2'), { last_message_at: serverTimestamp() }, { merge: true });
      await assertFails(b.commit());
    }
  });

  it('114. C9: sanctions create for non-existent user or equal/higher role fails', async () => {
    const modDb = testEnv.authenticatedContext('mod1', { auth_time: nowSec() }).firestore();
    for (const [sid, targetUid] of [
      ['s-ghost', 'no-such-user'],
      ['s-higher', 'admin1'],
      ['s-peer', 'mod1'],
    ]) {
      const b = writeBatch(modDb);
      b.set(doc(modDb, 'sanctions', sid), {
        user_id: targetUid,
        kind: 'warning',
        reason: 'Попытка санкции на недопустимую цель',
        created_by: 'mod1',
        created_by_role: 'moderator',
        lifted_at: null,
        lifted_by: null,
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
        audit_id: `aud-114-${sid}`,
      });
      b.set(doc(modDb, 'auditLog', `aud-114-${sid}`), {
        actor_id: 'mod1',
        actor_role: 'moderator',
        action: 'sanction_applied',
        entity: 'sanctions',
        entity_id: sid,
        created_at: serverTimestamp(),
      });
      await assertFails(b.commit());
    }
  });

  it('115. C9: sanctions create with pre-filled lifted_* or lift_reason fails', async () => {
    const modDb = testEnv.authenticatedContext('mod1', { auth_time: nowSec() }).firestore();
    for (const [sid, extra] of [
      ['s-lift1', { lifted_by: 'mod1' }],
      ['s-lift2', { lifted_at: serverTimestamp() }],
      ['s-lift3', { lift_reason: 'already lifted' }],
    ]) {
      const b = writeBatch(modDb);
      b.set(doc(modDb, 'sanctions', sid), {
        user_id: 'u1',
        kind: 'warning',
        reason: 'Предупреждение с предзаполненным снятием',
        created_by: 'mod1',
        created_by_role: 'moderator',
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
        audit_id: `aud-115-${sid}`,
        ...extra,
      });
      b.set(doc(modDb, 'auditLog', `aud-115-${sid}`), {
        actor_id: 'mod1',
        actor_role: 'moderator',
        action: 'sanction_applied',
        entity: 'sanctions',
        entity_id: sid,
        created_at: serverTimestamp(),
      });
      await assertFails(b.commit());
    }
  });

  // --- C10: logo_url allowlist ---
  it('116. C10: companies arbitrary external logo_url fails when allowlist absent', async () => {
    const modDb = testEnv.authenticatedContext('mod1').firestore();
    await assertFails(
      setDoc(doc(modDb, 'companies', 'c-ext-logo'), {
        name: 'External Logo Co',
        logo_url: 'https://evil-tracker.example.org/pixel.png',
        verified: false,
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      })
    );
  });

  it('117. C10: companies logo_url null succeeds; allowlisted domain succeeds', async () => {
    const modDb = testEnv.authenticatedContext('mod1').firestore();
    await assertSucceeds(
      setDoc(doc(modDb, 'companies', 'c-null-logo'), {
        name: 'Monogram Co',
        logo_url: null,
        verified: false,
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      })
    );

    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await updateDoc(doc(ctx.firestore(), 'siteSettings', 'public'), {
        allowed_logo_domains: ['cdn.jobfinder.uz'],
      });
    });
    await assertSucceeds(
      setDoc(doc(modDb, 'companies', 'c-allow-logo'), {
        name: 'CDN Logo Co',
        logo_url: 'https://cdn.jobfinder.uz/logos/co.png',
        verified: false,
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      })
    );
    await assertFails(
      setDoc(doc(modDb, 'companies', 'c-deny-logo'), {
        name: 'Denied Logo Co',
        logo_url: 'https://cdn.jobfinder.uz.evil.org/x.png',
        verified: false,
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      })
    );
  });

  // --- C11: Reserved words in display_name ---
  it('118. C11: reserved words in display_name rejected on users', async () => {
    const reserved = [
      'Admin',
      'Administrator',
      'Moderator',
      'Support',
      'JobFinder',
      'Админ',
      'АДМИН',
      'Модератор',
      'Поддержка',
      'Администрация',
    ];
    const db = testEnv.authenticatedContext('u1').firestore();
    for (const name of reserved) {
      await assertFails(
        updateDoc(doc(db, 'users', 'u1'), {
          display_name: name,
          updated_at: serverTimestamp(),
        })
      );
    }
  });

  it('119. C11: reserved words in display_name rejected on publicProfiles', async () => {
    const reserved = ['SuperAdmin', 'JobFinder Official', 'администрация сайта', 'SUPPORT'];
    const db = testEnv.authenticatedContext('u2').firestore();
    for (const name of reserved) {
      await assertFails(
        setDoc(doc(db, 'publicProfiles', 'u2'), {
          display_name: name,
          updated_at: serverTimestamp(),
        })
      );
    }
  });

  // --- C12: Cold-start initial state matching docs/FIREBASE_SETUP.md ---
  it('120. C12: cold-start console bootstrap state supports invite, 2nd superadmin & last-superadmin protection', async () => {
    await testEnv.clearFirestore();
    const ownerUid = 'owner-uid';
    const secondUid = 'second-uid';
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      const now = Timestamp.now();
      await setDoc(doc(db, 'siteSettings', 'public'), {
        ok: true,
        teen_stage_enabled: false,
        allowed_logo_domains: [],
      });
      await setDoc(doc(db, 'siteSettings', 'superadminCount'), {
        count: 1,
        target_uid: ownerUid,
        updated_at: now,
      });
      await setDoc(doc(db, 'users', ownerUid), {
        role: 'superadmin',
        display_name: 'Project Owner',
        banned: false,
        banned_until: null,
        ban_reason: null,
        adult_confirmed_at: now,
        terms_accepted_at: now,
        terms_version: '1.0',
        locale: 'ru',
        account_status: 'active',
        deletion_requested_at: null,
        created_at: now,
        updated_at: now,
      });
      await setDoc(doc(db, 'publicProfiles', ownerUid), {
        display_name: 'Project Owner',
        updated_at: now,
      });
      await setDoc(doc(db, 'usersPrivate', ownerUid), {
        uid: ownerUid,
        email: 'owner@example.org',
        email_normalized: 'owner@example.org',
        updated_at: now,
      });
    });

    const ownerDb = testEnv
      .authenticatedContext(ownerUid, {
        email: 'owner@example.org',
        email_verified: true,
        auth_time: nowSec(),
      })
      .firestore();

    // 1. Last superadmin cannot mark self pending_deletion when count == 1
    await assertFails(
      updateDoc(doc(ownerDb, 'users', ownerUid), {
        account_status: 'pending_deletion',
        updated_at: serverTimestamp(),
      })
    );

    // 2. Owner invites second superadmin atomically with auditLog
    const invBatch = writeBatch(ownerDb);
    invBatch.set(doc(ownerDb, 'staffInvites', 'second@example.org'), {
      email_normalized: 'second@example.org',
      role: 'superadmin',
      invited_by: ownerUid,
      confirm_superadmin: true,
      created_at: serverTimestamp(),
      expires_at: Timestamp.fromMillis(Date.now() + 7 * 86_400_000),
      used_at: null,
      used_by: null,
      revoked_at: null,
      audit_id: 'aud-120-inv',
    });
    invBatch.set(doc(ownerDb, 'auditLog', 'aud-120-inv'), {
      actor_id: ownerUid,
      actor_role: 'superadmin',
      action: 'staff_invite_created',
      entity: 'staffInvites',
      entity_id: 'second@example.org',
      created_at: serverTimestamp(),
    });
    await assertSucceeds(invBatch.commit());

    // 3. Second user registers and claims the superadmin invite (count 1 -> 2)
    const secondDb = testEnv
      .authenticatedContext(secondUid, {
        email: 'second@example.org',
        email_verified: true,
        auth_time: nowSec(),
      })
      .firestore();
    await assertSucceeds(
      setDoc(doc(secondDb, 'users', secondUid), {
        role: 'user',
        display_name: 'Second Lead',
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
    const claimBatch = writeBatch(secondDb);
    claimBatch.update(doc(secondDb, 'users', secondUid), {
      role: 'superadmin',
      updated_at: serverTimestamp(),
    });
    claimBatch.update(doc(secondDb, 'staffInvites', 'second@example.org'), {
      used_at: serverTimestamp(),
      used_by: secondUid,
    });
    claimBatch.update(doc(secondDb, 'siteSettings', 'superadminCount'), {
      count: 2,
      target_uid: secondUid,
      updated_at: serverTimestamp(),
    });
    await assertSucceeds(claimBatch.commit());

    // 4. Owner demotes second superadmin (count 2 -> 1)
    const demoteBatch = writeBatch(ownerDb);
    demoteBatch.update(doc(ownerDb, 'users', secondUid), {
      role: 'admin',
      updated_at: serverTimestamp(),
      audit_id: 'aud-120-dem',
    });
    demoteBatch.update(doc(ownerDb, 'siteSettings', 'superadminCount'), {
      count: 1,
      target_uid: secondUid,
      updated_at: serverTimestamp(),
    });
    demoteBatch.set(doc(ownerDb, 'auditLog', 'aud-120-dem'), {
      actor_id: ownerUid,
      actor_role: 'superadmin',
      action: 'user_role_changed',
      entity: 'users',
      entity_id: secondUid,
      created_at: serverTimestamp(),
    });
    await assertSucceeds(demoteBatch.commit());

    // 5. Cannot drop count below 1 or demote last superadmin
    const badDemote = writeBatch(ownerDb);
    badDemote.update(doc(ownerDb, 'users', ownerUid), {
      role: 'admin',
      updated_at: serverTimestamp(),
      audit_id: 'aud-120-bad',
    });
    badDemote.update(doc(ownerDb, 'siteSettings', 'superadminCount'), {
      count: 0,
      target_uid: ownerUid,
      updated_at: serverTimestamp(),
    });
    badDemote.set(doc(ownerDb, 'auditLog', 'aud-120-bad'), {
      actor_id: ownerUid,
      actor_role: 'superadmin',
      action: 'user_role_changed',
      entity: 'users',
      entity_id: ownerUid,
      created_at: serverTimestamp(),
    });
    await assertFails(badDemote.commit());
  });
});
