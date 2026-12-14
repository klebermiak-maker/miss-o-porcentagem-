# Security Specification — Missão Porcentagem (Firestore Rules)

## 1. Data Invariants
1. **Sem PII completo**: Armazena apenas primeiro nome (`studentName`, máx. 30 chars) e sigla de turma (`classRoom`, máx. 20 chars). Sem e-mail, CPF, telefone ou endereço.
2. **Imutabilidade (Append-Only)**: Resultados pedagógicos em `/mission_results/{resultId}` nunca podem ser alterados (`update: false`) nem removidos (`delete: false`) pelo cliente, evitando fraude de notas ou exclusão acidental.
3. **Integridade Matemática e Limites**: `grade` deve ser `4` ou `5`; `phaseNumber` entre `1` e `10`; `totalQuestions` entre `1` e `40`; `correctCount + wrongCount == totalQuestions`; `accuracyPercent` entre `0` e `100`; `stars` em `[1, 2, 3]`; `durationSeconds` entre `0` e `7200`.
4. **Chaves Estritas**: `keys().hasAll(...)` e `keys().hasOnly(...)` bloqueiam qualquer campo fantasma (shadow fields).
5. **Integridade Temporal**: `createdAt == request.time` (nunca confiar em timestamp enviado pelo cliente).
6. **Limites de Leitura**: `allow list` exige `request.query.limit != null && request.query.limit <= 200` para impedir scraping irrestrito.
7. **Proteção de IDs**: `isValidId(resultId)` valida `^[a-zA-Z0-9_\-]+$` e tamanho `<= 128`.

## 2. "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Shadow Field Injection**: Payload válido + `isAdmin: true` → bloqueado por `keys().hasOnly(...)`.
2. **Client Timestamp Forgery**: `createdAt` com data retroativa diferente de `request.time` → bloqueado.
3. **Oversized studentName**: `studentName` com 500 caracteres → bloqueado por `.size() <= 30`.
4. **Invalid Grade**: `grade: 9` → bloqueado por `grade in [4, 5]`.
5. **Math Tampering**: `totalQuestions: 4, correctCount: 4, wrongCount: 3` → bloqueado por `correctCount + wrongCount == totalQuestions`.
6. **Out-of-Range Accuracy**: `accuracyPercent: 150` → bloqueado por `<= 100`.
7. **Oversized completedPhases Array**: 25 elementos em `completedPhases` → bloqueado por `.size() <= 10`.
8. **Invalid Array Element Type**: `medalsEarned: [12345]` → bloqueado por validação de tipo `is string`.
9. **ID Poisoning**: `resultId` com 200 chars ou caracteres inválidos → bloqueado por `isValidId(resultId)`.
10. **Tampering Update**: Tentativa de `update` em resultado salvo → bloqueado por `allow update: if false`.
11. **Destructive Delete**: Tentativa de `delete` em resultado salvo → bloqueado por `allow delete: if false`.
12. **Unbounded List Scraping**: Consulta `list` sem `limit` ou com `limit(1000)` → bloqueado por `request.query.limit <= 200`.
