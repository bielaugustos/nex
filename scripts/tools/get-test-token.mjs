import { createClient } from '@supabase/supabase-js';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';

const rl = createInterface({ input: stdin, output: stdout });

try {
  const url = process.env.NEXO_TEST_SUPABASE_URL;
  const key = process.env.NEXO_TEST_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error('Configure URL e ANON_KEY primeiro.');
  }

  const email = await rl.question('E-mail da conta: ');
  const password = await rl.question('Senha da conta de teste: ');

  const supabase = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  });

  if (error) throw error;

  console.log('\nUSER UUID:', data.user.id);
  console.log('ACCESS TOKEN:', data.session.access_token);
} catch (error) {
  console.error(error.message);
} finally {
  rl.close();
}