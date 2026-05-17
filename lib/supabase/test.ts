// Test component to debug Supabase connection
// Add this to any page temporarily to test

import { supabase } from '@/lib/supabase/client'

export async function SupabaseConnectionTest() {
  try {
    console.log('Testing Supabase connection...')
    console.log('URL:', process.env.NEXT_PUBLIC_SUPABASE_URL)
    console.log('Key:', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.substring(0, 10) + '...')

    // Test connection
    const { data, error } = await supabase.auth.getSession()

    if (error) {
      console.error('❌ Connection Error:', error)
      return `Error: ${error.message}`
    }

    console.log('✅ Supabase connection works!')
    return 'Connection OK'
  } catch (err) {
    console.error('❌ Test failed:', err)
    return `Failed: ${err instanceof Error ? err.message : 'Unknown error'}`
  }
}
