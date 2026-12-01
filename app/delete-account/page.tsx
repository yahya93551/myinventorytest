"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiPost } from "@/lib/apiClient";
import { supabase } from "@/lib/supabase";

export default function DeleteAccountPage() {
  const [checkingSession, setCheckingSession] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setSignedIn(Boolean(session?.user));
      setCheckingSession(false);
    });

    void supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return;
      if (sessionError) {
        setError("Unable to verify your sign-in. Please reload and try again.");
      } else {
        setSignedIn(Boolean(data.session?.user));
      }
      setCheckingSession(false);
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  const submitRequest = async () => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const result = await apiPost<{ message: string; request_id: string; status: string }>(
        "/api/account/delete-data",
        { confirm: true },
      );
      if (!result.data?.request_id) {
        throw new Error("The deletion service did not confirm that your request was recorded.");
      }
      setMessage(result.data.message);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to submit your request.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-12 text-slate-900">
      <h1 className="text-3xl font-semibold">Request account deletion</h1>
      <p className="mt-4 text-slate-700">
        Sign in to verify ownership and submit a deletion request. Requests are recorded for manual review.
        Submitting a request does not automatically delete your account or workspace data.
      </p>

      {checkingSession ? (
        <p className="mt-6 text-sm text-slate-600">Checking sign-in status...</p>
      ) : signedIn ? (
        <button
          type="button"
          disabled={busy}
          onClick={() => void submitRequest()}
          className="mt-6 rounded-lg bg-rose-600 px-5 py-3 font-semibold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? "Submitting request..." : "Submit deletion request"}
        </button>
      ) : (
        <Link
          href="/login?next=%2Fdelete-account"
          className="mt-6 inline-block rounded-lg bg-slate-900 px-5 py-3 font-semibold text-white hover:bg-slate-700"
        >
          Sign in to continue
        </Link>
      )}

      {message ? <p role="status" className="mt-5 text-sm text-slate-700">{message}</p> : null}
      {error ? <p role="alert" className="mt-5 text-sm text-rose-700">{error}</p> : null}

      <p className="mt-8 text-sm text-slate-600">
        For questions about a request, visit <Link href="/support" className="text-cyan-700 underline">Support</Link>.
      </p>
      <Link href="/legal/privacy" className="mt-3 inline-block text-sm text-cyan-700 underline">
        Privacy Policy
      </Link>
    </main>
  );
}
