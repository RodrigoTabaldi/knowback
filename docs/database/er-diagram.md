# Modelo conceitual

```mermaid
erDiagram
 COMPANY ||--o{ DEPARTMENT : contains
 DEPARTMENT ||--o{ ROLE : contains
 COMPANY ||--o{ KNOWLEDGE : owns
 KNOWLEDGE ||--o{ CHUNK : contains
```

Modelo conceitual, n?o ? schema implementado.
