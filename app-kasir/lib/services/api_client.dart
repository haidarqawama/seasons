/// Klien HTTP untuk API kasir Seasons Coffee.
///
/// Exception berbahasa Indonesia:
/// - [AuthException] saat 401 / salah login
/// - [ApiException] saat status tak terduga
/// - [ConnectionException] saat gangguan jaringan
import 'dart:async';
import 'dart:convert';

import 'package:http/http.dart' as http;

import 'package:seasons/config.dart';
import 'package:seasons/models/reservation.dart';

class AuthException implements Exception {
  final String message;
  AuthException(this.message);
  @override
  String toString() => 'AuthException: $message';
}

class ApiException implements Exception {
  final int statusCode;
  final String message;
  ApiException(this.statusCode, this.message);
  @override
  String toString() => 'ApiException: $statusCode $message';
}

class ConnectionException implements Exception {
  final Object error;
  ConnectionException(this.error);
  @override
  String toString() => 'ConnectionException: $error';
}

/// Respons `GET /api/v1/admin/wa/chats/{jid}/messages`.
class WaMessagesResponse {
  final List<Map<String, dynamic>> items;
  final int lastReadMsgId;
  WaMessagesResponse({required this.items, required this.lastReadMsgId});
}

class ApiClient {
  final http.Client _client;
  final String _baseUrl;

  /// Timeout koneksi 10 detik.
  /// Timeout koneksi 10 detik.
  static const _connectionTimeout = Duration(seconds: 10);

  static String _errorFromBody(String body) {
    try {
      final data = jsonDecode(body);
      if (data is Map<String, dynamic> && data.containsKey('error')) {
        return data['error'] as String;
      }
    } catch (_) {}
    return body;
  }

  ApiClient({http.Client? client, String? baseUrl})
      : _client = client ?? http.Client(),
        _baseUrl = baseUrl ?? apiBaseUrl;

  Future<String> login({
    required String username,
    required String password,
  }) async {
    final uri = Uri.parse('$_baseUrl/api/v1/auth/login');
    try {
      final res = await _client
          .post(
            uri,
            headers: {'Content-Type': 'application/json'},
            body: jsonEncode({'username': username, 'password': password}),
          )
          .timeout(_connectionTimeout);
      if (res.statusCode == 401) {
        throw AuthException(_errorFromBody(res.body));
      }
      if (res.statusCode != 200) {
        throw ApiException(res.statusCode, _errorFromBody(res.body));
      }
      final data = jsonDecode(res.body) as Map<String, dynamic>;
      return data['token'] as String;
    } on AuthException {
      rethrow;
    } on ApiException {
      rethrow;
    } catch (e) {
      throw ConnectionException(e);
    }
  }

  /// Daftarkan token FCM perangkat ke `POST /api/v1/admin/devices`.
  ///
  /// Endpoint bisa belum ada di backend — status di luar 204/200 cukup
  /// dilempar sebagai [ApiException] dan ditangani pemanggil.
  Future<void> registerDevice({
    required String token,
    required String fcmToken,
  }) async {
    final uri = Uri.parse('$_baseUrl/api/v1/admin/devices');
    final res = await _client
        .post(
          uri,
          headers: {
            'Authorization': 'Bearer $token',
            'Content-Type': 'application/json',
          },
          body: jsonEncode({'token': fcmToken, 'platform': 'android'}),
        )
        .timeout(_connectionTimeout);
    if (res.statusCode != 204 && res.statusCode != 200) {
      throw ApiException(res.statusCode, _errorFromBody(res.body));
    }
  }

  Future<List<Reservation>> fetchReservations({
    required String token,
    String? date,
  }) async {
    final uri = Uri.parse('$_baseUrl/api/v1/admin/reservations').replace(
      queryParameters: date == null ? null : {'date': date},
    );
    try {
      final res = await _client
          .get(
            uri,
            headers: {
              'Authorization': 'Bearer $token',
              'Content-Type': 'application/json',
            },
          )
          .timeout(_connectionTimeout);
      if (res.statusCode != 200) {
        throw ApiException(res.statusCode, res.body);
      }
      final data = jsonDecode(res.body) as Map<String, dynamic>;
      final items = (data['items'] as List<dynamic>).cast<Map<String, dynamic>>();
      return items.map((json) => Reservation.fromJson(json)).toList();
    } on ApiException {
      rethrow;
    } catch (e) {
      throw ConnectionException(e);
    }
  }

  /// `PATCH /api/v1/admin/reservations/{id}` — ubah status reservasi.
  Future<Map<String, dynamic>> updateReservationStatus({
    required String token,
    required int id,
    required String status,
  }) async {
    final uri = Uri.parse('$_baseUrl/api/v1/admin/reservations/$id');
    try {
      final res = await _client
          .patch(
            uri,
            headers: {
              'Authorization': 'Bearer $token',
              'Content-Type': 'application/json',
            },
            body: jsonEncode({'status': status}),
          )
          .timeout(_connectionTimeout);
      if (res.statusCode != 200) {
        throw ApiException(res.statusCode, _errorFromBody(res.body));
      }
      if (res.body.trim().isEmpty) return <String, dynamic>{};
      final decoded = jsonDecode(res.body);
      if (decoded is Map<String, dynamic>) return decoded;
      return <String, dynamic>{};
    } on ApiException {
      rethrow;
    } catch (e) {
      throw ConnectionException(e);
    }
  }

  /// `GET /api/v1/admin/critiques` — daftar kritik & saran terbaru.
  Future<List<Map<String, dynamic>>> fetchCritiques({
    required String token,
  }) async {
    final uri = Uri.parse('$_baseUrl/api/v1/admin/critiques');
    try {
      final res = await _client
          .get(
            uri,
            headers: {
              'Authorization': 'Bearer $token',
              'Content-Type': 'application/json',
            },
          )
          .timeout(_connectionTimeout);
      if (res.statusCode != 200) {
        throw ApiException(res.statusCode, res.body);
      }
      final data = jsonDecode(res.body) as List<dynamic>;
      return data.cast<Map<String, dynamic>>();
    } on ApiException {
      rethrow;
    } catch (e) {
      throw ConnectionException(e);
    }
  }

  /// `GET /api/v1/admin/site` — seluruh site settings.
  ///
  /// Key `area_status` berisi string JSON status per area (lihat
  /// `area_settings_screen.dart`). Key bisa belum ada kalau backend lama.
  Future<Map<String, String>> fetchSiteSettings({
    required String token,
  }) async {
    final uri = Uri.parse('$_baseUrl/api/v1/admin/site');
    try {
      final res = await _client
          .get(
            uri,
            headers: {
              'Authorization': 'Bearer $token',
              'Content-Type': 'application/json',
            },
          )
          .timeout(_connectionTimeout);
      if (res.statusCode != 200) {
        throw ApiException(res.statusCode, _errorFromBody(res.body));
      }
      final data = jsonDecode(res.body) as Map<String, dynamic>;
      return data.map((key, value) => MapEntry(key, '$value'));
    } on ApiException {
      rethrow;
    } catch (e) {
      throw ConnectionException(e);
    }
  }

  /// `PUT /api/v1/admin/site` — simpan sebagian site settings (key-value).
  Future<void> updateSiteSettings({
    required String token,
    required Map<String, String> patch,
  }) async {
    final uri = Uri.parse('$_baseUrl/api/v1/admin/site');
    try {
      final res = await _client
          .put(
            uri,
            headers: {
              'Authorization': 'Bearer $token',
              'Content-Type': 'application/json',
            },
            body: jsonEncode(patch),
          )
          .timeout(_connectionTimeout);
      if (res.statusCode != 200) {
        throw ApiException(res.statusCode, _errorFromBody(res.body));
      }
    } on ApiException {
      rethrow;
    } catch (e) {
      throw ConnectionException(e);
    }
  }

  /// `GET /api/v1/admin/critiques/menu-stats` — jumlah kritik per menu,
  /// sudah terurut count DESC dari backend.
  Future<List<Map<String, dynamic>>> fetchMenuStats({
    required String token,
  }) async {
    final uri = Uri.parse('$_baseUrl/api/v1/admin/critiques/menu-stats');
    try {
      final res = await _client
          .get(
            uri,
            headers: {
              'Authorization': 'Bearer $token',
              'Content-Type': 'application/json',
            },
          )
          .timeout(_connectionTimeout);
      if (res.statusCode != 200) {
        throw ApiException(res.statusCode, res.body);
      }
      final data = jsonDecode(res.body) as List<dynamic>;
      return data.cast<Map<String, dynamic>>();
    } on ApiException {
      rethrow;
    } catch (e) {
      throw ConnectionException(e);
    }
  }

  /// `GET /api/v1/admin/wa/status` — status koneksi & QR WhatsApp cafe.
  Future<Map<String, dynamic>> fetchWaStatus({required String token}) async {
    final uri = Uri.parse('$_baseUrl/api/v1/admin/wa/status');
    try {
      final res = await _client
          .get(
            uri,
            headers: {
              'Authorization': 'Bearer $token',
              'Content-Type': 'application/json',
            },
          )
          .timeout(_connectionTimeout);
      if (res.statusCode != 200) {
        throw ApiException(res.statusCode, _errorFromBody(res.body));
      }
      return jsonDecode(res.body) as Map<String, dynamic>;
    } on ApiException {
      rethrow;
    } catch (e) {
      throw ConnectionException(e);
    }
  }

  /// `POST /api/v1/admin/wa/logout` — putuskan sesi WhatsApp.
  Future<void> logoutWa({required String token}) async {
    final uri = Uri.parse('$_baseUrl/api/v1/admin/wa/logout');
    try {
      final res = await _client
          .post(
            uri,
            headers: {
              'Authorization': 'Bearer $token',
              'Content-Type': 'application/json',
            },
          )
          .timeout(_connectionTimeout);
      if (res.statusCode != 200) {
        throw ApiException(res.statusCode, _errorFromBody(res.body));
      }
    } on ApiException {
      rethrow;
    } catch (e) {
      throw ConnectionException(e);
    }
  }

  /// `GET /api/v1/admin/wa/chats` — daftar percakapan WhatsApp terbaru.
  Future<List<Map<String, dynamic>>> fetchWaChats({
    required String token,
  }) async {
    final uri = Uri.parse('$_baseUrl/api/v1/admin/wa/chats');
    try {
      final res = await _client
          .get(
            uri,
            headers: {
              'Authorization': 'Bearer $token',
              'Content-Type': 'application/json',
            },
          )
          .timeout(_connectionTimeout);
      if (res.statusCode != 200) {
        throw ApiException(res.statusCode, _errorFromBody(res.body));
      }
      final data = jsonDecode(res.body) as Map<String, dynamic>;
      final items = (data['items'] as List<dynamic>? ?? []);
      return items.cast<Map<String, dynamic>>();
    } on ApiException {
      rethrow;
    } catch (e) {
      throw ConnectionException(e);
    }
  }

  /// `GET /api/v1/admin/wa/chats/{jid}/messages` — riwayat pesan satu JID.
  Future<WaMessagesResponse> fetchWaMessages({ 
    required String token,
    required String jid,
  }) async {
    final encoded = Uri.encodeComponent(jid);
    final uri = Uri.parse('$_baseUrl/api/v1/admin/wa/chats/$encoded/messages');
    try {
      final res = await _client
          .get(
            uri,
            headers: {
              'Authorization': 'Bearer $token',
              'Content-Type': 'application/json',
            },
          )
          .timeout(_connectionTimeout);
      if (res.statusCode != 200) {
        throw ApiException(res.statusCode, _errorFromBody(res.body));
      }
      final data = jsonDecode(res.body) as Map<String, dynamic>;
      final items = (data['items'] as List<dynamic>? ?? []);
      final lastRead = data['last_read_msg_id'];
      return WaMessagesResponse(
        items: items.cast<Map<String, dynamic>>(),
        lastReadMsgId: lastRead is int ? lastRead : int.tryParse('$lastRead') ?? 0,
      );
    } on ApiException {
      rethrow;
    } catch (e) {
      throw ConnectionException(e);
    }
  }

  /// `POST /api/v1/admin/wa/chats/{jid}/send` — kirim balasan teks WhatsApp.
  Future<void> sendWaMessage({
    required String token,
    required String jid,
    required String text,
  }) async {
    final encoded = Uri.encodeComponent(jid);
    final uri = Uri.parse('$_baseUrl/api/v1/admin/wa/chats/$encoded/send');
    try {
      final res = await _client
          .post(
            uri,
            headers: {
              'Authorization': 'Bearer $token',
              'Content-Type': 'application/json',
            },
            body: jsonEncode({'text': text}),
          )
          .timeout(_connectionTimeout);
      if (res.statusCode != 200) {
        throw ApiException(res.statusCode, _errorFromBody(res.body));
      }
    } on ApiException {
      rethrow;
    } catch (e) {
      throw ConnectionException(e);
    }
  }
}
