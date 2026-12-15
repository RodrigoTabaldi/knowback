# Critérios iniciais de risco de continuidade

O cálculo `continuity-risk-v1` usa contagens agregadas de dados atuais e autorizados da empresa; não classifica pessoas. Cada fator encontrado é devolvido para revisão humana. A severidade corresponde ao primeiro critério aplicável:

1. **Crítico:** pelo menos um processo crítico sem documentação.
2. **Alto:** pelo menos um processo sem responsável ou um processo crítico com apenas um mantenedor.
3. **Dados insuficientes:** falta qualquer uma das seis contagens e nenhum dos critérios anteriores está presente.
4. **Moderado:** existem cargos sem documentação, conhecimentos desatualizados ou temas recorrentes sem resposta.
5. **Baixo:** todos os dados estão disponíveis e todas as contagens são zero.

Os limiares são regras iniciais explícitas, não uma medição validada de risco. O serviço ainda não consulta dados reais, não persiste revisões, não está exposto na API e não deve ser usado como dashboard operacional. A origem deve definir criticidade, desatualização e recorrência com critérios verificáveis; dados ausentes nunca significam zero.
