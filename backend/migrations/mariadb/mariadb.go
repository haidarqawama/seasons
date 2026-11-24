// Package mariadb menyediakan skema MariaDB sebagai embedded filesystem,
// terpisah dari migrasi SQLite yang dipakai fixture importer dan backup.
package mariadb

import "embed"

//go:embed *.sql
var FS embed.FS
