import fs from 'node:fs';

const file = 'src/pages/Jobs.jsx';
if (!fs.existsSync(file)) throw new Error('Execute na raiz NEXO.');
const source = fs.readFileSync(file, 'utf8');
const checks = {
  remocao_segura: source.includes('NEXO_34_31_SAFE_DELETE'),
  retirada_remota: source.includes('withdrawOwnedPost34_27'),
  vinculo_publico: source.includes('publicPostId'),
  atualizar_feed: source.includes('reloadPublic34_14'),
  cadastro_compartilhamento: source.includes('shareLocal34_11'),
};
for (const [key, value] of Object.entries(checks)) {
  console.log(`${value ? 'PASS' : 'REVIEW'} ${key}`);
}
console.log('MANUAL: testar 2 contas + visitante, RLS, edição, denúncia, retirada e histórico em Supabase real.');
if (Object.values(checks).some((value) => !value)) process.exitCode = 2;
