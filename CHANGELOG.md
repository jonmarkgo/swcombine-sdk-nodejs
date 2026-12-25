# Changelog

## 3.13.2

### Security

- Docs tooling now runs on a patched minimatch, clearing the last 4 moderate `npm audit` findings
  (GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4). The full audit, dev dependencies included, reports no
  vulnerabilities. No changes to the SDK itself.

## 3.13.1

### Security

- Requires `axios` `^1.22.0` (was `^1.20.0`). axios before 1.22.0 has a moderate-severity advisory
  (GHSA-26pv-57r2-4g6r: `allowAbsoluteUrls` bypass with a slash-only `baseURL`).
  `npm audit --omit=dev` reports no vulnerabilities.
- Updates vulnerable dev dependencies (cross-spawn, minimatch).
- Docs are now generated on Node 24 instead of Node 20, which is end-of-life, and CI always uses
  the latest Node 24 patch release.

## 3.13.0

### Added

- `inventory.entities.addTags({ uids, tags })` and `removeTags({ uids, tags? })`: apply or remove
  tags on up to 100 entities in one request (`PUT` / `DELETE /inventory/entities/tags/`). Leaving
  out `tags` in `removeTags()` removes every tag. Entities that could not be changed are listed
  under `data.failed`.

## 3.12.0

### Removed

- `start_index` option on `inventory.entities.list()`. The API removes index paging from this
  endpoint on Y28 D34 and answers `start_index` with a `400`. Page with `start_id` instead.

### Changed

- `inventory.entities.list()` stops paging when a page has fewer than `item_count` entities, as
  well as when there is no `next_page`, saving the final empty request.
- `inventory.entities.list()` pages always have `total: 0`: the API no longer returns a total.
  Count rows by iterating with `for await...of`.

## 3.11.0

### Changed

- `inventory.entities.list()` now pages by `start_id`, as the API asks callers to: entities come
  back in id order, `getNextPage()` / `for await...of` follow the API's `next_page` link
  (re-sending any filters), and `page.start` is the `start_id` used. New `start_id` option
  (lowest entity id to include, default 0).
  - `start_index` still works but is deprecated. It is used only when passed without `start_id`.

### Fixed

- `MessageParticipantAttributes.uid` docs no longer claim every message sender is a character.
  The API now returns messages from non-character senders instead of crashing.

## 3.10.1

### Security

- Requires `axios` `^1.20.0` (was `^1.15.0`) and updates the lockfile to axios 1.21.1,
  follow-redirects 1.16.3 and form-data 4.0.6. axios before 1.20.0 has high-severity advisories
  (redirect-based SSRF in the fetch adapter, ReDoS via a redirect `Location` header,
  prototype-pollution gadgets), and follow-redirects 1.16.0–1.16.1 can leak credential headers
  on cross-origin redirects. `npm audit --omit=dev` now reports no vulnerabilities.
- Updates vulnerable dev dependencies (vite, vitest, typescript-eslint, esbuild and others).

## 3.10.0

### Added

- **`events.getCombatReport({ reportId })`**: fetches a combat report sent to the character
  (`GET /events/combat/report/{report_id}`). Needs the `character_events` and
  `character_combat_reports` scopes.
- **`events.getFactionCombatReport({ reportId })`**: fetches a combat report sent to one of the
  character's factions (`GET /events/faction/report/{report_id}`). Needs the `character_events`
  and `faction_combat_reports` scopes.
- `CombatReport` type (plus `CombatReportWeapon`, `CombatReportType`, `CombatReportSide`,
  `CombatReportParticipant`, `CombatReportAction`, `CombatReportStats`).
- `CharacterScopes.COMBAT_REPORTS` (`character_combat_reports`) and
  `FactionScopes.COMBAT_REPORTS` (`faction_combat_reports`).

## 3.9.0

### Fixed

- `galaxy.stations.list()` failed on every call: the API now pages stations only by `start_id`
  and returns a 400 for `start_index`. `list()` takes `start_id` (the lowest station id to
  include, default 0) instead of `start_index`, and `getNextPage()` / `for await...of` follow the
  API's `next_page` link. `page.start` is the `start_id` used.
  - **Type change:** the `start_index` option is removed. Code passing it now fails to compile
    rather than failing at runtime with a 400.

## 3.8.0

### Added

- **`inventory.entities.updateProperties()`**: changes one property on up to 100 entities in a
  single request, via the API's new batch `POST /inventory/entities/{property}/` endpoint.
  - Entity types may be mixed in `uids`. The result lists which entities succeeded and which
    failed, with the reason.
  - An empty `uids` list, or more than 100, throws a `validation` `SWCError` before the request.
- `InventoryEntityProperty` type for the property names accepted by `updateProperty()` and
  `updateProperties()`.

### Fixed

- `inventory.entities.list()` failed with a 414 once `filters` held a few hundred values (for
  example a long list of entity IDs): the server rejects URLs over 8 KB. `filters` are now sent
  in a POST body, using the API's new POST form of the endpoint, which returns the same results
  (verified live). The deprecated positional arrays are still sent as a GET.
- `character.privileges.update()` resolved as if it had worked when the API refused the change.
  The API reports a refusal with HTTP 200 and a `failure` list (for example "Requires powered HQ
  to change privileges"); the SDK now throws a `validation` `SWCError` with that reason.

### Changed

- A response whose only payload is a `failure` list is returned as `{ failure: [...] }` instead
  of being unwrapped to a bare array, so it can be told apart from data.

## 3.7.0

### Added

- **`filters` option on `inventory.entities.list()`**: `[{ type, value, inclusion? }]`.
  - Several values for one type match any of them (sent in the API's keyed form). The old
    positional arrays could only AND filters, so the same type twice always returned nothing.
  - `null` (or `''`) means "None". For `container` the SDK sends `0:0`, the only form the API
    honours; the documented empty string is ignored there.
  - Booleans are sent as `1` / `0`; `inclusion` defaults to `includes`.
  - Filters are checked against the entity type before the request, so a mistake throws a
    `validation` `SWCError` instead of the API's retried 500.
  - UID filters must be a UID or numeric ID. The API reads any other value as ID 0 ("None"):
    a character name given to `pilot` returned the ships with _no_ pilot, and to `owner` or
    `commander` matched nothing. This also applies to the deprecated positional arrays.

### Fixed

- `filter_type` / `filter_value` without `filter_inclusion` returned a 400 from the API, despite
  being documented as defaulting to `includes`. The default is now sent. These positional
  arrays are deprecated in favour of `filters`.
- The `list()` JSDoc example filtered ships by `powered` (a facilities-only filter).

### Documented

- `InventoryFilter` lists each filter's value format and the API behaviour verified live:
  `excludes` skips entities with no value for the field, `container` means the containing
  entity, and `powered` / `debt` only match facilities they apply to.

## 3.6.0

**Upgrading:** runtime behaviour is unchanged apart from the two fixes below, but several
return types were corrected to match what the API actually sends. Code that read fields
the API never returned (for example `event.uid` on a list row, `vendor.uid`,
`credits.amount`, `entityType.name`) will now fail to compile; those reads were always
`undefined` at runtime.

### Added

- **Shield arcs and station armour on type endpoints.** `TypesShipEntity` gains
  `shieldArcs` (typed as `TypesShipShieldArc[]`), `shieldArcTemplate` and `garrisons`.
  Small ships omit both arc fields. `TypesStationEntity` gains `armour`. Inventory
  entity endpoints are unchanged.
- `armour` on `TypesVehicleEntity` and `TypesFacilityEntity`; `garrisons` on
  `TypesFacilityEntity`; `timeFactor` on ship `production`.

### Fixed

Audited against the example responses now published in the API docs, and verified live.

- **`faction.stockholders.list()` always returned no rows.** Holders are read from
  `characters.character` and `factions.faction`.
- **`events.list()` never auto-paginated.** The events endpoint reports no `total`, so
  `hasMore` was always false. It is now true when a full page comes back; `page.total`
  stays 0 for events.
- **Return types that did not match the API** (runtime behaviour unchanged):
  - `faction.credits.get()` returns a `number` (was typed `{ amount }`).
  - `faction.members.updateMemberInfo()` returns the updated member UID as a `string`.
  - `character.get()` returns `CharacterMe`; the old `Character` type declared a `handle`
    the API never sends.
  - `CharacterMe` gains `XP` / `XPLevel` (the API's casing; `xp` / `xpLevel` are deprecated
    and were never populated), typed force details, and `"Freelance"` string forms of
    `faction` / `factions`.
  - `character.messages.create()` returns `MessageCreateResult`; credit transfers return
    `CreditTransferResult`.
  - `events.list()` rows are `{ attributes, time, text }`; `events.get()` returns
    `EventDetail`.
  - `market.vendors.list()` rows are keyed by `attributes.id`; `get()` returns
    `VendorDetail` with `shopkeeper` and `wares`.
  - `location.get()` returns `EntityLocation`.
  - Datacard `list()` / `get()` / `create()` / `delete()` return `DatacardListItem`,
    `Datacard` (with `entity`, `owner`, `assignedlocations`), `DatacardAssignResult` and
    `DatacardRevokeResult`.
  - `inventory.get()` returns `InventorySummary`; `updateProperty()` and the tag methods
    return `InventoryPropertyResult` / `InventoryTagResult`.
  - `types.listEntityTypes()` entries are `{ attributes: { id, name, href? } }`.
  - Faction member, budget and stockholder rows match the API; `budgets.list()` rows are
    `BudgetListItem`. `FactionDetail` gains `status`.

## 3.5.0

### Added

- **PKCE support** for the OAuth authorization code flow (RFC 7636, S256). New
  `createPkcePair()` helper; pass `codeChallenge` to `auth.getAuthorizationUrl()` and the
  matching verifier as the new optional second argument to `auth.handleCallback()`.
  Optional and backwards compatible. Verified against the live API.
- **PvP fields on galaxy endpoints.** Planets and systems (list and detail) now include a
  `combat` block, typed as `GalaxyCombat`: `groundpvp`, `groundpve`, `showdown`,
  `pvpsafezone`, plus `spacepvp` and `spacepve` on systems only. Sectors, stations and
  cities do not return it.

### Changed

- `npm run get-token` now uses PKCE and honours a `PORT` environment variable.

## 3.4.1

### Added

- `HyperspaceTravelAction` added to `KnownActionType`, bringing the observed set to
  nine. It was found the day after 3.4.0 shipped. Because `EntityActionType` is an
  open union, 3.4.0 consumers could already read this action type — this only adds
  autocomplete for it.
- Documented that **a ship in hyperspace has no coordinates.** While a
  `HyperspaceTravelAction` is running, every entry in `EntityCoordinates` is returned
  as an empty object, as are `sector`, `system`, `planet` and `city` on
  `EntityLocation`; only `container` stays populated. Code reading
  `location.coordinates.galaxy.attributes.x` without optional chaining will throw when
  a ship jumps to hyperspace.

### Changed

- Planning documents under `docs/superpowers/` are no longer tracked in the repository.

## 3.4.0

### Added

- `inventory.entities.get()` is now generic over `entityType` and returns a
  per-type detail interface (`ShipEntityDetail`, `NpcEntityDetail`,
  `FacilityEntityDetail`, and eight more) via `InventoryEntityDetailMap`.
- Types for the reworked `actions` block: `EntityActions`, `EntityAction`,
  `EntityActionValue`, `EntityActionDelay`. `actions.action` is always an array,
  even for a single action.
- `KnownActionType` covering the eight action types observed so far, and
  `EntityActionType`, an open union that accepts unrecognised action types
  rather than failing to compile.
- Type guards `isMiningAction`, `isEntityProductionAction`, `isRetoolingAction`.
- Types for previously unmodelled fields: NPC `race`/`gender`/`level`/`skills`,
  planet `planetaryStats`/`deposits`, facility `facilityincome`/`energyremaining`/
  `poweredby`, station and facility `queueitems`/`tooledto`.
- `npm run typecheck`, which type-checks tests as well as `src`.
- `inventory.entities.get()` now normalizes skill values. The API returns non-zero
  skill values inconsistently as either a number or a quoted string (the same value
  appears as both `1` and `"1"`, in every skill group); the SDK coerces them so
  `EntitySkill.value` is reliably a `number`. This is the only place the SDK rewrites
  an API response.

### Fixed

These correct type declarations that never matched what the API returns. The
runtime data is unchanged, but code reading these fields may need updating.

- `Entity.type` was declared `string`; the API returns a reference object. The
  string form lives in `Entity.entitytype`.
- `Entity.owner` was declared `Character | Faction | string`; the API returns an
  `EntityReference`.
- `EntityImages.customsmall` and `.customlarge` are now optional. Facilities,
  materials, NPCs and creatures return only `small` and `large`.
- `inventory.entities.get()`'s `entityType` option no longer accepts an arbitrary
  `string` — it is now generic and must be one of the 11 literal `InventoryEntityType`
  values (`'ships'`, `'npcs'`, etc.), matching what `list()` already required. Callers
  holding the entity type in a `string`-typed variable will need to narrow it, e.g.
  `entityType: entityType as InventoryEntityType`.

### Notes

- Planets a character administers are only returned under
  `assignType: 'pilot'`; `'owner'` and `'commander'` return 0.
- Rate limits are enforced per endpoint pattern, not as one global budget.
