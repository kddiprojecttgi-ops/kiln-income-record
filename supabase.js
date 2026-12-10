/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Supabase Configuration
const SUPABASE_URL = "https://dpieotagixxxxsdwwxud.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_hkLzRA2IBEpTKNNACgU9Zw_lx5i7MPp";

let supabaseClient = null;

try {
  if (typeof window.supabase !== 'undefined') {
    supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
    console.log("Supabase client initialized successfully.");
  } else {
    console.error("Supabase CDN script not loaded.");
  }
} catch (err) {
  console.error("Failed to initialize Supabase client:", err);
}

window.supabaseClient = supabaseClient;
