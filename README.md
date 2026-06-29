# Notas de Grupo

Site simples para salvar textos com tópico e exibir em lista.

## Como usar

1. Defina as variáveis de ambiente no Vercel ou localmente:
   - `GITHUB_OWNER` = dono do repositório
   - `GITHUB_REPO` = nome do repositório
   - `GITHUB_TOKEN` = token GitHub com permissão `repo` para escrever no repositório
   - `GITHUB_NOTES_PATH` = opcional, caminho do arquivo JSON no repo (padrão `notes.json`)

2. Execute localmente:
   ```bash
   npm install
   npm run dev
   ```

3. Acesse `http://localhost:3000`.

## O que o app faz

- Lista notas salvas em `notes.json` no repositório GitHub.
- Adiciona novas notas com tópico e texto.
- O arquivo JSON fica no repo e pode ser usado como armazenamento simples.
