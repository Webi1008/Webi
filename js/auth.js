import { supabase } from "./supabase-client.js";

export const WEBI_BASE = "/Webi/";

export function showMessage(element, message, isError = false) {
  if (!element) return;
  element.textContent = message;
  element.className = isError ? "form-message error" : "form-message success";
}

export async function registerUser({ fullName, email, password }) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
      emailRedirectTo: new URL("login.html", window.location.origin + WEBI_BASE).href
    }
  });
  if (error) throw error;
  return data;
}

export async function loginUser(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function logoutUser() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
  window.location.assign(WEBI_BASE + "login.html");
}

export async function getCurrentUser() {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  return data.user;
}

export async function getMyRole() {
  const { data, error } = await supabase.rpc("get_my_role");
  if (error) throw error;
  return data || "customer";
}

export async function requireSignedIn() {
  const user = await getCurrentUser();
  if (!user) {
    window.location.replace(WEBI_BASE + "login.html");
    return null;
  }
  return user;
}

export async function requireAdmin() {
  const user = await requireSignedIn();
  if (!user) return null;

  const role = await getMyRole();
  if (role !== "admin" && role !== "super_admin") {
    window.location.replace(WEBI_BASE + "account.html");
    return null;
  }
  return user;
}

export function bindLogout(button) {
  button?.addEventListener("click", async () => {
    button.disabled = true;
    try {
      await logoutUser();
    } catch (error) {
      showMessage(document.querySelector("[data-message]"), error.message, true);
      button.disabled = false;
    }
  });
}
