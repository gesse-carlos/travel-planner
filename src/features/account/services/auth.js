import { supabase } from '../../../lib/supabase.js';

export async function readSession(client = supabase) {
  const { data, error } = await client.auth.getSession();
  if (error) throw error;
  return data?.session ?? null;
}

export function subscribeToAuth(onChange, client = supabase) {
  const { data: { subscription } } = client.auth.onAuthStateChange(onChange);
  return () => subscription.unsubscribe();
}

export async function signUp(email, password, emailRedirectTo, client = supabase) {
  const { data, error } = await client.auth.signUp({
    email: email.trim(),
    password,
    options: { emailRedirectTo },
  });
  if (error) throw error;
  return data.session;
}

export async function signIn(email, password, client = supabase) {
  const { error } = await client.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw error;
}

export async function signOut(client = supabase) {
  const { error } = await client.auth.signOut();
  if (error) throw error;
}
