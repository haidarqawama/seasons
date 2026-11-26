import 'package:test/test.dart';
import 'package:seasons/models/reservation.dart';

void main() {
  test('Reservation.fromJson parses full backend JSON (10 fields)', () {
    final json = {
      'id': 1,
      'name': 'Budi',
      'phone': '08123456789',
      'party_size': 4,
      'reserved_date': '2026-11-23',
      'reserved_time': '18:30',
      'area': 'Indoor Smoking',
      'note': 'dekat jendela',
      'status': 'new',
      'created_at': '2026-11-22T09:00:00Z',
    };

    final r = Reservation.fromJson(json);

    expect(r.id, 1);
    expect(r.name, 'Budi');
    expect(r.phone, '08123456789');
    expect(r.partySize, 4);
    expect(r.reservedDate, '2026-11-23');
    expect(r.reservedTime, '18:30');
    expect(r.area, 'Indoor Smoking');
    expect(r.note, 'dekat jendela');
    expect(r.status, 'new');
    expect(r.createdAt, isNotNull);
  });
}
