# Scripts do aplicativo

Os scripts operacionais ficam separados por finalidade:

- `audit/`: auditorias de artefatos, comunidade e release.
- `checks/`: verificações pontuais de fluxos e contratos.
- `probes/`: sondagens de integrações e dados públicos.
- `release/`: bloqueadores, decisões e verificações de release candidate.
- `maintenance/`: inventário e arquivamento controlado de scripts.
- `tools/`: ferramentas auxiliares, como obtenção de token de teste.

Os instaladores históricos ficam em `scripts/installers/legacy/` e os sete
instaladores ainda referenciados ficam em `scripts/installers/active/`. O diretório
raiz contém somente este README; os caminhos de execução foram atualizados nos
testes e no `package.json`.

Antes de mover ou arquivar qualquer instalador, execute a auditoria correspondente
em modo dry-run e revise referências externas:

```sh
node scripts/maintenance/audit-script-archive-34_86.mjs
node scripts/maintenance/scripts-inventory-34_84.mjs
```
