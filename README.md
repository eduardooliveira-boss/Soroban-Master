# 🧮 Soroban Master

Simulador e treinador interativo de **Soroban** (ábaco japonês) desenvolvido em HTML5, CSS3 e JavaScript modular (ES Modules), sem dependências externas pesadas.

## ✨ Recursos Principais

- **Visual Autêntico de Madeira**: Moldura estilo *Keyaki*, eixo de bambu, barra horizontal (*Hari*), pontos de referência (*Tei-i-ten*) a cada três ordens decimais e contas bicônicas chanfradas.
- **Física Direcional Realista**:
  - **Conta superior (valor 5)**: desce em direção à barra para ativar e sobe para zerar.
  - **Contas inferiores (valor 1)**: sobem em direção à barra para ativar e descem para zerar.
  - Suporte tanto a **toque único inteligente** (move o grupo inteiro de contas automaticamente) quanto a **deslize vertical** (*swipe*).
- **Áudio Sintetizado em Tempo Real**: Efeito sonoro de clique de madeira gerado via Web Audio API (sem necessidade de arquivos `.mp3`).
- **Progressão Pedagógica Real**:
  1. **Direto**: Operações sem necessidade de complementos de 5 ou 10.
  2. **Amigos do 5 (Pequenos Amigos)**: Uso de complementos na conta superior.
  3. **Amigos do 10 (Grandes Amigos)**: Transporte entre hastes (vai-um e empréstimo).
- **Modo Livre (Sandbox)** e opção de **Ocultar Visor Digital** para treinar leitura visual direta das contas.
- **Atalhos de Teclado**: `Espaço` zera o Soroban e `Enter` confirma a resposta.

## 📁 Estrutura do Projeto

```text
soroban-master/
├── index.html          # Estrutura semântica das telas (Menu, Treino/Livre, Relatório)
├── css/
│   └── style.css       # Estilização responsiva e geometria bicônica do Soroban
├── js/
│   ├── app.js          # Controlador principal, HUD, cronômetro e relatórios
│   ├── soroban.js      # Motor visual e físico das hastes e contas
│   ├── exercises.js    # Gerador pedagógico de exercícios (Direto, Amigos do 5 e 10)
│   └── audio.js        # Sintetizador de som de madeira via Web Audio API
└── README.md           # Documentação do repositório
```

## 🚀 Como Executar Localmente ou no GitHub Pages

Como o projeto utiliza **ES Modules (`type="module"`)**, abra-o através de um servidor HTTP local (como a extensão *Live Server* do VS Code ou `python -m http.server`) ao testar no computador.

No **GitHub Pages**, basta enviar todos os arquivos mantendo a estrutura de pastas acima e ativar o Pages na branch `main`.

---
Elaborado por **Prof. Eduardo Oliveira**
