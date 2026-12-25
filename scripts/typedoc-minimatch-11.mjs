/**
 * TypeDoc plugin: lets typedoc 0.28 run on minimatch 11 (see "overrides" in package.json).
 *
 * typedoc needs minimatch 10, which has unpatched advisories (GHSA-g3hv-75wg-m249,
 * GHSA-c859-jr93-m5j4). It only breaks on 11 because it calls `matchOne`, which 11 removed.
 * This puts the method back using the public partial-match API.
 *
 * Delete this file, its typedoc.json entry and the override once typedoc supports minimatch 11:
 * https://github.com/TypeStrong/typedoc/issues/3150
 */
import { Minimatch } from 'minimatch';

export function load() {
  // `match` tests every row, and typedoc asks whether any row matches, so `_row` isn't needed.
  // `match` inverts its result for negated patterns; `matchOne` never did, so undo that.
  Minimatch.prototype.matchOne ??= function (file, _row, partial) {
    return this.match(file.join('/'), partial) !== this.negate;
  };
}
