package repository

import "database/sql"

// affectedOrNotFound menerjemahkan hasil Exec menjadi ErrNotFound bila tidak
// ada baris yang terpengaruh (mis. UPDATE/DELETE dengan id yang tidak ada).
func affectedOrNotFound(res sql.Result) error {
	n, err := res.RowsAffected()
	if err != nil {
		return err
	}
	if n == 0 {
		return ErrNotFound
	}
	return nil
}
