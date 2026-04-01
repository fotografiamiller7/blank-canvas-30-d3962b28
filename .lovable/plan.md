

## Diagnóstico

Os logs confirmam: a edge function `create-payment-versell` enviou `"amount":150` para o VersellPay, apesar do código no repositório já ter a branch `isReseller` que deveria buscar `reseller_monthly_price` (configurado como 0.10).

**Causa raiz**: As edge functions `create-payment-versell` e `create-payment` não foram redeployadas após a última correção de código. A versão em produção ainda é a antiga sem a lógica de `reseller_subscription`.

## Solução

Redeployar ambas as edge functions:

| Função | Ação |
|--------|------|
| `create-payment-versell` | Redeploy (código já correto no repo) |
| `create-payment` | Redeploy (código já correto no repo) |

Nenhuma alteração de código é necessária — apenas o deploy das funções que já estão corretas no repositório.

