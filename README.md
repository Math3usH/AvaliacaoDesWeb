# AvaliacaoDesWeb

Aplicação de controle de movimentações de estoque com frontend HTML/CSS/JavaScript e API Node.js/Express.

## Executar

1. Abra um terminal na pasta `backend`.
2. Execute `npm install` (na primeira execução).
3. Execute `npm run dev`.
4. Acesse `http://localhost:3000`.

A API usa GET `/api/v1/movimentacoes`, POST `/api/v1/movimentacao` e GET, PUT e DELETE `/api/v1/movimentacao/:id`. O ID é informado ao criar e usado para localizar o registro ao editar ou excluir. A listagem inclui o saldo consolidado por produto; nomes iguais ignoram diferenças entre maiúsculas e minúsculas e espaços nas extremidades, mas erros de digitação ainda precisam ser corrigidos. Saídas sem saldo suficiente são recusadas; edições e exclusões que deixariam saldo negativo também são recusadas. Os registros ficam em memória e são apagados quando o servidor é reiniciado.
