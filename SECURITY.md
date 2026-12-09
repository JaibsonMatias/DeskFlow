# Política de segurança

## Versões suportadas

O DeskFlow é um projeto em desenvolvimento. A branch `main` é a referência para correções e melhorias.

## Reporte responsável

Não publique tokens, senhas, dados pessoais ou detalhes exploráveis em issues públicas. Utilize uma GitHub Security Advisory privada no repositório para comunicar uma vulnerabilidade.

Inclua a área afetada, impacto, passos mínimos para reprodução e uma sugestão de mitigação quando possível. Aguarde uma resposta antes de divulgar publicamente.

## Cuidados no desenvolvimento

- Nunca versione arquivos `.env`, bancos locais, credenciais ou dados reais de usuários.
- Use somente dados sintéticos nos testes e exemplos.
- A autenticação local é exclusiva para desenvolvimento; OAuth de produção ainda precisa ser implementado antes de qualquer implantação pública.
- Não exponha métricas, logs ou endpoints internos com dados pessoais.
