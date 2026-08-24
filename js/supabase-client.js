// Initialize Supabase client
//const supabase = window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey);
// Initialize Supabase client
const supabaseClient = window.supabase.createClient(
  CONFIG.supabaseUrl,
  CONFIG.supabaseAnonKey
);

console.log("Supabase client:", supabaseClient);
console.log("Supabase auth:", supabaseClient.auth);