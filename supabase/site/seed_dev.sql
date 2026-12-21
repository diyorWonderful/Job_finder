-- =============================================================================
-- ⚠️ WARNING: DEV ONLY! DO NOT RUN ON PRODUCTION DATABASE! ⚠️
-- JobFinder Site — Development Seed Data (`site` schema, `is_demo = true`)
-- =============================================================================

insert into site.categories (slug, name_ru, name_uz) values
  ('design', 'Дизайн', 'Dizayn'),
  ('code', 'Код и вёрстка', 'Kod va verstka'),
  ('translate', 'Переводы', 'Tarjimalar'),
  ('content', 'Тексты и контент', 'Matn va kontent')
on conflict (slug) do nothing;

insert into site.cities (slug, name_ru, name_uz) values
  ('tashkent', 'Ташкент', 'Toshkent'),
  ('samarkand', 'Самарканд', 'Samarqand'),
  ('bukhara', 'Бухара', 'Buxoro')
on conflict (slug) do nothing;

insert into site.tags (slug, name_ru, name_uz) values
  ('figma', 'Figma', 'Figma'),
  ('python', 'Python', 'Python'),
  ('html-css', 'HTML/CSS', 'HTML/CSS'),
  ('ru-uz', 'RU/UZ', 'RU/UZ')
on conflict (slug) do nothing;

insert into site.companies (id, name, website, verified, verification_status, verification_note)
values (
  '00000000-0000-4000-8000-000000000101',
  'Demo Studio (DEV)',
  'https://example.com',
  false,
  'pending',
  'DEV seed only — not a real company'
)
on conflict (id) do nothing;

insert into site.vacancies (
  id, slug, company_id, title_ru, title_uz, summary_ru, description_ru,
  work_format, employment_type, city, salary_visible, category, tags,
  min_age, status, is_demo, published_at, valid_through
) values
  (
    '00000000-0000-4000-8000-000000000201',
    'dev-demo-banner-designer',
    '00000000-0000-4000-8000-000000000101',
    'Пример: Дизайнер обложек (DEV)',
    'Namuna: Muqova dizayneri (DEV)',
    'Тестовая карточка для локальной разработки.',
    'Описание тестовой вакансии (is_demo = true). Не использовать на боевой базе.',
    'remote', 'project', 'Ташкент', false, 'design', array['figma'],
    18, 'published', true, now(), now() + interval '30 days'
  ),
  (
    '00000000-0000-4000-8000-000000000202',
    'dev-demo-draft-vacancy',
    '00000000-0000-4000-8000-000000000101',
    'Пример: Черновик вакансии (DEV)',
    null,
    'Не виден публично.',
    'Черновик для проверки RLS (status = draft, is_demo = true).',
    'office', 'part', 'Самарканд', false, 'code', array['html-css'],
    18, 'draft', true, null, now() + interval '30 days'
  )
on conflict (id) do nothing;

insert into site.faq_items (id, question_ru, question_uz, answer_ru, answer_uz, sort_order, published)
values (
  '00000000-0000-4000-8000-000000000301',
  'Тестовый вопрос (DEV)',
  'Sinov savoli (DEV)',
  'Тестовый ответ для проверки редактора FAQ.',
  'FAQ muharririni tekshirish uchun sinov javobi.',
  1,
  false
)
on conflict (id) do nothing;
