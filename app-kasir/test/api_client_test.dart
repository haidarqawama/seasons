import 'package:test/test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:seasons/services/api_client.dart';

void main() {
  test('login sukses mengembalikan token', () async {
    http.Request? captured;
    final client = MockClient((req) async {
      captured = req;
      return http.Response(
        '{"token":"tok-123","token_type":"Bearer","username":"admin","expires_at":"2026-11-23T10:00:00Z"}',
        200,
      );
    });

    final api = ApiClient(client: client, baseUrl: 'http://localhost:8080');
    final token = await api.login(username: 'admin', password: 'admin123');

    expect(token, 'tok-123');
    expect(captured?.method, 'POST');
    expect(captured?.url.path, '/api/v1/auth/login');
  });

  test('login 401 melempar AuthException', () async {
    final client = MockClient((req) async {
      return http.Response('{"error":"salah login"}', 401);
    });
    final api = ApiClient(client: client, baseUrl: 'http://localhost:8080');

    expect(
      () => api.login(username: 'admin', password: 'salah'),
      throwsA(isA<AuthException>()),
    );
  });

  test('fetchReservations kirim Authorization + date query', () async {
    http.Request? captured;
    final client = MockClient((req) async {
      captured = req;
      return http.Response(
        '{"items":[{"id":1,"name":"Budi","phone":"08123","party_size":4,"reserved_date":"2026-11-20","reserved_time":"10:00","area":"Indoor","note":"","status":"new","created_at":"2026-11-20T08:00:00Z"},{"id":2,"name":"Siti","phone":"08124","party_size":2,"reserved_date":"2026-11-20","reserved_time":"11:00","area":"Outdoor","note":"","status":"new","created_at":"2026-11-20T08:00:00Z"}]}',
        200,
      );
    });
    final api = ApiClient(client: client, baseUrl: 'http://localhost:8080');

    final list = await api.fetchReservations(token: 'tok-123', date: '2026-11-20');

    expect(list.length, 2);
    expect(list[0].name, 'Budi');
    expect(list[1].area, 'Outdoor');
    expect(captured?.headers['authorization'], 'Bearer tok-123');
    expect(captured?.url.queryParameters['date'], '2026-11-20');
  });
}
