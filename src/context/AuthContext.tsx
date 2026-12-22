import { createContext, useContext, useEffect, useState } from 'react';
import type { User, Session } from '@supabase/supabase-js';
import { supabase, supabaseConfigured } from '../lib/supabase';

const ENROLLMENT_TOKEN_KEY = 'whoop-enrollment-token';

interface StaffProfile {
  id: string;
  email: string;
  full_name: string;
  title: string | null;
  primary_site: string | null;
}

interface StudyRole {
  study_id: string;
  study_slug: string;
  role: string;
  site_scope: string | null;
}

export interface ResidentProfile {
  id: string;
  study_id: string;
  study_participant_id: string;
  email: string;
  full_name: string;
  primary_site: string | null;
  pgy_level: number | null;
  program: string | null;
  enrollment_date: string | null;
  auth_user_id: string | null;
  demographics_completed: boolean | null;
  baseline_completed: boolean | null;
  phone: string | null;
}

interface AuthState {
  user: User | null;
  session: Session | null;
  staff: StaffProfile | null;
  studyRoles: StudyRole[];
  residentProfile: ResidentProfile | null;
  userType: 'staff' | 'resident' | null;
  isResident: boolean;
  loading: boolean;
  signIn: (email: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  hasRole: (studySlug: string, minRole?: string) => boolean;
  getRoleForStudy: (studySlug: string) => string | null;
}

const ROLE_HIERARCHY = ['super_admin', 'research_admin', 'site_coordinator', 'research_assistant', 'statistician'];

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [staff, setStaff] = useState<StaffProfile | null>(null);
  const [studyRoles, setStudyRoles] = useState<StudyRole[]>([]);
  const [residentProfile, setResidentProfile] = useState<ResidentProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const userType: 'staff' | 'resident' | null = staff ? 'staff' : residentProfile ? 'resident' : null;
  const isResident = !!residentProfile;

  async function loadResidentProfile(userId: string, current: () => boolean, linkedOnly = false) {
    const selectFields = 'id, study_id, study_participant_id, email, full_name, primary_site, pgy_level, program, enrollment_date, auth_user_id, demographics_completed, baseline_completed, phone';

    // First try by auth_user_id
    const { data: byId, error } = await supabase
      .from('burnout_participants')
      .select(selectFields)
      .eq('auth_user_id', userId)
      .eq('status', 'active')
      .maybeSingle();

    if (!current()) return;
    if (error || (linkedOnly && !byId)) {
      setResidentProfile(null);
      return;
    }

    if (byId) {
      setResidentProfile(byId);
      return;
    }

    // Not found by auth_user_id — call server endpoint to link by email
    // (server uses service role to bypass RLS)
    try {
      const session = await supabase.auth.getSession();
      const token = session.data.session?.access_token;
      if (token && current() && session.data.session?.user.id === userId) {
        let enrollmentToken: string | null = null;
        try {
          enrollmentToken = localStorage.getItem(ENROLLMENT_TOKEN_KEY);
        } catch {
          enrollmentToken = null;
        }

        const res = await fetch('/api/link-resident', {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify(enrollmentToken ? { enrollmentToken } : {}),
        });
        if (res.ok) {
          // Re-fetch the now-linked profile
          const { data: linked } = await supabase
            .from('burnout_participants')
            .select(selectFields)
            .eq('auth_user_id', userId)
            .eq('status', 'active')
            .maybeSingle();
          if (linked && current()) {
            if (enrollmentToken) {
              try {
                localStorage.removeItem(ENROLLMENT_TOKEN_KEY);
              } catch {
                // ignore storage failures
              }
            }
            setResidentProfile(linked);
            return;
          }
        }
      }
    } catch {
      // Server link failed, fall through
    }

    if (current()) setResidentProfile(null);
  }

  async function loadStaffProfile(userId: string, current: () => boolean) {
    const { data: staffRow } = await supabase
      .from('staff')
      .select('id, email, full_name, title, primary_site')
      .eq('auth_user_id', userId)
      .eq('active', true)
      .limit(1)
      .single();

    if (!current()) return;
    if (!staffRow) {
      setStaff(null);
      setStudyRoles([]);
      // Staff not found — try resident profile
      await loadResidentProfile(userId, current);
      return;
    }

    setStaff(staffRow);
    // A staff role must not mask an existing study enrolment. Never auto-link staff by email.
    await loadResidentProfile(userId, current, true);
    if (!current()) return;

    const { data: roles } = await supabase
      .from('staff_study_roles')
      .select('study_id, role, site_scope, studies!inner(slug)')
      .eq('staff_id', staffRow.id)
      .limit(50);

    if (roles && current()) {
      setStudyRoles(
        roles.map((r: any) => ({
          study_id: r.study_id,
          study_slug: r.studies?.slug ?? '',
          role: r.role,
          site_scope: r.site_scope,
        }))
      );
    }
  }

  useEffect(() => {
    if (!supabaseConfigured) {
      setLoading(false);
      return;
    }

    let generation = 0;
    let previous: string | undefined;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => {
      const id = ++generation;
      const current = () => id === generation;
      if (previous !== s?.user.id) {
        setStaff(null);
        setResidentProfile(null);
        setStudyRoles([]);
        setLoading(!!s);
        previous = s?.user.id;
      }
      setSession(s);
      setUser(s?.user ?? null);
      if (s?.user) {
        setTimeout(() => {
          if (current()) void loadStaffProfile(s.user.id, current).finally(() => {
            if (current()) setLoading(false);
          });
        }, 0);
      } else {
        setStaff(null);
        setStudyRoles([]);
        setResidentProfile(null);
        setLoading(false);
      }
    });

    return () => { generation++; subscription.unsubscribe(); };
  }, []);

  async function signIn(email: string) {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/dashboard` },
    });
    return { error: error?.message ?? null };
  }

  async function signOut() {
    await supabase.auth.signOut();
    setStaff(null);
    setStudyRoles([]);
    setResidentProfile(null);
  }

  function getRoleForStudy(studySlug: string) {
    return studyRoles.find(r => r.study_slug === studySlug)?.role ?? null;
  }

  function hasRole(studySlug: string, minRole?: string) {
    const role = getRoleForStudy(studySlug);
    if (!role) return false;
    if (!minRole) return true;
    return ROLE_HIERARCHY.indexOf(role) <= ROLE_HIERARCHY.indexOf(minRole);
  }

  return (
    <AuthContext.Provider value={{ user, session, staff, studyRoles, residentProfile, userType, isResident, loading, signIn, signOut, hasRole, getRoleForStudy }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
