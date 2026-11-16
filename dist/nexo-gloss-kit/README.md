# NEXO Gloss Kit — React + TypeScript + CSS + SVG

Kit original inspirado na linguagem visual **Candy Gloss** (ícones 3D brilhantes). Não usa nem redistribui os assets do designer.

## Conteúdo

- `src/NexoGlossIcon.tsx` — componente acessível, com 14 símbolos vetoriais.
- `src/NexoGlossIcon.css` — efeitos de relevo e brilho, estados de interação e quatro acabamentos.
- `src/NexoGlossShowcase.tsx` — vitrine React com seleção de acabamento.
- `src/index.ts` — exportações.
- `demo/preview.html` — demonstração offline sem dependências nem build (abrir no navegador).
- `demo/preview-mobile.png` — captura visual do exemplo em um viewport mobile.

## Instalação no NEXO (React + Vite)

1. Crie `src/components/ui/nexo-gloss/` dentro do repositório NEXO.
2. Copie para essa pasta os arquivos `src/NexoGlossIcon.tsx` e `src/NexoGlossIcon.css`.
3. Importe o componente na tela em que usará os atalhos:

```tsx
import { NexoGlossIcon } from '@/components/ui/nexo-gloss/NexoGlossIcon';

export function FocusHome() {
  return (
    <NexoGlossIcon
      icon="focus"
      tone="coral"
      label="Iniciar sessão de foco"
      finish="candy"
      size={88}
      onClick={() => {/* sua função existente de início de foco */}}
    />
  );
}
```

> Se o seu projeto não tem o alias `@/`, use um import relativo. O botão visual não cria dados nem navega sem um `onClick` próprio — conecte-o às funções e rotas existentes do NEXO.

## API

| Propriedade | Tipo | Padrão | Função |
|---|---|---|---|
| `icon` | `GlossGlyph` | obrigatória | Um dos 14 símbolos (`focus`, `habits`, `notes`, `jobs`, `calendar`, `search`, `add`, `camera`, `chat`, `sparkle`, `weather`, `video`, `book`, `flower`) |
| `label` | `string` | obrigatória | Nome acessível do botão |
| `tone` | `GlossTone` | `coral` | `graphite`, `lime`, `rose`, `aqua`, `tangerine`, `fuchsia`, `coral`, `violet` |
| `finish` | `GlossFinish` | `candy` | `candy`, `glass`, `satin`, `flat` |
| `size` | `number` | `88` | Diâmetro CSS em px, limitado a `44–256` |
| `showLabel` | `boolean` | `false` | Exibir texto sob o ícone |
| `selected` | `boolean` | indefinido | Estado selecionado para botão de alternância (inclui `aria-pressed`) |
| Outros | atributos `button` | — | `onClick`, `disabled`, `aria-*`, `title`, etc. |

## Recomendações de design NEXO

- **Home / onboarding / ações especiais:** use `candy` com tamanho `72–96px`.
- **Listas extensas:** prefira `satin` ou `flat` em `44–64px` para reduzir ruído e custo gráfico.
- **Navbar fixa:** recomendo os ícones flat habituais, deixando o Gloss para CTAs e cards especiais.
- **Acessibilidade:** o botão tem `aria-label`, `:focus-visible`, mínimo de 44px e respeita `prefers-reduced-motion`.
- **Contraste:** não dependa só da cor para transmitir status; use rótulos e estado visível.
- **Uso em navegação:** não marque `selected` se for um link; passe `aria-current="page"` para o item ativo e conecte a navegação.
- **Performance:** são SVGs leves dentro de HTML/CSS. Evite renderizar centenas de ícones com filtros e sombras simultaneamente em dispositivos modestos.

## Exemplo de grade

```tsx
const cards = [
  { icon: 'focus', tone: 'coral', label: 'Foco' },
  { icon: 'habits', tone: 'lime', label: 'Regras' },
  { icon: 'notes', tone: 'tangerine', label: 'Notas' },
] as const;

export function HomeActions() {
  return (
    <nav aria-label="Ações rápidas">
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
        {cards.map(item => (
          <NexoGlossIcon key={item.label} icon={item.icon} tone={item.tone}
            label={item.label} size={80} showLabel onClick={() => {
              // Conectar à navegação ou ação correspondente.
            }} />
        ))}
      </div>
    </nav>
  );
}
```

## Limites do resultado

O CSS/SVG faz uma interpretação escalável e interativa da referência, mas **não é uma reconstrução pixel-perfect** de uma renderização 3D profissional. Para a fidelidade máxima à imagem do designer, seriam necessárias ilustrações próprias renderizadas em 3D (por exemplo Blender), incorporadas como WebP/AVIF, com o mesmo contêiner de botão React ao redor. Confirme as condições de licença antes de reutilizar recursos gráficos de terceiros.
