# Contribuindo

## Requisitos

- Node.js 20 ou superior
- pnpm 10.18, preferencialmente via Corepack

## Configuração local

```bash
corepack pnpm install
corepack pnpm db:migrate
corepack pnpm dev
```

A aplicação fica disponível em `http://localhost:3000`. O banco SQLite é local e não deve conter dados reais.

## Validação antes de abrir uma Pull Request

```bash
corepack pnpm check
corepack pnpm test
corepack pnpm build
```

Toda alteração de regra de negócio deve incluir testes que cubram o comportamento esperado e os casos de erro relevantes. Mudanças de schema devem incluir migração incremental e teste correspondente.

## Padrão de contribuição

- Use branches curtas com nomes descritivos: `feat/`, `fix/`, `test/`, `docs/` ou `chore/`.
- Prefira mensagens Conventional Commits, por exemplo `fix(sla): corrige cálculo do prazo`.
- Mantenha alterações pequenas e focadas; não misture refatoração ampla com correção funcional.
- Atualize a documentação quando comandos, configuração ou comportamento mudarem.
- Não inclua segredos, arquivos de banco, logs, artefatos de build ou dados pessoais.

## Checklist da Pull Request

- [ ] Descreve o problema e a solução.
- [ ] Inclui testes para o comportamento alterado.
- [ ] Passa em typecheck, testes e build.
- [ ] Atualiza documentação quando necessário.
- [ ] Não introduz credenciais nem dados sensíveis.
