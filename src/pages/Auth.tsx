import SEO from "@/components/SEO";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Loader2, ShieldCheck } from "lucide-react";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BRAND } from "@/constants/brand";
import { useAuth } from "@/contexts/AuthContext";
import { supabase, EXTERNAL_SUPABASE_ANON_KEY, externalFunctionUrl } from "@/integrations/supabase/client";
import { getAuthErrorMessage, isTemporaryAuthServiceError } from "@/lib/authErrors";
import { TUT_CAMPUSES } from "@/lib/campuses";
import { attachReferralToUser } from "@/lib/referrals/referralApi";
import { clearPendingApplication, clearPendingRecruiter, readPendingApplication, readPendingRecruiter, readReferral } from "@/lib/referrals/referralStorage";
import {isUnlockFeature,unlockFeatures} from "@/components/auth/AccountUnlockCard";
import GoogleLogo from "@/components/auth/GoogleLogo";
import { clearWeakPassword, rememberWeakPassword } from "@/lib/passwordSecurity";
import PasswordReset from "@/pages/PasswordReset";
import AuthBotChallenge, { requireAuthCaptchaToken } from "@/components/auth/AuthBotChallenge";
import AccountPortals from "@/components/AccountPortals";
import { accountHome } from "@/lib/accountRouting";

const passwordSchema = z.string().min(8, "Password must be at least 8 characters").regex(/[A-Z]/, "Must contain an uppercase letter").regex(/[a-z]/, "Must contain a lowercase letter").regex(/[0-9]/, "Must contain a number");
const phoneSchema = z.string().regex(/^(\+27|0)[6-8][0-9]{8}$/, "Enter a valid South African mobile number");
const idSchema = z.string().regex(/^\d{13}$/, "Enter a valid 13-digit South African ID number");

const APPLICANT_STAGES = [
  ["university_student", "University student"],
  ["tvet_student", "TVET student"],
  ["matriculant", "Matriculant / Grade 12"],
  ["private_applicant", "Private college / other applicant"],
  ["other", "Other"],
] as const;

const safeLocalReturnPath = (value: string | null) => {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return null;
  try {
    const parsed = new URL(value, window.location.origin);
    if (parsed.origin !== window.location.origin) return null;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return null;
  }
};

const DIRECT_REF_KEY = "rk_pending_direct_ref";

const fetchWithTimeout = async (input: RequestInfo | URL, init: RequestInit = {}, timeoutMs = 8_000) => {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
};

const HEARD_ABOUT_US_OPTIONS = [
  ["instagram", "Instagram"],
  ["tiktok", "TikTok"],
  ["facebook", "Facebook"],
  ["whatsapp", "WhatsApp"],
  ["youtube", "YouTube"],
  ["x_twitter", "X / Twitter"],
  ["linkedin", "LinkedIn"],
  ["snapchat", "Snapchat"],
  ["threads", "Threads"],
  ["telegram", "Telegram"],
  ["reddit", "Reddit"],
  ["pinterest", "Pinterest"],
  ["google_search", "Google / Search engine"],
  ["tut_campus", "TUT / Campus"],
  ["event_activation", "Event / Activation"],
  ["friend_word_of_mouth", "Friend / Word of mouth"],
  ["residence_landlord", "Residence / Landlord"],
  ["recruiter", "Recruiter / ResKonnect ambassador"],
  ["other", "Other"],
] as const;

const Auth = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const access = useAuth();
  const { user, isLoading: authLoading, accessError, isGodMode, staffRole, isRecruiter, isPendingRecruiter, isTumeloPartner, adminDepartments, refreshProfile } = access;
  const [isLogin, setIsLogin] = useState(searchParams.get("mode") !== "signup");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [serviceUnavailable, setServiceUnavailable] = useState(false);
  const [selectedCampus, setSelectedCampus] = useState("");
  const [applicantStage, setApplicantStage] = useState("university_student");
  const [identifierType, setIdentifierType] = useState<"student_number" | "identity_number">("student_number");
  const [heardAboutUs, setHeardAboutUs] = useState("");
  const [emailValue, setEmailValue] = useState("");
  const [resetSending, setResetSending] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaEpoch, setCaptchaEpoch] = useState(0);
  const returnTo = safeLocalReturnPath(searchParams.get("returnTo"));
  const requestedUnlock=searchParams.get("unlock");
  const unlock=isUnlockFeature(requestedUnlock)?unlockFeatures[requestedUnlock]:null;
  const refCode = searchParams.get("ref");
  const isPasswordRecovery = searchParams.get("mode") === "password-reset";
  const isNativeShell = typeof window !== "undefined" && Boolean((window as any).Capacitor?.isNativePlatform?.());
  const publicAuthOrigin = isNativeShell ? "https://www.reskonnect.org" : window.location.origin;

  useEffect(() => {
    if (["tvet_student", "matriculant"].includes(applicantStage)) setIdentifierType("identity_number");
  }, [applicantStage]);

  useEffect(() => {
    if (isPasswordRecovery || authLoading || accessError || !user) return;
    if (staffRole || isTumeloPartner) {
      navigate(accountHome(access), { replace: true });
      return;
    }
    const timer = setTimeout(async () => {
      const ref = readReferral();
      if (ref?.sessionId) { try { await attachReferralToUser(ref.sessionId); } catch {} }

      // Direct ?ref= links are retained until an authenticated session exists.
      // Production referral-capture derives the referred user from this JWT,
      // so a browser can never attach an arbitrary user id.
      try {
        const pendingDirectRef = localStorage.getItem(DIRECT_REF_KEY);
        if (pendingDirectRef) {
          const { data: { session: currentSession } } = await supabase.auth.getSession();
          if (currentSession?.access_token) {
            const response = await fetchWithTimeout(externalFunctionUrl("referral-capture"), {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                apikey: EXTERNAL_SUPABASE_ANON_KEY,
                Authorization: `Bearer ${currentSession.access_token}`,
              },
              body: JSON.stringify({ code: pendingDirectRef }),
            });
            if (response.ok) localStorage.removeItem(DIRECT_REF_KEY);
          }
        }
      } catch (error) {
        console.warn("Deferred referral capture unavailable:", error);
      }

      if (isGodMode) return navigate("/admin", { replace: true });
      if (staffRole === "tvet_lead") return navigate("/tvet-dashboard", { replace: true });
      if (staffRole && ["residence_admin", "building_admin", "office_admin"].includes(staffRole)) return navigate("/residence", { replace: true });

      const hasRecruiterIntent = readPendingRecruiter();
      if (hasRecruiterIntent || isRecruiter || isPendingRecruiter) {
        clearPendingRecruiter();
        return navigate(isRecruiter ? "/recruit/dashboard" : "/recruit/apply", { replace: true });
      }

      const pendingApp=readPendingApplication();
      if(pendingApp?.residence_id){
        clearPendingApplication();
        // Do not auto-submit a private tenant application solely because a user
        // has signed in. Private funding must be explicitly confirmed in the
        // residence application form after logging in.
        toast.info("Review current application availability or reserve for 2027.");
        return navigate("/res/"+pendingApp.residence_id,{replace:true});
      }
      const savedHome = isNativeShell && localStorage.getItem(`rk_native_home_${user.id}`) === "/residence" ? "/residence" : "/dashboard";
      navigate(returnTo || savedHome, { replace: true });
    }, 150);
    return () => clearTimeout(timer);
  }, [user?.id, authLoading, accessError, isGodMode, staffRole, isRecruiter, isPendingRecruiter, isTumeloPartner, adminDepartments, navigate, returnTo, isPasswordRecovery]);

  const identifierLabel = identifierType === "identity_number" ? "South African ID number" : "Student number";
  const campusOptions = useMemo(() => [
    ...TUT_CAMPUSES.map((campus) => ({ value: campus.value, label: campus.label })),
    { value: "TVET / College applicant", label: "TVET / College applicant" },
    { value: "Not yet selected", label: "Matriculant — campus not yet selected" },
    { value: "Private / Other institution", label: "Private / Other institution" },
  ], []);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    setError(null);
    setServiceUnavailable(false);
    const form = new FormData(event.currentTarget);
    try {
      const email = z.string().email("Enter a valid email address").parse(String(form.get("email") || ""));
      const password = String(form.get("password") || "");
      if (isLogin) {
        z.string().min(1, "Password is required").parse(password);
        const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({ email, password, options: requireAuthCaptchaToken(captchaToken) });
        if (loginError) throw loginError;
        if (loginData.user?.id && loginData.weakPassword) {
          rememberWeakPassword(loginData.user.id, loginData.weakPassword);
          toast.warning("Your password was flagged as weak or exposed. Update it promptly through Account Security; your saved applications are preserved.", { duration: 9000 });
        } else if (loginData.user?.id) {
          clearWeakPassword(loginData.user.id);
          toast.success("Welcome back!");
        }
      } else {
        const fullName = z.string().min(2, "Enter your full name").parse(String(form.get("fullName") || ""));
        passwordSchema.parse(password);
        const confirmPassword = String(form.get("confirmPassword") || "");
        if (password !== confirmPassword) throw new Error("Passwords don't match");
        const phoneNumber = phoneSchema.parse(String(form.get("phoneNumber") || ""));
        if (!selectedCampus) throw new Error("Select your campus or applicant context");
        if (!heardAboutUs) throw new Error("Select where you heard about ResKonnect");
        const identifierRaw = String(form.get("identifier") || "").trim();
        if (identifierType === "identity_number") idSchema.parse(identifierRaw);
        else z.string().min(5, "Enter a valid student number").parse(identifierRaw);
        const recruiterReference = heardAboutUs === "recruiter" ? String(form.get("recruiterReference") || "").trim() : "";

        const metadata = {
          full_name: fullName,
          phone: phoneNumber,
          campus: selectedCampus,
          applicant_stage: applicantStage,
          student_number: identifierType === "student_number" ? identifierRaw : null,
          identity_number: identifierType === "identity_number" ? identifierRaw : null,
          heard_about_us: heardAboutUs,
          recruiter_reference: recruiterReference || null,
        };
        const { data, error: signupError } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${publicAuthOrigin}/auth${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ""}`, data: metadata, ...requireAuthCaptchaToken(captchaToken) },
        });
        if (signupError) throw signupError;

        if (refCode) {
          try { localStorage.setItem(DIRECT_REF_KEY, refCode.trim().toUpperCase()); } catch {}
          if (data.session?.access_token) {
            try {
              const response = await fetchWithTimeout(externalFunctionUrl("referral-capture"), {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  apikey: EXTERNAL_SUPABASE_ANON_KEY,
                  Authorization: `Bearer ${data.session.access_token}`,
                },
                body: JSON.stringify({ code: refCode }),
              });
              if (response.ok) localStorage.removeItem(DIRECT_REF_KEY);
            } catch (error) {
              console.warn("Referral capture deferred until the next authenticated session:", error);
            }
          }
        }
        toast.success("Account created. Check your email if verification is required.");
        if (!data.session) setIsLogin(true);
      }
    } catch (err: any) {
      const message = err instanceof z.ZodError ? err.issues[0]?.message : getAuthErrorMessage(err);
      setServiceUnavailable(isTemporaryAuthServiceError(err));
      setError(message);
      toast.error(message);
    } finally {
      setCaptchaToken(null);
      setCaptchaEpoch((epoch) => epoch + 1);
      setIsLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    const parsed = z.string().email("Enter your email address first").safeParse(emailValue.trim());
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message || "Enter a valid email address.";
      setError(message);
      toast.error(message);
      return;
    }

    setResetSending(true);
    setError(null);
    try {
      const redirectTo = `${publicAuthOrigin}/auth?mode=password-reset&returnTo=${encodeURIComponent(returnTo || "/dashboard")}`;
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(parsed.data, { redirectTo, ...requireAuthCaptchaToken(captchaToken) });
      if (resetError) throw resetError;
      toast.success("If this email is registered, a secure reset link has been sent.");
    } catch (resetError) {
      const message = getAuthErrorMessage(resetError, "Could not send the reset email.");
      setError(message);
      toast.error(message);
    } finally {
      setCaptchaToken(null);
      setCaptchaEpoch((epoch) => epoch + 1);
      setResetSending(false);
    }
  };

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    setError(null);
    try {
      if (isNativeShell) {
        toast.info("Google sign-in is available on the ResKonnect website for this Android release. Use email/password in the app.");
        return;
      }
      const redirectTo = `${publicAuthOrigin}/auth${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ""}`;
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          scopes: "openid email profile",
          queryParams: { prompt: "select_account" },
        },
      });
      if (oauthError) throw oauthError;
    } catch (oauthFailure) {
      const message = getAuthErrorMessage(oauthFailure);
      setError(message);
      toast.error(message);
    } finally {
      // OAuth redirects the browser on success. If it does not, always release
      // the button so Safari/desktop users are never left in a permanent loader.
      setIsLoading(false);
    }
  };

  if (isPasswordRecovery) return <PasswordReset />;
  // The sign-in page must not reproduce the dashboard's failed account-check
  // loader: users need an actual account-switching and recovery route.

  return (
    <div className="flex min-h-screen flex-col justify-center bg-background px-4 py-10 sm:px-6">
      <SEO title="Sign In or Create Account | ResKonnect" description="Access accommodation, applications, reservations and opportunities through your ResKonnect account." />
      <div className="mx-auto w-full max-w-md">
        <div className="text-center"><img src={BRAND.logos.full} alt={BRAND.name} className="mx-auto h-16 w-auto object-contain" /><h1 className="mt-6 text-3xl font-black">{isLogin ? "Sign in to ResKonnect" : "Create your ResKonnect account"}</h1><p className="mt-2 text-sm text-muted-foreground">Accommodation, applications and opportunity — connected.</p></div>
        {unlock&&<div className="mt-5 rounded-2xl border border-blue-400/25 bg-gradient-to-br from-[#0b2345] via-[#194779] to-[#0b1c37] p-4 text-white"><p className="text-xs font-bold uppercase tracking-widest text-amber-200">Free account</p><p className="mt-1 font-black">{unlock.title}</p><p className="mt-1 text-sm text-blue-100">{unlock.description}</p></div>}
        <AccountPortals />
        {user && accessError && (
          <div role="alert" className="mt-5 space-y-3 rounded-xl border border-amber-300/70 bg-amber-50 p-4 text-sm text-amber-950">
            <p>Your signed-in session is saved, but account permissions could not be verified. This can happen during a service timeout.</p>
            <Button type="button" size="sm" onClick={() => void refreshProfile()} disabled={authLoading}>
              {authLoading ? "Checking account…" : "Retry account check"}
            </Button>
            <p className="text-xs">You can also sign in with another account below. Private dashboards will remain protected until permission checks succeed.</p>
          </div>
        )}
        <Card className="mt-7 shadow-xl bg-gradient-to-br from-background via-card to-muted/40"><CardContent className="p-6 sm:p-8">
          {error && <div role="alert" className={serviceUnavailable ? "mb-4 space-y-2 rounded-lg border border-amber-400/70 bg-amber-50 p-3 text-sm text-amber-950" : "mb-4 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive"}>
            {serviceUnavailable && <p className="font-bold">Authentication service temporarily unavailable</p>}
            <p>{error}</p>
            {serviceUnavailable && <p className="text-xs">{isLogin
              ? "A server error does not mean you need a new account or password reset. Retry when the service responds."
              : "Registration could have completed even if the response failed. Check your email before submitting another registration."}</p>}
          </div>}
          {!isNativeShell && <>
            <Button
              type="button"
              variant="outline"
              className="group relative h-12 w-full overflow-hidden border-amber-300/70 bg-gradient-to-r from-white via-amber-50/60 to-white text-slate-900 shadow-[0_12px_34px_rgba(146,104,18,0.10)] transition-all hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-[0_16px_40px_rgba(146,104,18,0.16)] dark:border-amber-500/30 dark:from-slate-950 dark:via-amber-950/20 dark:to-slate-950 dark:text-white"
              onClick={handleGoogleLogin}
              disabled={isLoading}
            >
              <span className="absolute left-3 flex h-8 w-8 items-center justify-center rounded-xl border bg-white shadow-sm">
                {isLoading ? <Loader2 className="h-4 w-4 animate-spin text-slate-600" /> : <GoogleLogo className="h-5 w-5" />}
              </span>
              <span className="font-black">{isLogin ? "Continue with Google" : "Create account with Google"}</span>
              <span className="absolute right-3 hidden items-center gap-1 rounded-full border border-amber-300/70 bg-amber-100/80 px-2 py-0.5 text-[9px] font-black uppercase tracking-wide text-amber-900 sm:flex dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-200">
                <ShieldCheck className="h-3 w-3" /> Premium
              </span>
            </Button>
            <p className="mt-2 text-center text-[11px] leading-relaxed text-muted-foreground">
              Google verifies your email identity. ResKonnect then collects only the contact and student details needed for your services.
            </p>
            <div className="relative my-5">
              <div className="absolute inset-0 flex items-center"><span className="w-full border-t" /></div>
              <div className="relative flex justify-center text-xs font-semibold uppercase tracking-[0.14em]">
                <span className="bg-card px-3 text-muted-foreground">Or continue with email</span>
              </div>
            </div>
          </>}
          <form onSubmit={handleSubmit} className="space-y-5">
            {!isLogin && <div className="space-y-2"><Label htmlFor="fullName">Full name *</Label><Input id="fullName" name="fullName" required autoComplete="name" placeholder="Your full name" /></div>}
            <div className="space-y-2"><Label htmlFor="email">Email address *</Label><Input id="email" name="email" type="email" autoComplete="email" required placeholder="you@example.com" value={emailValue} onChange={(event) => setEmailValue(event.target.value)} /></div>

            {!isLogin && <>
              <div className="space-y-2"><Label>I am a *</Label><Select value={applicantStage} onValueChange={setApplicantStage}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{APPLICANT_STAGES.map(([value,label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent></Select></div>
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-muted/50 p-1.5"><Button type="button" size="sm" variant={identifierType === "student_number" ? "default" : "ghost"} onClick={() => setIdentifierType("student_number")}>Student number</Button><Button type="button" size="sm" variant={identifierType === "identity_number" ? "default" : "ghost"} onClick={() => setIdentifierType("identity_number")}>SA ID</Button></div>
              <div className="space-y-2"><Label htmlFor="identifier">{identifierLabel} *</Label><Input id="identifier" name="identifier" inputMode={identifierType === "identity_number" ? "numeric" : "text"} maxLength={identifierType === "identity_number" ? 13 : undefined} required placeholder={identifierType === "identity_number" ? "13-digit ID number" : "Student number"} /><p className="text-[11px] text-muted-foreground">TVET students and matriculants can use an SA ID when they do not yet have a student number.</p></div>
              <div className="space-y-2"><Label>Campus / study context *</Label><Select value={selectedCampus} onValueChange={setSelectedCampus}><SelectTrigger><SelectValue placeholder="Select campus or context" /></SelectTrigger><SelectContent>{campusOptions.map((campus) => <SelectItem key={campus.value} value={campus.value}>{campus.label}</SelectItem>)}</SelectContent></Select></div>
              <div className="space-y-2"><Label htmlFor="phoneNumber">Phone / WhatsApp number *</Label><Input id="phoneNumber" name="phoneNumber" inputMode="tel" required placeholder="0821234567" /></div>
              <div className="space-y-2">
                <Label>Where did you hear about us? *</Label>
                <Select value={heardAboutUs} onValueChange={setHeardAboutUs}>
                  <SelectTrigger><SelectValue placeholder="Select a source" /></SelectTrigger>
                  <SelectContent>{HEARD_ABOUT_US_OPTIONS.map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent>
                </Select>
                <p className="text-[11px] text-muted-foreground">This helps us understand which ResKonnect channels are reaching students.</p>
              </div>
              {heardAboutUs === "recruiter" && (
                <div className="space-y-2 rounded-xl border bg-muted/30 p-3">
                  <Label htmlFor="recruiterReference">Recruiter / ambassador name or code</Label>
                  <Input id="recruiterReference" name="recruiterReference" defaultValue={refCode || ""} placeholder="Name or recruiter code (if known)" maxLength={120} />
                  <p className="text-[11px] text-muted-foreground">Optional. If you were given a recruiter link or code, enter it here.</p>
                </div>
              )}
            </>}

            <div className="space-y-2"><div className="flex items-center justify-between gap-3"><Label htmlFor="password">Password *</Label>{isLogin && <button type="button" onClick={() => void handlePasswordReset()} disabled={resetSending} className="text-xs font-semibold text-primary hover:underline disabled:opacity-50">{resetSending ? "Sending..." : "Forgot password?"}</button>}</div><Input id="password" name="password" type="password" autoComplete={isLogin ? "current-password" : "new-password"} required placeholder="••••••••" /></div>
            {!isLogin && <><div className="space-y-2"><Label htmlFor="confirmPassword">Confirm password *</Label><Input id="confirmPassword" name="confirmPassword" type="password" required placeholder="••••••••" /></div><div className="flex items-start gap-3"><Checkbox id="terms" required /><Label htmlFor="terms" className="-mt-1 text-sm leading-6 text-muted-foreground">I agree to the <a href="/terms" className="underline">Terms</a> and <a href="/privacy" className="underline">Privacy Policy</a>.</Label></div></>}
            <AuthBotChallenge key={`${isLogin ? "login" : "signup"}-${captchaEpoch}`} action="auth_student" onTokenChange={setCaptchaToken} />
            <Button type="submit" className="w-full" disabled={isLoading}>{isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{isLogin ? "Sign In" : "Create Account"}</Button>
          </form>

          <button type="button" onClick={() => { setIsLogin((v) => !v); setError(null); setCaptchaToken(null); setCaptchaEpoch((epoch) => epoch + 1); }} className="mt-5 w-full text-center text-sm font-semibold text-primary hover:underline">{isLogin ? "New here? Create an account" : "Already have an account? Sign in"}</button>
        </CardContent></Card>
        <p className="mt-6 text-center text-xs text-muted-foreground">{BRAND.tagline}</p>
      </div>
    </div>
  );
};

export default Auth;
