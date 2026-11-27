import{e as g,l as x}from"./plan-Csq5rFap.js";const d="nexo-editor-guide-v1",E="aprender a usar o editor de texto",l=`# guia completo do editor de texto

este guia acompanha os recursos atuais do editor.

## título e salvamento
- toque no título para editar o nome da tarefa ou da página.
- use o botão ao lado do título para escolher um ícone e uma cor de cabeçalho; **sem cor** remove o fundo.
- use **desfazer** e **refazer** no cabeçalho para revisar alterações recentes.
- as alterações são salvas automaticamente após uma pausa; em tarefas, **salvar** também grava imediatamente.
- em páginas, use **exportar .md** no cabeçalho para baixar a página ou a nota vinculada como markdown.

## escrever e formatar
- toque em um bloco para editar seu texto; use **+** para inserir um bloco logo depois dele.
- selecione um trecho e use **negrito**, *itálico*, sublinhado ou tachado na barra de estilos.
- abra **aa** para escolher título, cabeçalho, subtítulo, corpo ou estilo fixo.
- ajuste tamanho e fonte; use alinhamento e recuo para organizar cada bloco.
- escolha cores de texto e de fundo; o controle deslizante ajusta a opacidade do fundo.
- use os seis pontos ao lado do bloco para abrir opções; **ocultar seis pontos** esconde esses controles.
- na barra, use as setas para mover o bloco e **mais ações** para aplicar lista, checklist ou citação.
- em **mais ações**, também é possível inserir tabela, abrir etiquetas e anexos, remover o estilo ou fechar a barra.

## tabelas
- insira uma tabela em **mais ações** e edite cada célula diretamente.
- adicione ou remova linhas e colunas; cada tabela aceita até seis colunas.
- arraste os separadores para ajustar a largura das colunas e a altura das linhas.
- para redimensionar pelo teclado, foque um separador e use as setas: esquerda/direita nas colunas, cima/baixo nas linhas.
- os controles de tamanho, fonte, alinhamento e cor em **aa** formatam todas as células da tabela.`,T="Aprender a usar o editor de texto",v=`# guia rápido do editor de texto

esta nota explica os principais recursos do editor.

## editar e formatar
- toque ou clique no texto para editar o bloco.
- abra **aa** para escolher título, cabeçalho, subtítulo, corpo ou estilo fixo.
- selecione um trecho e use negrito, itálico, sublinhado ou tachado na barra.
- use **alinhar texto** para alinhar o bloco à esquerda, ao centro, à direita ou justificar.

## organizar blocos
- use os seis pontos ao lado de um bloco para abrir suas opções.
- em **mais ações**, escolha lista, checklist ou citação; também é possível remover o estilo.
- use **+** para adicionar outro bloco ao documento.

## salvar
o indicador no cabeçalho mostra o estado do salvamento. toque nele para salvar as alterações.`,u=l.split(`
`).map(a=>{const o=a.trim(),t=o.match(/^[-*•]\s+(.*)$/);if(t)return{type:"bullet",content:t[1],textStyle:"p",fontSize:10};const s=o.match(/^(#{1,3})\s*(.*)$/);return s?{type:`h${s[1].length}`,content:s[2]}:{type:"p",content:a}});function I(){return g({id:d,title:E,date:x(),targetMinutes:null,priority:"media",notes:l,noteBlockStyles:u})}function _(a){if((a==null?void 0:a.id)!==d)return a;const o=typeof a.notes=="string"?a.notes.toLocaleLowerCase("pt-BR"):"",t=o===l,s=o===v,i=a.title===T,p=(t||s)&&a.notes!==l,c=Array.isArray(a.noteBlockStyles)?a.noteBlockStyles:[],m=s||t&&u.some((r,n)=>{var e,b,h,f;return r.type==="bullet"&&(((e=c[n])==null?void 0:e.type)!==r.type||((b=c[n])==null?void 0:b.content)!==r.content||((h=c[n])==null?void 0:h.textStyle)!=="p"||((f=c[n])==null?void 0:f.fontSize)!==10)});return!i&&!p&&!m?a:{...a,...i?{title:E}:{},...p?{notes:l}:{},...m?{noteBlockStyles:s?u:u.map((r,n)=>{const e=c[n];return r.type!=="bullet"?(e==null?void 0:e.type)===r.type&&(e==null?void 0:e.content)===r.content?e:r:(e==null?void 0:e.type)===r.type&&(e==null?void 0:e.content)===r.content?{...e,textStyle:"p",fontSize:10}:r})}:{}}}function y(a){if(!Array.isArray(a))return a;let o=!1;const t=a.map(s=>{const i=_(s);return i!==s&&(o=!0),i});return o?t:a}function D(a){const o=Array.isArray(a)?a:[];return o.some(t=>(t==null?void 0:t.id)===d)?y(o):[...o,I()]}export{D as e,y as n};
