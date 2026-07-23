# Esquema de la Base de Datos — Sistema de Videoconferencias Institucional

**Motor:** PostgreSQL (Supabase)
**Fecha de generación:** 11 de julio, 2026

---

## Resumen de Tablas

| # | Tabla | Descripción | RLS |
|---|-------|-------------|-----|
| 1 | `profiles` | Perfiles de usuario con rol (dean, docente, estudiante) | Activado |
| 2 | `meetings` | Sesiones/reuniones virtuales | Activado |
| 3 | `meeting_participants` | Registro de participantes por sesión | Activado |
| 4 | `agenda_items` | Puntos de agenda de cada sesión | Activado |
| 5 | `resolutions` | Resoluciones votables asociadas a una sesión | Activado |
| 6 | `votes` | Votos individuales de cada usuario | Activado |
| 7 | `voting_results` | Escrutinio final (tally) por resolución | Activado |
| 8 | `chat_messages` | Mensajes del chat de cada sesión | Activado |

---

## 1. `profiles`

Perfiles de usuario que extienden `auth.users` de Supabase.

| Columna | Tipo | Nulo | Default | Notas |
|---------|------|------|---------|-------|
| `id` | uuid | NO | — | PK, FK → `auth.users(id)` |
| `display_name` | text | NO | — | Nombre visible |
| `role` | text | NO | — | CHECK: `dean`, `docente`, `estudiante` |
| `avatar_url` | text | SI | — | URL del avatar |
| `phone` | text | SI | — | Teléfono (añadido en migración posterior) |
| `created_at` | timestamptz | SI | `now()` | |
| `updated_at` | timestamptz | SI | `now()` | |

**Relaciones:**
- `meetings.created_by` → `profiles.id`
- `resolutions.created_by` → `profiles.id`
- `meeting_participants.user_id` → `profiles.id`
- `votes.user_id` → `profiles.id`

**Trigger:** `on_auth_user_created` — crea automáticamente un perfil cuando un usuario se registra.

---

## 2. `meetings`

Sesiones de videoconferencia creadas por el Decano.

| Columna | Tipo | Nulo | Default | Notas |
|---------|------|------|---------|-------|
| `id` | uuid | NO | `gen_random_uuid()` | PK |
| `title` | text | NO | — | Título de la sesión |
| `description` | text | SI | — | Descripción |
| `room_code` | text | NO | — | UNIQUE, código de sala |
| `created_by` | uuid | NO | — | FK → `profiles.id` |
| `status` | text | NO | `'pending'` | CHECK: `pending`, `active`, `ended` |
| `scheduled_at` | timestamptz | SI | — | Fecha programada |
| `started_at` | timestamptz | SI | — | Inicio real |
| `ended_at` | timestamptz | SI | — | Fin real |
| `created_at` | timestamptz | SI | `now()` | |

**Relaciones:**
- `agenda_items.meeting_id` → `meetings.id`
- `resolutions.meeting_id` → `meetings.id`
- `meeting_participants.meeting_id` → `meetings.id`
- `chat_messages.meeting_id` → `meetings.id`

---

## 3. `meeting_participants`

Registro de quién se unió a cada sesión.

| Columna | Tipo | Nulo | Default | Notas |
|---------|------|------|---------|-------|
| `id` | uuid | NO | `gen_random_uuid()` | PK |
| `meeting_id` | uuid | NO | — | FK → `meetings.id` |
| `user_id` | uuid | NO | — | FK → `profiles.id` |
| `joined_at` | timestamptz | SI | `now()` | |
| `left_at` | timestamptz | SI | — | |

**Constraint:** UNIQUE (`meeting_id`, `user_id`)

---

## 4. `agenda_items`

Puntos de agenda ordenados dentro de cada sesión.

| Columna | Tipo | Nulo | Default | Notas |
|---------|------|------|---------|-------|
| `id` | uuid | NO | `gen_random_uuid()` | PK |
| `meeting_id` | uuid | NO | — | FK → `meetings.id` |
| `title` | text | NO | — | |
| `description` | text | SI | — | |
| `order_index` | integer | NO | — | Orden de aparición |
| `status` | text | NO | `'pending'` | CHECK: `pending`, `discussing`, `resolved` |
| `created_at` | timestamptz | SI | `now()` | |

---

## 5. `resolutions`

Resoluciones votables dentro de una sesión.

| Columna | Tipo | Nulo | Default | Notas |
|---------|------|------|---------|-------|
| `id` | uuid | NO | `gen_random_uuid()` | PK |
| `meeting_id` | uuid | NO | — | FK → `meetings.id` |
| `agenda_item_id` | uuid | SI | — | FK → `agenda_items.id` (ON DELETE SET NULL) |
| `title` | text | NO | — | |
| `description` | text | SI | — | |
| `status` | text | NO | `'pending'` | CHECK: `pending`, `voting`, `approved`, `rejected`, `standby` |
| `created_by` | uuid | NO | — | FK → `profiles.id` |
| `created_at` | timestamptz | SI | `now()` | |
| `resolved_at` | timestamptz | SI | — | Momento de resolución |

---

## 6. `votes`

Votos individuales de cada usuario sobre una resolución.

| Columna | Tipo | Nulo | Default | Notas |
|---------|------|------|---------|-------|
| `id` | uuid | NO | `gen_random_uuid()` | PK |
| `resolution_id` | uuid | NO | — | FK → `resolutions.id` (ON DELETE CASCADE) |
| `user_id` | uuid | NO | — | FK → `profiles.id` |
| `vote` | text | NO | — | CHECK: `yes`, `no`, `abstain` |
| `justification` | text | SI | — | Justificación (obligatoria si es voto de desempate del Decano) |
| `is_tiebreaker` | boolean | SI | `false` | True si es el voto de calidad del Decano |
| `created_at` | timestamptz | SI | `now()` | |

**Constraint:** UNIQUE (`resolution_id`, `user_id`) — un usuario no puede votar dos veces la misma resolución.

---

## 7. `voting_results`

Escrutinio final agregado por resolución. Separado de `votes` para auditoría.

| Columna | Tipo | Nulo | Default | Notas |
|---------|------|------|---------|-------|
| `id` | uuid | NO | `gen_random_uuid()` | PK |
| `resolution_id` | uuid | NO | — | FK → `resolutions.id` (ON DELETE CASCADE), UNIQUE |
| `votes_approved` | integer | NO | `0` | Conteo de votos "yes" |
| `votes_rejected` | integer | NO | `0` | Conteo de votos "no" |
| `votes_abstained` | integer | NO | `0` | Conteo de votos "abstain" |
| `final_decision` | text | NO | — | CHECK: `approved`, `rejected` |
| `is_tie_breaker` | boolean | NO | `false` | True si el Decano rompió el empate |
| `decano_justification` | text | SI | — | Obligatorio si `is_tie_breaker = true` (CHECK constraint) |
| `created_at` | timestamptz | SI | `now()` | |

**Constraint CHECK:** Si `is_tie_breaker = true`, entonces `decano_justification` no puede ser NULL ni vacío.

---

## 8. `chat_messages`

Mensajes del chat dentro de las sesiones.

| Columna | Tipo | Nulo | Default | Notas |
|---------|------|------|---------|-------|
| `id` | uuid | NO | `gen_random_uuid()` | PK |
| `room_id` | text | NO | — | Identificador de sala |
| `user_id` | text | NO | — | ID del usuario |
| `user_name` | text | NO | — | Nombre del usuario |
| `message` | text | NO | — | Contenido del mensaje |
| `created_at` | timestamptz | SI | `now()` | |
| `meeting_id` | uuid | SI | — | FK → `meetings.id` (ON DELETE CASCADE) |

---

## Diagrama de Relaciones

```
auth.users
    └── profiles (1:1)
         ├── meetings (1:N) — created_by
         │    ├── agenda_items (1:N)
         │    ├── meeting_participants (1:N)
         │    ├── chat_messages (1:N)
         │    └── resolutions (1:N)
         │         ├── agenda_items (N:1) — agenda_item_id
         │         ├── votes (1:N)
         │         │    └── profiles (N:1) — user_id
         │         └── voting_results (1:1) — resolution_id UNIQUE
         └── meeting_participants (1:N) — user_id
```

---

## Políticas RLS (Resumen)

Todas las tablas tienen RLS activado. Resumen de políticas:

- **profiles:** SELECT público entre autenticados; INSERT/UPDATE solo sobre el propio perfil (`auth.uid() = id`).
- **meetings:** SELECT público; INSERT/UPDATE solo Decano (`role = 'dean'`).
- **meeting_participants:** SELECT público; INSERT/UPDATE solo sobre el propio registro.
- **agenda_items:** SELECT público; INSERT/UPDATE solo Decano creador de la sesión.
- **resolutions:** SELECT público; INSERT/UPDATE solo Decano.
- **votes:** SELECT público; INSERT/UPDATE solo el propio usuario (`auth.uid() = user_id`).
- **voting_results:** SELECT público; INSERT/UPDATE solo Decano creador de la resolución.
- **chat_messages:** SELECT/INSERT para autenticados.

---

## Migraciones Aplicadas

1. `20260706055832_create_chat_messages.sql` — Tabla inicial de chat
2. `20260707011606_create_institutional_schema.sql` — Esquema institucional completo
3. `20260707013633_add_phone_to_profiles.sql` — Columna `phone` en profiles
4. `20260709031222_create_voting_results_table.sql` — Tabla de escrutinios finales
