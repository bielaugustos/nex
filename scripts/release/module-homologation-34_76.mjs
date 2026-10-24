import {
  existsSync, mkdirSync, readFileSync, writeFileSync,
} from 'node:fs';
import { dirname, resolve } from 'node:path';
import { auditModuleContracts34_75 } from './module-contracts-34_75.mjs';

export const cases = [
  ['focus_persistence', 'Foco: criar sessão, concluir e recuperar histórico após reiniciar'],
  ['rules_persistence', 'Regras: criar/editar regra e verificar persistência'],
  ['diary_privacy', 'Diário: dados da conta A não aparecem na conta B/visitante'],
  ['jobs_anonymous', 'Vagas: visitante vê publicações aprovadas em Todos/Comunidade'],
  ['jobs_owner', 'Vagas: proprietário edita e arquiva o próprio anúncio'],
  ['jobs_rls', 'Vagas: outra conta não consegue editar ou arquivar anúncio alheio'],
  ['cross_account', 'Trocar de A para B e visitante não revela dados privados de A'],
  ['reload_offline', 'Atualizar e operar sem rede preserva estado e pendências'],
  ['mod_approval', 'Moderação: pendentes não são expostos como aprovados'],
  ['backup_restore', 'Backup: exportar e restaurar ambiente descartável'],
  ['pwa_https', 'PWA: HTTPS, instalação e atualização de Service Worker'],
];

export function reviewEvidence34_76(input, audit) {
  const statuses = new Set(['pass', 'fail', 'pending']);
  const entries = cases.map(([id, description]) => {
    const item = input?.cases?.[id];
    const evidence = typeof item?.evidence === 'string' ? item.evidence.trim() : '';
    const state = statuses.has(item?.status) ? item.status : 'pending';
    const valid = state === 'pass' && evidence.length >= 12;
    return {
      id,
      description,
      status: valid ? 'documented' : state === 'fail' ? 'failed' : 'pending',
      evidenceRecorded: Boolean(evidence),
    };
  });

  return {
    version: '34.76',
    result: 'BLOCKED_PENDING_HUMAN_APPROVAL',
    localContracts: { passed: audit.passed, failed: audit.failed },
    items: entries,
    documented: entries.filter((entry) => entry.status === 'documented').length,
    failed: entries.filter((entry) => entry.status === 'failed').length,
    pending: entries.filter((entry) => entry.status === 'pending').length,
    approved: false,
  };
}

if (
  process.argv[1]
  && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname)
) {
  const inputPath = resolve('docs/homologation-evidence.local.json');
  const input = existsSync(inputPath) ? JSON.parse(readFileSync(inputPath, 'utf8')) : {};
  const result = reviewEvidence34_76(input, auditModuleContracts34_75());
  const report = resolve('docs/homologation-report-34_76.local.json');
  mkdirSync(dirname(report), { recursive: true });
  writeFileSync(report, `${JSON.stringify(result, null, 2)}\n`, { mode: 0o600 });
  console.log(`Relatório: ${report} | Documentados ${result.documented}/${cases.length} | Falhas ${result.failed} | Pendências ${result.pending}`);
  console.log('RELEASE: BLOQUEADO ATÉ REVISÃO HUMANA E TESTES REAIS.');
  process.exitCode = 2;
}
