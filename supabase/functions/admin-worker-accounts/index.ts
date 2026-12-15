// BAHI PAY - server-side worker account management.
// Deploy as Edge Function named: admin-worker-accounts
// The publishable/anon key stays in the browser. Secret/service key is read only here from Supabase environment.

import { createClient } from 'npm:@supabase/supabase-js@2'

const AUTH_DOMAIN = 'bahipay.local'
const BAN_DURATION = '876000h' // about 100 years; lifted with ban_duration: 'none'
const USER_SEARCH_PER_PAGE = 1000
const USER_SEARCH_MAX_PAGES = 20
const MIN_PASSWORD_LENGTH = 8

class HttpError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

function corsHeaders(req: Request): Record<string, string> {
  const configured = String(Deno.env.get('ALLOWED_ORIGINS') || '')
    .split(',')
    .map(function (s) { return s.trim() })
    .filter(function (s) { return s.length > 0 && s !== '*' })
  if (!configured.length) {
    console.error('ALLOWED_ORIGINS is not configured; refusing unsafe CORS setup')
    throw new HttpError(500, 'إعداد الدالة غير آمن: لم يتم ضبط قائمة المواقع المسموح بها.')
  }
  const origin = req.headers.get('Origin') || ''
  if (!origin || configured.indexOf(origin) < 0) {
    throw new HttpError(403, 'الأصل غير مسموح بالوصول.')
  }
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  }
}

function json(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, 'Content-Type': 'application/json' },
  })
}

function keyMap(value: string | undefined): Record<string, unknown> {
  try {
    const parsed = JSON.parse(value || '{}')
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

function env() {
  const url = Deno.env.get('SUPABASE_URL') || ''
  const publishableKeys = keyMap(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS'))
  const secretKeys = keyMap(Deno.env.get('SUPABASE_SECRET_KEYS'))
  const anon =
    Deno.env.get('SUPABASE_ANON_KEY') ||
    String(publishableKeys.default || '') ||
    String(Deno.env.get('SUPABASE_PUBLISHABLE_KEY') || '')
  const secret =
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ||
    Deno.env.get('SUPABASE_SECRET_KEY') ||
    String(secretKeys.default || '') ||
    ''
  return { url, anon, secret }
}

function cleanUsername(value: unknown) {
  return String(value ?? '').trim().toLowerCase()
}

function validUsername(value: string) {
  return /^[a-z0-9_-]{3,30}$/.test(value)
}

function validWorkerId(value: string) {
  return /^[A-Za-z0-9_-]{1,120}$/.test(value)
}

function failMessage(error: unknown) {
  const e = error as { message?: string; error_description?: string }
  return e?.message || e?.error_description || String(error)
}

async function must<T>(
  query: PromiseLike<{ data: T | null; error: any }>,
  label: string,
): Promise<T | null> {
  const res = await query
  if (res.error) {
    console.error(label + ':', failMessage(res.error))
    throw new HttpError(500, 'تعذر إتمام العملية. حدث خطأ في قاعدة البيانات.')
  }
  return res.data ?? null
}

// Prefer profiles/workers lookups. Auth listing is only a fallback and is strictly bounded.
async function findAuthUserByEmail(admin: any, email: string) {
  const target = email.toLowerCase()
  for (let page = 1; page <= USER_SEARCH_MAX_PAGES; page++) {
    const { data, error } = await admin.auth.admin.listUsers({
      page,
      perPage: USER_SEARCH_PER_PAGE,
    })
    if (error) {
      console.error('listUsers:', failMessage(error))
      throw new HttpError(500, 'تعذر البحث في حسابات المصادقة.')
    }
    const users = data?.users || []
    const found = users.find(
      (u: any) => String(u.email || '').toLowerCase() === target,
    )
    if (found) return found
    if (users.length < USER_SEARCH_PER_PAGE) return null
  }
  console.error('listUsers: reached page limit without a match')
  throw new HttpError(409, 'تعذر تأكيد اسم المستخدم ضمن حد البحث المسموح. لم يتم إجراء أي تغيير.')
}

function authWriteError(error: unknown): HttpError {
  const msg = failMessage(error)
  if (/already|exists|registered/i.test(msg)) {
    return new HttpError(409, 'اسم المستخدم مستخدم بالفعل.')
  }
  console.error('auth write:', msg)
  return new HttpError(500, 'تعذر تحديث حساب المصادقة.')
}

function parseAndValidate(body: any) {
  const action = String(body.action || '')
  if (['create', 'update', 'delete'].indexOf(action) < 0) {
    throw new HttpError(400, 'عملية غير معروفة.')
  }

  const workerId = String(body.workerId || '').trim()
  if (!validWorkerId(workerId)) {
    throw new HttpError(400, 'معرّف العامل غير صالح.')
  }

  let username = ''
  if (body.username !== undefined && body.username !== null) {
    username = cleanUsername(body.username)
    if (!validUsername(username)) {
      throw new HttpError(400, 'اسم المستخدم غير صالح. استخدم 3-30 حرفاً لاتينياً أو رقماً أو _ أو -.')
    }
  }
  if (username === 'admin') {
    throw new HttpError(400, 'اسم المستخدم محجوز للمدير.')
  }

  let name = ''
  if (body.name !== undefined && body.name !== null) {
    name = String(body.name).trim()
    if (!name || name.length > 100) {
      throw new HttpError(400, 'اسم العامل يجب أن يكون بين 1 و100 حرف.')
    }
  }

  // Role is free text in the existing UI. Absent means "keep existing" on update
  // and empty on create; an explicitly sent value (including '') is applied as-is.
  let role: string | undefined
  if (body.role !== undefined && body.role !== null) {
    role = String(body.role).trim()
    if (role.length > 100) {
      throw new HttpError(400, 'الدور طويل جداً.')
    }
  }

  let active: boolean | undefined
  if (body.active !== undefined && body.active !== null) {
    if (typeof body.active !== 'boolean') {
      throw new HttpError(400, 'قيمة التفعيل غير صالحة.')
    }
    active = body.active
  }

  let password: string | null = null
  if (body.password !== undefined && body.password !== null && body.password !== '') {
    password = String(body.password)
    if (password.length < MIN_PASSWORD_LENGTH) {
      throw new HttpError(400, 'كلمة المرور يجب أن تكون 8 أحرف على الأقل.')
    }
  }

  if (action === 'create') {
    if (!name) throw new HttpError(400, 'اسم العامل مطلوب.')
    if (!username) throw new HttpError(400, 'اسم المستخدم مطلوب.')
    if (!password) throw new HttpError(400, 'كلمة المرور مطلوبة (8 أحرف على الأقل).')
  }
  if (action === 'update') {
    if (!name) throw new HttpError(400, 'اسم العامل مطلوب.')
    if (!username) throw new HttpError(400, 'اسم المستخدم مطلوب.')
  }

  return { action, workerId, username, name, role, active, password }
}

async function resolveTarget(admin: any, workerId: string) {
  const ownProfile = await must(
    admin
      .from('profiles')
      .select('id,role,worker_id,username')
      .eq('worker_id', workerId)
      .maybeSingle(),
    'own profile',
  )
  if (ownProfile && ownProfile.role !== 'worker') {
    throw new HttpError(409, 'ارتباط الحساب بالعامل غير صالح.')
  }
  const ownWorker = await must(
    admin.from('workers').select('*').eq('id', workerId).maybeSingle(),
    'own worker',
  )
  return { ownProfile: ownProfile || null, ownWorker: ownWorker || null }
}

async function assertNoConflicts(
  admin: any,
  workerId: string,
  username: string,
  ownProfile: any,
) {
  const profileByUsername = await must(
    admin
      .from('profiles')
      .select('id,worker_id,role')
      .eq('username', username)
      .maybeSingle(),
    'profile by username',
  )
  if (profileByUsername && profileByUsername.id !== ownProfile?.id) {
    throw new HttpError(409, 'اسم المستخدم مستخدم بالفعل.')
  }
  const workerByUsername = await must(
    admin.from('workers').select('id').eq('username', username).maybeSingle(),
    'worker by username',
  )
  if (workerByUsername && workerByUsername.id !== workerId) {
    throw new HttpError(409, 'اسم المستخدم مستخدم بالفعل.')
  }
}

async function createNewAuthUser(
  admin: any,
  email: string,
  username: string,
  name: string,
  password: string,
) {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { username, name },
  })
  if (error) throw authWriteError(error)
  const id = data?.user?.id || ''
  if (!id) {
    console.error('createUser: no user id returned')
    throw new HttpError(500, 'تعذر إنشاء حساب المصادقة.')
  }
  return id
}

async function restoreRows(
  admin: any,
  workerId: string,
  profileUserId: string,
  workerSnapshot: any,
  profileSnapshot: any,
): Promise<boolean> {
  let ok = true
  try {
    if (workerSnapshot) {
      const { error } = await admin.from('workers').upsert(workerSnapshot, { onConflict: 'id' })
      if (error) { console.error('rollback worker:', failMessage(error)); ok = false }
    } else {
      const { error } = await admin.from('workers').delete().eq('id', workerId)
      if (error) { console.error('rollback worker delete:', failMessage(error)); ok = false }
    }
    if (profileSnapshot) {
      const { error } = await admin.from('profiles').upsert(profileSnapshot, { onConflict: 'id' })
      if (error) { console.error('rollback profile:', failMessage(error)); ok = false }
    } else if (profileUserId) {
      const { error } = await admin.from('profiles').delete().eq('id', profileUserId)
      if (error) { console.error('rollback profile delete:', failMessage(error)); ok = false }
    }
  } catch (err) {
    console.error('rollback failed:', failMessage(err))
    ok = false
  }
  return ok
}

async function applyWorker(admin: any, v: any, cors: Record<string, string>) {
  const email = `${v.username}@${AUTH_DOMAIN}`
  const { ownProfile, ownWorker } = await resolveTarget(admin, v.workerId)
  await assertNoConflicts(admin, v.workerId, v.username, ownProfile)

  let userId = ownProfile?.id || ''
  const createdHere = !userId

  if (createdHere) {
    // No linked profile: never adopt or overwrite an unlinked Auth account.
    const existing = await findAuthUserByEmail(admin, email)
    if (existing) throw new HttpError(409, 'اسم المستخدم مستخدم بالفعل.')
    if (!v.password) throw new HttpError(400, 'كلمة المرور مطلوبة لإنشاء الحساب.')
  } else if (ownProfile.username !== v.username) {
    const existing = await findAuthUserByEmail(admin, email)
    if (existing && existing.id !== userId) {
      throw new HttpError(409, 'اسم المستخدم مستخدم بالفعل.')
    }
  }

  const desiredActive = v.active !== undefined ? v.active : ownWorker?.active !== false
  const desiredRole = v.role !== undefined ? v.role : (ownWorker ? String(ownWorker.role || '') : '')
  const workerSnapshot = ownWorker ? JSON.parse(JSON.stringify(ownWorker)) : null
  const profileSnapshot = ownProfile ? JSON.parse(JSON.stringify(ownProfile)) : null
  let newUserId = userId

  try {
    if (createdHere) {
      newUserId = await createNewAuthUser(admin, email, v.username, v.name, v.password as string)
    }

    await must(
      admin.from('workers').upsert(
        {
          id: v.workerId,
          name: v.name,
          role: desiredRole,
          username: v.username,
          active: desiredActive,
        },
        { onConflict: 'id' },
      ),
      'upsert worker',
    )

    await must(
      admin.from('profiles').upsert(
        {
          id: newUserId,
          role: 'worker',
          worker_id: v.workerId,
          username: v.username,
        },
        { onConflict: 'id' },
      ),
      'upsert profile',
    )

    // Auth is written last: a failure here cannot leave a changed password with stale rows.
    const attrs: Record<string, unknown> = {
      user_metadata: { username: v.username, name: v.name },
      ban_duration: desiredActive ? 'none' : BAN_DURATION,
    }
    if (ownProfile?.username !== v.username) attrs.email = email
    if (v.password) attrs.password = v.password

    const { error } = await admin.auth.admin.updateUserById(newUserId, attrs)
    if (error) throw authWriteError(error)

    return json(
      {
        ok: true,
        user_id: newUserId,
        worker_id: v.workerId,
        username: v.username,
        active: desiredActive,
        auth_ban: desiredActive ? 'lifted' : 'applied',
      },
      200,
      cors,
    )
  } catch (err) {
    // Compensation only for an account created inside this same request.
    let rollbackOk = true
    if (createdHere && newUserId) {
      try {
        const del = await admin.auth.admin.deleteUser(newUserId)
        if (del.error) {
          console.error('rollback auth user failed:', failMessage(del.error))
          rollbackOk = false
        }
      } catch (e) {
        console.error('rollback auth user failed:', failMessage(e))
        rollbackOk = false
      }
    }
    const rowsOk = await restoreRows(admin, v.workerId, newUserId, workerSnapshot, profileSnapshot)
    if (!rowsOk) rollbackOk = false
    if (err instanceof HttpError && !rollbackOk) {
      throw new HttpError(500, 'تعذر إتمام العملية؛ حدث خطأ أثناء التراجع. يرجى مراجعة العامل من لوحة المدير.')
    }
    throw err
  }
}

async function disableWorker(admin: any, v: any, cors: Record<string, string>) {
  const snapshot = await must(
    admin.from('workers').select('*').eq('id', v.workerId).maybeSingle(),
    'worker before disable',
  )
  if (!snapshot) throw new HttpError(404, 'العامل غير موجود.')
  const ownProfile = await must(
    admin.from('profiles').select('id,worker_id,role').eq('worker_id', v.workerId).maybeSingle(),
    'profile before disable',
  )
  if (ownProfile && ownProfile.role !== 'worker') {
    throw new HttpError(409, 'ارتباط الحساب بالعامل غير صالح.')
  }
  const wasActive = snapshot.active !== false

  await must(
    admin.from('workers').update({ active: false }).eq('id', v.workerId),
    'disable worker',
  )

  if (!ownProfile) {
    return json(
      { ok: true, worker_id: v.workerId, active: false, auth_ban: 'skipped_no_account' },
      200,
      cors,
    )
  }

  const { error } = await admin.auth.admin.updateUserById(ownProfile.id, {
    ban_duration: BAN_DURATION,
  })
  if (error) {
    console.error('ban duration:', failMessage(error))
    let restored = false
    try {
      const { error: restoreError } = await admin
        .from('workers')
        .update({ active: wasActive })
        .eq('id', v.workerId)
      if (restoreError) {
        console.error('restore active failed:', failMessage(restoreError))
      } else {
        const check = await must(
          admin.from('workers').select('active').eq('id', v.workerId).maybeSingle(),
          'verify restore',
        )
        restored = !!check && check.active === wasActive
        if (!restored) console.error('restore verify failed: unexpected active value')
      }
    } catch (e) {
      console.error('restore check failed:', failMessage(e))
    }
    if (restored) {
      throw new HttpError(500, 'تعذر تعطيل حساب العامل. تمت إعادة حالته السابقة.')
    }
    throw new HttpError(500, 'تعذر تعطيل حساب العامل. فشلت إعادة الحالة؛ يرجى مراجعة العامل من لوحة المدير.')
  }

  return json(
    { ok: true, worker_id: v.workerId, active: false, auth_ban: 'applied' },
    200,
    cors,
  )
}

Deno.serve(async (req) => {
  let cors: Record<string, string> = { Vary: 'Origin' }
  try {
    cors = corsHeaders(req)
    if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

    const { url, anon, secret } = env()
    if (!url || !anon || !secret || secret === anon) {
      console.error('Edge Function keys missing or secret equals publishable key')
      return json(
        { error: 'Edge Function غير مضبوط: تأكد من توفر مفاتيح Supabase في البيئة.' },
        500,
        cors,
      )
    }

    const authHeader = req.headers.get('Authorization') || ''
    const match = authHeader.match(/^Bearer\s+(.+)$/i)
    if (!match) return json({ error: 'مطلوب تسجيل الدخول.' }, 401, cors)
    const jwt = match[1].trim()

    // This client carries the caller JWT so PostgREST applies RLS as the signed-in admin.
    const caller = createClient(url, anon, {
      global: { headers: { Authorization: `Bearer ${jwt}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const { data: userData, error: userError } = await caller.auth.getUser(jwt)
    if (userError || !userData?.user) {
      return json({ error: 'جلسة غير صالحة.' }, 401, cors)
    }

    const callerProfile = await must(
      caller
        .from('profiles')
        .select('role')
        .eq('id', userData.user.id)
        .maybeSingle(),
      'caller profile',
    )
    if (!callerProfile || callerProfile.role !== 'admin') {
      return json({ error: 'هذه العملية مخصصة للمدير فقط.' }, 403, cors)
    }

    const admin = createClient(url, secret, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const parsed = await req.json().catch(() => null)
    const body = parsed && typeof parsed === 'object' ? parsed : {}
    const v = parseAndValidate(body)

    if (v.action === 'delete') return await disableWorker(admin, v, cors)
    return await applyWorker(admin, v, cors)
  } catch (err) {
    if (err instanceof HttpError) {
      return json({ error: err.message }, err.status, cors)
    }
    console.error('unexpected error:', failMessage(err))
    return json({ error: 'تعذر إتمام العملية.' }, 500, cors)
  }
})
