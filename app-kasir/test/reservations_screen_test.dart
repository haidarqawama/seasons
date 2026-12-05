import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:seasons/services/api_client.dart';
import 'package:seasons/screens/login_screen.dart';
import 'package:seasons/screens/reservations_screen.dart';

String _today() {
  final now = DateTime.now();
  return '${now.year}-${now.month.toString().padLeft(2, '0')}-${now.day.toString().padLeft(2, '0')}';
}

String _tomorrow() {
  final d = DateTime.now().add(const Duration(days: 1));
  return '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';
}

const _urlLauncherChannel = MethodChannel('plugins.flutter.io/url_launcher');

void _mockUrlLauncher(List<String> launchedUris) {
  TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
      .setMockMethodCallHandler(_urlLauncherChannel, (call) async {
        if (call.method != 'launch') return null;
        final arguments = call.arguments as Map<Object?, Object?>;
        launchedUris.add(arguments['url'] as String);
        return true;
      });
}

http.Response _reservationResponse(String phone) => http.Response(
  '{"items":[{"id":1,"name":"Rani","phone":"$phone","party_size":2,"reserved_date":"${_today()}","reserved_time":"10:00","area":"Indoor","note":"","status":"new","created_at":"2026-11-22T09:00:00Z"}]}',
  200,
);

void main() {
  testWidgets('2 reservasi tampil, filter Hari ini/Semua, Keluar', (
    WidgetTester tester,
  ) async {
    SharedPreferences.setMockInitialValues({'jwt_token': 'fake-token'});

    http.Request? lastReq;
    final client = MockClient((req) async {
      lastReq = req;
      final date = req.url.queryParameters['date'];
      if (date == _today()) {
        return http.Response(
          '{"items":[{"id":1,"name":"Budi","phone":"08123","party_size":4,"reserved_date":"$_today()","reserved_time":"10:00","area":"Indoor","note":"","status":"new","created_at":"2026-11-22T09:00:00Z"}]}',
          200,
        );
      }
      return http.Response(
        '{"items":[{"id":1,"name":"Budi","phone":"08123","party_size":4,"reserved_date":"$_today()","reserved_time":"10:00","area":"Indoor","note":"","status":"new","created_at":"2026-11-22T09:00:00Z"},{"id":2,"name":"Siti","phone":"08124","party_size":2,"reserved_date":"$_tomorrow()","reserved_time":"11:00","area":"Outdoor","note":"","status":"new","created_at":"2026-11-22T09:00:00Z"}]}',
        200,
      );
    });

    await tester.pumpWidget(
      MaterialApp(
        home: ReservationsScreen(apiClient: ApiClient(client: client)),
      ),
    );
    await tester.pumpAndSettle(const Duration(seconds: 3));

    // Default Hari ini → 1 entri
    expect(find.text('Budi'), findsOneWidget);
    expect(find.textContaining('4 orang'), findsOneWidget);
    expect(find.text('08123'), findsOneWidget);
    expect(find.text('Indoor'), findsOneWidget);
    expect(find.text('Area'), findsOneWidget);
    expect(find.text('Siti'), findsNothing);

    // Semua → 2 entri (Siti besok di atas, Budi hari ini di bawah)
    await tester.tap(find.text('Semua'));
    await tester.pumpAndSettle(const Duration(seconds: 3));
    expect(find.text('Siti'), findsOneWidget);
    await tester.scrollUntilVisible(
      find.text('Budi'),
      250,
      scrollable: find.byType(Scrollable).first,
    );
    expect(find.text('Budi'), findsOneWidget);
    expect(find.textContaining('4 orang'), findsOneWidget);
    await tester.scrollUntilVisible(
      find.text('Siti'),
      -250,
      scrollable: find.byType(Scrollable).first,
    );
    expect(find.textContaining('2 orang'), findsOneWidget);

    // Filter Hari ini memanggil API dengan date = hari ini
    await tester.tap(find.text('Hari ini'));
    await tester.pumpAndSettle(const Duration(seconds: 2));
    expect(lastReq?.url.queryParameters['date'], _today());

    // Keluar → AuthStore kosong + kembali login
    await tester.drag(find.byType(Scrollable).first, const Offset(0, 1000));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Keluar'));
    await tester.pumpAndSettle(const Duration(seconds: 2));
    expect(find.byType(LoginScreen), findsOneWidget);
    final prefs = await SharedPreferences.getInstance();
    expect(prefs.getString('jwt_token'), isNull);
  });

  testWidgets('nomor whitespace tidak memanggil launcher', (
    WidgetTester tester,
  ) async {
    SharedPreferences.setMockInitialValues({'jwt_token': 'fake-token'});

    final launchedUris = <String>[];
    _mockUrlLauncher(launchedUris);
    addTearDown(
      () => TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
          .setMockMethodCallHandler(_urlLauncherChannel, null),
    );

    final client = MockClient((_) async => _reservationResponse('   '));
    await tester.pumpWidget(
      MaterialApp(
        home: ReservationsScreen(apiClient: ApiClient(client: client)),
      ),
    );
    await tester.pumpAndSettle(const Duration(seconds: 3));

    expect(find.text('Nomor telepon belum diisi'), findsOneWidget);
    final button = tester.widget<TextButton>(
      find.widgetWithText(TextButton, 'Hubungi'),
    );
    expect(button.onPressed, isNull);
    await tester.tap(find.text('Hubungi'));
    await tester.pumpAndSettle();
    expect(launchedUris, isEmpty);
  });

  testWidgets('ketuk nomor buka tel dan Hubungi buka room chat WA', (
    WidgetTester tester,
  ) async {
    SharedPreferences.setMockInitialValues({'jwt_token': 'fake-token'});

    final launchedUris = <String>[];
    _mockUrlLauncher(launchedUris);
    addTearDown(
      () => TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
          .setMockMethodCallHandler(_urlLauncherChannel, null),
    );

    const phone = '  +628123456  ';
    String? waChatPath;
    final client = MockClient((req) async {
      if (req.url.path.contains('/admin/wa/chats/')) {
        waChatPath = req.url.path;
        return http.Response('{"items":[]}', 200);
      }
      return _reservationResponse(phone);
    });
    await tester.pumpWidget(
      MaterialApp(
        home: ReservationsScreen(apiClient: ApiClient(client: client)),
      ),
    );
    await tester.pumpAndSettle(const Duration(seconds: 3));

    final expectedUri = Uri(scheme: 'tel', path: phone.trim()).toString();
    await tester.tap(find.text(phone));
    await tester.pumpAndSettle();
    expect(launchedUris, [expectedUri]);

    await tester.tap(find.text('Hubungi'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 300));
    expect(launchedUris, [expectedUri]);
    expect(
      waChatPath,
      '/api/v1/admin/wa/chats/628123456%40s.whatsapp.net/messages',
    );
    expect(find.text('Belum ada pesan.'), findsOneWidget);
  });

  testWidgets('Backend error 500 → pesan gagal memuat + coba lagi', (
    WidgetTester tester,
  ) async {
    SharedPreferences.setMockInitialValues({'jwt_token': 'fake-token'});

    final errorClient = MockClient((req) async {
      return http.Response('{"error":"server error"}', 500);
    });

    await tester.pumpWidget(
      MaterialApp(
        home: ReservationsScreen(apiClient: ApiClient(client: errorClient)),
      ),
    );
    await tester.pumpAndSettle(const Duration(seconds: 3));
    // Flush the async setState rebuild from initState's _fetch (pumpAndSettle
    // sometimes settles before a rebuild scheduled from a microtask completes).
    for (var i = 0; i < 10; i += 1) {
      await tester.pump(const Duration(milliseconds: 200));
      if (find
          .text('Gagal memuat reservasi', skipOffstage: false)
          .evaluate()
          .isNotEmpty)
        break;
    }

    expect(
      find.text(
        'Gagal memuat reservasi. Ketuk untuk coba lagi.',
        skipOffstage: false,
      ),
      findsOneWidget,
    );

    // Tombol coba lagi meminta ulang
    await tester.tap(find.text('Coba lagi'));
    await tester.pumpAndSettle(const Duration(seconds: 3));
    expect(
      find.text(
        'Gagal memuat reservasi. Ketuk untuk coba lagi.',
        skipOffstage: false,
      ),
      findsOneWidget,
    );
  });

  testWidgets(
    'Hari ini sort belum disiapkan di atas & Accept mengubah ke confirmed',
    (WidgetTester tester) async {
      tester.view.physicalSize = const Size(1080, 2400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(tester.view.reset);

      SharedPreferences.setMockInitialValues({'jwt_token': 'fake-token'});

      String? patchedPath;
      String? patchedStatus;
      final client = MockClient((req) async {
        if (req.method == 'PATCH') {
          patchedPath = req.url.path;
          final body = jsonDecode(req.body) as Map<String, dynamic>;
          patchedStatus = body['status'] as String?;
          return http.Response('{"id":2,"status":"confirmed"}', 200);
        }
        return http.Response(
          '{"items":['
          '{"id":1,"name":"Andi","phone":"08111","party_size":2,"reserved_date":"${_today()}","reserved_time":"10:00","area":"Indoor","note":"","status":"confirmed","created_at":"2026-11-22T09:00:00Z"},'
          '{"id":2,"name":"Budi","phone":"08222","party_size":4,"reserved_date":"${_today()}","reserved_time":"11:00","area":"Outdoor","note":"","status":"new","created_at":"2026-11-22T09:05:00Z"}'
          ']}',
          200,
        );
      });

      await tester.pumpWidget(
        MaterialApp(
          home: ReservationsScreen(apiClient: ApiClient(client: client)),
        ),
      );
      await tester.pumpAndSettle(const Duration(seconds: 3));

      // Budi (status: new) harus tampil di atas Andi (status: confirmed)
      final budiY = tester.getTopLeft(find.text('Budi')).dy;
      final andiY = tester.getTopLeft(find.text('Andi')).dy;
      expect(budiY, lessThan(andiY));

      // Hanya 1 tombol Accept (untuk Budi)
      expect(find.text('Accept'), findsOneWidget);

      await tester.tap(find.text('Accept'));
      await tester.pumpAndSettle();
      expect(find.text('Konfirmasi reservasi?'), findsOneWidget);
      await tester.tap(find.text('Ya, Konfirmasi'));
      await tester.pumpAndSettle(const Duration(seconds: 2));

      expect(patchedPath, '/api/v1/admin/reservations/2');
      expect(patchedStatus, 'confirmed');
      expect(find.text('Accept'), findsNothing);
      expect(find.text('Selesai'), findsNothing);
    },
  );

  testWidgets('kategori Semua bisa filter tanggal lewat date picker & reset', (
    WidgetTester tester,
  ) async {
    SharedPreferences.setMockInitialValues({'jwt_token': 'fake-token'});

    final requestedDates = <String?>[];
    final client = MockClient((req) async {
      requestedDates.add(req.url.queryParameters['date']);
      return http.Response(
        '{"items":[{"id":1,"name":"Siti","phone":"08124","party_size":2,"reserved_date":"${_today()}","reserved_time":"11:00","area":"Outdoor","note":"","status":"new","created_at":"2026-11-22T09:00:00Z"}]}',
        200,
      );
    });

    await tester.pumpWidget(
      MaterialApp(
        home: ReservationsScreen(apiClient: ApiClient(client: client)),
      ),
    );
    await tester.pumpAndSettle(const Duration(seconds: 3));

    // Saat Hari ini, tombol Pilih tanggal tidak tampil
    expect(find.text('Pilih tanggal'), findsNothing);

    await tester.tap(find.text('Semua'));
    await tester.pumpAndSettle(const Duration(seconds: 2));
    expect(requestedDates.last, isNull);
    expect(find.text('Pilih tanggal'), findsOneWidget);

    await tester.tap(find.text('Pilih tanggal'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('OK'));
    await tester.pumpAndSettle(const Duration(seconds: 2));

    expect(requestedDates.last, _today());
    expect(find.byIcon(Icons.close_rounded), findsOneWidget);

    await tester.tap(find.byIcon(Icons.close_rounded));
    await tester.pumpAndSettle(const Duration(seconds: 2));
    expect(requestedDates.last, isNull);
  });

  testWidgets('tanpa tombol Selesai, Accept & Cancel minta konfirmasi, indikator Potensi bentrok', (
    WidgetTester tester,
  ) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    SharedPreferences.setMockInitialValues({'jwt_token': 'fake-token'});

    final patched = <String>[];
    final client = MockClient((req) async {
      if (req.method == 'PATCH') {
        final body = jsonDecode(req.body) as Map<String, dynamic>;
        patched.add('${req.url.path}:${body['status']}');
        return http.Response(
          '{"id":1,"status":"${body['status']}","wa_sent":true,"wa_error":""}',
          200,
        );
      }
      return http.Response(
        '{"items":['
        '{"id":1,"name":"Dina","phone":"08111","party_size":2,"reserved_date":"${_today()}","reserved_time":"14:00","area":"Indoor","note":"","status":"confirmed","created_at":"2026-11-22T09:00:00Z"},'
        '{"id":2,"name":"Eko","phone":"08222","party_size":3,"reserved_date":"${_today()}","reserved_time":"15:30","area":"Indoor","note":"","status":"new","created_at":"2026-11-22T09:05:00Z"}'
        ']}',
        200,
      );
    });

    await tester.pumpWidget(
      MaterialApp(
        home: ReservationsScreen(apiClient: ApiClient(client: client)),
      ),
    );
    await tester.pumpAndSettle(const Duration(seconds: 2));

    expect(find.text('Potensi bentrok'), findsWidgets);
    expect(find.text('Selesai'), findsNothing);
    // Hanya Eko (status new) yang punya Cancel; Dina (confirmed) tidak
    expect(find.text('Cancel'), findsOneWidget);

    await tester.tap(find.text('Accept'));
    await tester.pumpAndSettle();
    expect(find.text('Konfirmasi reservasi?'), findsOneWidget);
    await tester.tap(find.text('Tidak'));
    await tester.pumpAndSettle();
    expect(patched, isEmpty);

    await tester.tap(find.text('Accept'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Ya, Konfirmasi'));
    await tester.pumpAndSettle(const Duration(seconds: 2));
    expect(patched, contains('/api/v1/admin/reservations/2:confirmed'));
    expect(find.text('Selesai'), findsNothing);
    expect(find.text('Cancel'), findsNothing);
  });

  testWidgets('tombol Cancel meminta konfirmasi pada status new', (
    WidgetTester tester,
  ) async {
    SharedPreferences.setMockInitialValues({'jwt_token': 'fake-token'});

    final patched = <String>[];
    final client = MockClient((req) async {
      if (req.method == 'PATCH') {
        final body = jsonDecode(req.body) as Map<String, dynamic>;
        patched.add('${req.url.path}:${body['status']}');
        return http.Response(
          '{"id":2,"status":"${body['status']}","wa_sent":true,"wa_error":""}',
          200,
        );
      }
      return http.Response(
        '{"items":['
        '{"id":2,"name":"Eko","phone":"08222","party_size":3,"reserved_date":"${_today()}","reserved_time":"15:30","area":"Indoor","note":"","status":"new","created_at":"2026-11-22T09:05:00Z"}'
        ']}',
        200,
      );
    });

    await tester.pumpWidget(
      MaterialApp(
        home: ReservationsScreen(apiClient: ApiClient(client: client)),
      ),
    );
    await tester.pumpAndSettle(const Duration(seconds: 2));

    await tester.tap(find.text('Cancel'));
    await tester.pumpAndSettle();
    expect(find.text('Batalkan reservasi?'), findsOneWidget);
    await tester.tap(find.text('Ya, Batalkan'));
    await tester.pumpAndSettle(const Duration(seconds: 2));
    expect(patched, contains('/api/v1/admin/reservations/2:cancelled'));
    expect(find.textContaining('WA terkirim'), findsOneWidget);
  });

  testWidgets(
    'Semua sort dari tanggal terbaru, jam lebih awal di atas, submit duluan di atas saat sama',
    (WidgetTester tester) async {
      tester.view.physicalSize = const Size(1080, 2400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(tester.view.reset);

      SharedPreferences.setMockInitialValues({'jwt_token': 'fake-token'});

      final createdTgl12 = DateTime(2026, 12, 10, 14, 20).toUtc().toIso8601String();
      final client = MockClient((req) async {
        return http.Response(
          '{"items":['
          '{"id":1,"name":"Tgl12","phone":"08111","party_size":2,"reserved_date":"2026-12-12","reserved_time":"19:00","area":"Indoor","note":"","status":"new","created_at":"$createdTgl12"},'
          '{"id":4,"name":"Tgl13Jam22","phone":"08444","party_size":2,"reserved_date":"2026-12-13","reserved_time":"22:00","area":"Indoor","note":"","status":"new","created_at":"2026-12-13T20:20:00Z"},'
          '{"id":3,"name":"Tgl13Akhir","phone":"08333","party_size":2,"reserved_date":"2026-12-13","reserved_time":"19:00","area":"Indoor","note":"","status":"new","created_at":"2026-12-12T09:00:00Z"},'
          '{"id":2,"name":"Tgl13Awal","phone":"08222","party_size":2,"reserved_date":"2026-12-13","reserved_time":"19:00","area":"Indoor","note":"","status":"new","created_at":"2026-12-11T09:00:00Z"}'
          ']}',
          200,
        );
      });

      await tester.pumpWidget(
        MaterialApp(
          home: ReservationsScreen(apiClient: ApiClient(client: client)),
        ),
      );
      await tester.pumpAndSettle(const Duration(seconds: 3));

      await tester.tap(find.text('Semua'));
      await tester.pumpAndSettle(const Duration(seconds: 3));

      final y13Awal = tester.getTopLeft(find.text('Tgl13Awal')).dy;
      final y13Akhir = tester.getTopLeft(find.text('Tgl13Akhir')).dy;
      final y13Jam22 = tester.getTopLeft(find.text('Tgl13Jam22')).dy;
      final y12 = tester.getTopLeft(find.text('Tgl12')).dy;
      expect(y13Awal, lessThan(y13Akhir));
      expect(y13Akhir, lessThan(y13Jam22));
      expect(y13Jam22, lessThan(y12));
      expect(find.text('Masuk 10-12-2026, 14:20'), findsOneWidget);
    },
  );

  testWidgets('teks Masuk tidak terjepit vertikal saat tombol aksi penuh di layar sempit', (
    WidgetTester tester,
  ) async {
    tester.view.physicalSize = const Size(360, 800);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    SharedPreferences.setMockInitialValues({'jwt_token': 'fake-token'});
    final client = MockClient((req) async {
      return http.Response(
        '{"items":[{"id":1,"name":"haidar","phone":"082299772270","party_size":2,"reserved_date":"${_today()}","reserved_time":"23:00","area":"Outdoor","note":"test 2","status":"new","created_at":"2026-12-05T14:21:00Z"}]}',
        200,
      );
    });

    await tester.pumpWidget(
      MaterialApp(
        home: ReservationsScreen(apiClient: ApiClient(client: client)),
      ),
    );
    await tester.pumpAndSettle(const Duration(seconds: 3));

    final masukSize = tester.getSize(find.textContaining('Masuk '));
    expect(masukSize.height, lessThanOrEqualTo(24));
    expect(masukSize.width, greaterThanOrEqualTo(80));
  });
}
