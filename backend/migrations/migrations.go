// Package migrations menyediakan file SQL migrasi sebagai embedded filesystem,
// supaya binary hasil build tetap membawa skema tanpa perlu file eksternal.
package migrations

import "embed"

//go:embed *.sql
var FS embed.FS
