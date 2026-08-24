// Supabase Configuration
const SUPABASE_URL = 'https://ncnjnixvmhfxcqsmmgqh.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_x5hf4bQ-3DVtsv0YVEGGzw_m6W006Oz';

const CONFIG = {
  supabaseUrl: SUPABASE_URL,
  supabaseAnonKey: SUPABASE_ANON_KEY,
  maxFileSize: 5 * 1024 * 1024, // 5MB
  allowedImageTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
  buckets: {
    avatars: 'avatars',
    posts: 'post-images',
    events: 'event-images'
  }
};
