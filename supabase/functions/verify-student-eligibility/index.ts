// Supabase Edge Function: verify-student-eligibility
// Verifies College Roll Number + College Email against student_roster
// using the server-side SUPABASE_SERVICE_ROLE_KEY (never exposed to frontend).
//
// Deploy with: supabase functions deploy verify-student-eligibility --no-verify-jwt

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

// Lightweight per-isolate rate limiter (use Upstash/Redis or DB table for multi-region prod)
const attemptLog = new Map<string, number[]>();
const WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_ATTEMPTS = 8;

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const recent = (attemptLog.get(key) ?? []).filter(ts => now - ts < WINDOW_MS);
  if (recent.length >= MAX_ATTEMPTS) return true;
  recent.push(now);
  attemptLog.set(key, recent);
  return false;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(
      JSON.stringify({ eligible: false, error: 'Method not allowed' }),
      { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  try {
    const { rollNumber, email } = await req.json();
    const cleanRoll = String(rollNumber ?? '').trim().toUpperCase();
    const cleanEmail = String(email ?? '').trim().toLowerCase();

    if (!cleanRoll || !cleanEmail) {
      return new Response(
        JSON.stringify({ eligible: false, error: 'Roll Number and College Email ID are required.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const clientIp = req.headers.get('x-forwarded-for') ?? 'unknown';
    if (isRateLimited(`${clientIp}:${cleanEmail}`)) {
      return new Response(
        JSON.stringify({
          eligible: false,
          error: 'Too many OTP requests. Please wait 10 minutes before trying again.',
        }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

    if (!supabaseUrl || !serviceRoleKey) {
      return new Response(
        JSON.stringify({ eligible: false, error: 'Server authentication service is not configured.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: student, error } = await adminClient
      .from('student_roster')
      .select('id, roll_number, email, full_name, department, is_active')
      .ilike('roll_number', cleanRoll)
      .ilike('email', cleanEmail)
      .maybeSingle();

    if (error) {
      console.error('Roster lookup error:', error.message);
      return new Response(
        JSON.stringify({ eligible: false, error: 'Unable to verify student record right now.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Generic error prevents leaking which field matched
    if (!student || !student.is_active) {
      return new Response(
        JSON.stringify({
          eligible: false,
          error: 'No active student record matches that Roll Number and College Email ID. Contact the library office.',
        }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({
        eligible: true,
        roll_number: student.roll_number,
        department: student.department,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    console.error('verify-student-eligibility error:', err);
    return new Response(
      JSON.stringify({ eligible: false, error: 'Invalid request payload.' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
